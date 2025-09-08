const express = require('express');
const { PrismaClient, OrderStatus } = require('@prisma/client');

const app = express();
app.use(express.json());

const prisma = new PrismaClient();

// ================================
// Rotas de Produtos
// ================================

// GET /produtos - lista todos
app.get('/produtos', async (req, res) => {
  const produtos = await prisma.product.findMany();
  res.json(produtos);
});

// GET /produtos/:id - busca por id
app.get('/produtos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ erro: 'ID inválido.' });

  const produto = await prisma.product.findUnique({ where: { id } });
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });

  res.json(produto);
});

// POST /produtos - cria produto
app.post('/produtos', async (req, res) => {
  const { name, price, stock } = req.body;
  try {
    const novo = await prisma.product.create({
      data: { name, price, stock },
    });
    res.status(201).json(novo);
  } catch (err) {
    res.status(400).json({ erro: 'Erro ao criar produto.', detalhe: err.message });
  }
});

// PUT /produtos/:id - atualiza produto (NÃO PODE estoque aqui)
app.put('/produtos/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, price } = req.body;

  try {
    const atualizado = await prisma.product.update({
      where: { id },
      data: { name, price },
    });
    res.json(atualizado);
  } catch {
    res.status(404).json({ erro: 'Produto não encontrado.' });
  }
});

// PATCH /produtos/:id/estoque - atualiza estoque
app.patch('/produtos/:id/estoque', async (req, res) => {
  const id = Number(req.params.id);
  const { stock } = req.body;

  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ erro: 'Estoque deve ser inteiro >= 0.' });
  }

  try {
    const atualizado = await prisma.product.update({
      where: { id },
      data: { stock },
    });
    res.json(atualizado);
  } catch {
    res.status(404).json({ erro: 'Produto não encontrado.' });
  }
});

// DELETE /produtos/:id
app.delete('/produtos/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const removido = await prisma.product.delete({ where: { id } });
    res.json({ mensagem: 'Produto deletado com sucesso.', produto: removido });
  } catch {
    res.status(404).json({ erro: 'Produto não encontrado.' });
  }
});

// ================================
// Rotas de Clientes
// ================================

// POST /clientes - cria cliente
app.post('/clientes', async (req, res) => {
  const { name, email } = req.body;
  try {
    const cliente = await prisma.client.create({ data: { name, email } });
    res.status(201).json(cliente);
  } catch (err) {
    res.status(400).json({ erro: 'Erro ao criar cliente.', detalhe: err.message });
  }
});

// GET /clientes/:id/pedidos - buscar pedidos de um cliente
app.get('/clientes/:id/pedidos', async (req, res) => {
  const id = Number(req.params.id);
  const pedidos = await prisma.order.findMany({
    where: { id_client: id },
    include: { items: true, payments: true },
  });
  res.json(pedidos);
});

// ================================
// Rotas de Pedidos
// ================================

// GET /pedidos
app.get('/pedidos', async (req, res) => {
  const pedidos = await prisma.order.findMany({ include: { items: true } });
  res.json(pedidos);
});

// POST /pedidos - cria pedido para um cliente
app.post('/pedidos', async (req, res) => {
  const { id_client, itens } = req.body;

  if (!id_client || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: 'Cliente e itens são obrigatórios.' });
  }

  try {
    // valida cliente
    const cliente = await prisma.client.findUnique({ where: { id: id_client } });
    if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });

    // valida produtos
    let total = 0;
    const orderItems = [];
    for (const { produtoId, quantidade } of itens) {
      const produto = await prisma.product.findUnique({ where: { id: produtoId } });
      if (!produto) return res.status(404).json({ erro: `Produto ${produtoId} não encontrado.` });
      if (produto.stock < quantidade) {
        return res.status(400).json({ erro: `Estoque insuficiente para produto ${produtoId}.` });
      }

      // atualiza estoque
      await prisma.product.update({
        where: { id: produtoId },
        data: { stock: produto.stock - quantidade },
      });

      const subtotal = produto.price * quantidade;
      total += subtotal;
      orderItems.push({
        quant: quantidade,
        unit_value: produto.price,
        total_value: subtotal,
        id_product: produtoId,
      });
    }

    // cria pedido
    const pedido = await prisma.order.create({
      data: {
        id_client,
        total_value: total,
        status: OrderStatus.AGUARDANDO_PAGAMENTO,
        items: { create: orderItems },
      },
      include: { items: true },
    });

    res.status(201).json(pedido);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao criar pedido.', detalhe: err.message });
  }
});

// POST /pedidos/:id/pagamento - confirma pagamento
app.post('/pedidos/:id/pagamento', async (req, res) => {
  const id = Number(req.params.id);
  const { pagamentos } = req.body; // [{ method, amount, success }]

  try {
    const pedido = await prisma.order.findUnique({ where: { id }, include: { payments: true } });
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    // salva pagamentos
    await prisma.payment.createMany({
      data: pagamentos.map(p => ({
        id_order: id,
        method: p.method,
        amount: p.amount,
        success: p.success,
      })),
    });

    // se todos success = true -> PAGO, senão CANCELADO
    const falhou = pagamentos.some(p => !p.success);
    const novoStatus = falhou ? OrderStatus.CANCELADO : OrderStatus.PAGO;

    const atualizado = await prisma.order.update({
      where: { id },
      data: { status: novoStatus },
    });

    res.json(atualizado);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao processar pagamento.', detalhe: err.message });
  }
});

// GET /pedidos/:id/pagamentos - listar métodos de pagamento de um pedido
app.get('/pedidos/:id/pagamentos', async (req, res) => {
  const id = Number(req.params.id);
  const pagamentos = await prisma.payment.findMany({ where: { id_order: id } });
  res.json(pagamentos);
});

// ================================
// Inicialização do servidor
// ================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});

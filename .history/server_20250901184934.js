const express = require('express');
const app = express();
app.use(express.json());
// ================================
// "Banco de dados" em memória
// ================================
let produtos = [
{ id: 1, nome: 'Teclado Mecânico', preco: 250.00, estoque: 10 },
{ id: 2, nome: 'Mouse Gamer', preco: 150.00, estoque: 15 },
{ id: 3, nome: 'Monitor 24"', preco: 900.00, estoque: 5 }
];
let pedidos = [];
let proximoProdutoId = produtos.length + 1;
let proximoPedidoId = 1;

// ================================
// Helpers de validação/utilidade
// ================================
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isValidPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isValidStock = (v) => Number.isInteger(v) && v >= 0;
function parseId(param) {
const id = Number(param);
if (!Number.isInteger(id) || id <= 0) return null;
return id;

}
function findProdutoById(id) {
return produtos.find(p => p.id === id);
}
// ================================
// Rotas de Produtos
// ================================
// GET /produtos - lista todos
app.get('/produtos', (req, res) => {res.json(produtos);
});
// GET /produtos/:id - busca por id
app.get('/produtos/:id', (req, res) => {
const id = parseId(req.params.id);
if (!id) return res.status(400).json({ erro: 'ID inválido.' });
const produto = findProdutoById(id);
if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
res.json(produto);
});

// POST /produtos - cria produto
// body: { nome, preco, estoque }
app.post('/produtos', (req, res) => {
const { nome, preco, estoque } = req.body;
if (!isNonEmptyString(nome)) {
return res.status(400).json({ erro: 'Campo "nome" é obrigatório e deve ser string não vazia.' });
}

if (!isValidPrice(preco)) {
return res.status(400).json({ erro: 'Campo "preco" é obrigatório e deve ser número >= 0.'
});
}
if (!isValidStock(estoque)) {
return res.status(400).json({ erro: 'Campo "estoque" é obrigatório e deve ser inteiro >= 0.'
});
}
const novo = { id: proximoProdutoId++, nome: nome.trim(), preco, estoque };
produtos.push(novo);
res.status(201).json(novo);
});


// PUT /produtos/:id - atualiza produto (parcial)
// body pode conter qualquer combinação de { nome, preco, estoque }
app.put('/produtos/:id', (req, res) => {
const id = parseId(req.params.id);
if (!id) return res.status(400).json({ erro: 'ID inválido.' });
const produto = findProdutoById(id);
if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
const { nome, preco, estoque } = req.body;
if (nome !== undefined) {
if (!isNonEmptyString(nome)) {return res.status(400).json({ erro: 'Campo "nome" deve ser string não vazia, se fornecido.' });
}
produto.nome = nome.trim();
}
if (preco !== undefined) {
if (!isValidPrice(preco)) {
return res.status(400).json({ erro: 'Campo "preco" deve ser número >= 0, se fornecido.'
});

}
produto.preco = preco;
}


if (estoque !== undefined) {
if (!isValidStock(estoque)) {
return res.status(400).json({ erro: 'Campo "estoque" deve ser inteiro >= 0, se fornecido.'
});
}
produto.estoque = estoque;
}
res.json(produto);
});
// ================================
// Rotas de Pedidos
// ================================

// GET /pedidos - lista todos
app.get('/pedidos', (req, res) => {
res.json(pedidos);
});
// POST /pedidos - cria um pedido
// body esperado:
// {

// "cliente": "Fulano" (opcional),
// "itens": [
// { "produtoId": 1, "quantidade": 2 },
// { "produtoId": 3, "quantidade": 1 }
// ]
// }
app.post('/pedidos', (req, res) => {
const { cliente, itens } = req.body;
if (!Array.isArray(itens) || itens.length === 0) {
return res.status(400).json({ erro: 'O campo "itens" é obrigatório e deve ser uma lista não vazia.' });
}

// Validação básica dos itens e agregação (evita duplicidade do mesmo produto)
const solicitados = new Map(); // produtoId -> quantidadeTotal
for (const item of itens) {
const { produtoId, quantidade } = item || {};
if (!Number.isInteger(produtoId) || produtoId <= 0) {

    return res.status(400).json({ erro: 'Cada item deve ter "produtoId" inteiro > 0.' });
}
if (!Number.isInteger(quantidade) || quantidade <= 0) {
return res.status(400).json({ erro: 'Cada item deve ter "quantidade" inteira > 0.' });
}
const atual = solicitados.get(produtoId) || 0;
solicitados.set(produtoId, atual + quantidade);
}
// Verificar existência e estoque suficiente de todos os produtos ANTES de criar o pedido
const problemas = [];
const produtosNoPedido = [];

for (const [produtoId, quantidade] of solicitados.entries()) {
const produto = findProdutoById(produtoId);
if (!produto) {
problemas.push({ produtoId, motivo: 'Produto inexistente' });
continue;
}
if (produto.estoque < quantidade) {
problemas.push({
produtoId,
motivo: 'Estoque insuficiente',
disponivel: produto.estoque,

solicitado: quantidade
});
continue;
}
produtosNoPedido.push({ produto, quantidade });
}
if (problemas.length > 0) {
return res.status(400).json({
erro: 'Não foi possível criar o pedido.',
detalhes: problemas
});
}

// Tudo ok -> decrementar estoque e montar pedido
let total = 0;
const itensDetalhados = [];
for (const { produto, quantidade } of produtosNoPedido) {
produto.estoque -= quantidade; // decrementa
const subtotal = produto.preco * quantidade;
total += subtotal;
itensDetalhados.push({
produtoId: produto.id,
nome: produto.nome,
precoUnitario: produto.preco,
quantidade,
subtotal
});
}
const pedido = {
id: proximoPedidoId++,
cliente: isNonEmptyString(cliente) ? cliente.trim() : null,
itens: itensDetalhados,
total,
criadoEm: new Date().toISOString()
};
pedidos.push(pedido);
res.status(201).json(pedido);
});
// ================================
// Inicialização do servidor
// ================================
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
console.log(`API rodando em http://localhost:${PORT}`);
});


// DELETE /produtos/:id - remove um produto específico
app.delete('/produtos/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ erro: 'ID inválido.' });

  const index = produtos.findIndex(p => p.id === id);
  if (index === -1) {
    return res.status(404).json({ erro: 'Produto não encontrado.' });
  }

  const removido = produtos.splice(index, 1)[0]; // remove e pega o produto deletado
  res.json({ mensagem: 'Produto deletado com sucesso.', produto: removido });
});


const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Criar um produto
  const product = await prisma.products.create({
    data: {
      name: "Teclado Mecânico",
      price: 250,
      stock: 10,
    },
  });

  console.log("Produto criado:", product);

  // Criar um pedido com item
  const order = await prisma.orders.create({
    data: {
      date: new Date(),
      total_value: 250,
      items: {
        create: [
          {
            quant: 1,
            unit_value: 250,
            total_value: 250,
            product: { connect: { id: product.id } },
          },
        ],
      },
    },
    include: { items: true },
  });

  console.log("Pedido criado:", order);
}

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });

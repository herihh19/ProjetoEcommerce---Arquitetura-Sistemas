const express = require('express');
const mongoose = require('mongoose');
const Order = require('./models/Order');

const app = express();
app.use(express.json());

// Conexão MongoDB
mongoose.connect(process.env.MONGO_URI || "mongodb://mongo-orders:27017/orders")
  .then(() => console.log("MongoDB conectado com sucesso"))
  .catch(err => console.error("Erro ao conectar MongoDB:", err));

// GET /orders → listar pedidos
app.get('/orders', async (req, res) => {
  const pedidos = await Order.find();
  res.json(pedidos);
});

// POST /orders → criar pedido
app.post('/orders', async (req, res) => {
  const { clientId, items } = req.body;
  if (!clientId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Cliente e itens obrigatórios" });
  }

  const total = items.reduce((sum, it) => sum + (it.price * it.quantity), 0);

  try {
    const pedido = await Order.create({ clientId, items, total });
    res.status(201).json(pedido);
  } catch (err) {
    res.status(500).json({ error: "Erro ao criar pedido", detalhe: err.message });
  }
});


app.get('/orders/:id', async (req, res) => {
  try {
    const pedido = await Order.findById(req.params.id);
    if (!pedido) return res.status(404).json({ error: "Pedido não encontrado" });
    res.json(pedido);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar pedido", detalhe: err.message });
  }
});

app.get('/orders', async (req, res) => {
  try {
    const filtro = {};
    if (req.query.clientId) filtro.clientId = req.query.clientId;
    const pedidos = await Order.find(filtro);
    res.json(pedidos);
  } catch (err) {
    res.status(500).json({ error: "Erro ao listar pedidos", detalhe: err.message });
  }
});

app.patch('/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!["AGUARDANDO_PAGAMENTO", "PAGO", "CANCELADO"].includes(status)) {
    return res.status(400).json({ error: "Status inválido" });
  }
  try {
    const pedido = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!pedido) return res.status(404).json({ error: "Pedido não encontrado" });
    res.json(pedido);
  } catch (err) {
    res.status(500).json({ error: "Erro ao atualizar status", detalhe: err.message });
  }
});


const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`Order service rodando na porta ${PORT}`));

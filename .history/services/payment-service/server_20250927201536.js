const express = require('express');
const { createClient } = require('redis');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

// Conexão com Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "// Conexão com Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://user:password@postgres-products:5432/productsdb",
});
",
});

// POST /payments
app.post('/payments', async (req, res) => {
  const { orderId, amount, method, success } = req.body;
  const id = uuidv4();

  await redis.hSet(`payment:${id}`, { id, orderId, amount, method, success });
  res.status(201).json({ id, orderId, amount, method, success });
});

// GET /payments/:id
app.get('/payments/:id', async (req, res) => {
  const data = await redis.hGetAll(`payment:${req.params.id}`);
  if (!data || Object.keys(data).length === 0) return res.status(404).json({ error: "Pagamento não encontrado" });
  res.json(data);
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`Payment service rodando na porta ${PORT}`));

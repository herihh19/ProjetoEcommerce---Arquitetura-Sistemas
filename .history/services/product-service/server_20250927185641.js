const express = require('express');
const { createClient } = require('redis');

const app = express();
app.use(express.json());

const redis = createClient({ url: process.env.REDIS_URL || "redis://redis-products:6379" });
redis.connect();

// POST /products
app.post('/products', async (req, res) => {
  const { id, name, price, stock } = req.body;
  await redis.hSet(`product:${id}`, { id, name, price, stock });
  res.status(201).json({ id, name, price, stock });
});

// GET /products/:id
app.get('/products/:id', async (req, res) => {
  const data = await redis.hGetAll(`product:${req.params.id}`);
  if (!data || Object.keys(data).length === 0) return res.status(404).json({ error: "Produto não encontrado" });
  res.json(data);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Product service rodando na porta ${PORT}`));
A
const express = require('express');
const { createClient } = require('redis');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

// Conexão com Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://user:password@postgres-payments:5432/paymentsdb",
});


// POST /users
app.post('/users', async (req, res) => {
  const { name, email } = req.body;
  const id = uuidv4();
  await redis.hSet(`user:${id}`, { id, name, email });
  res.status(201).json({ id, name, email });
});

// GET /users/:id
app.get('/users/:id', async (req, res) => {
  const data = await redis.hGetAll(`user:${req.params.id}`);
  if (!data || Object.keys(data).length === 0) return res.status(404).json({ error: "Usuário não encontrado" });
  res.json(data);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));

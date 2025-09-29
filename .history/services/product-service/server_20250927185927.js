const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

// Conexão com Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://user:password@postgres-products:5432/productsdb",
});

// POST /products
app.post('/products', async (req, res) => {
  const { id, name, price, stock } = req.body;
  try {
    await pool.query(
      "INSERT INTO products (id, name, price, stock) VALUES ($1, $2, $3, $4)",
      [id, name, price, stock]
    );
    res.status(201).json({ id, name, price, stock });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao salvar produto" });
  }
});

// GET /products/:id
app.get('/products/:id', async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM products WHERE id = $1", [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Produto não encontrado" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar produto" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Product service rodando na porta ${PORT}`));

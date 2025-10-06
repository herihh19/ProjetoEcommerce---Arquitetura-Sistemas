const express = require("express");
const { Pool } = require("pg");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(express.json());

// Conexão com Postgres
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://user:password@postgres-users:5432/usersdb",
});

// POST /users
app.post("/users", async (req, res) => {
  try {
    const { name, email } = req.body;
    const id = uuidv4();

    const query = "INSERT INTO users (id, name, email) VALUES ($1, $2, $3) RETURNING *";
    const values = [id, name, email];
    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

// GET /users/:id
app.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const query = "SELECT * FROM users WHERE id = $1";
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao buscar usuário" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));


const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));

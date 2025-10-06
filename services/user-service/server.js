// services/user-service/server.js - VERSÃO CORRIGIDA COM PRISMA

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient(); // 1. Instancia o Prisma Client

app.use(express.json());

// A conexão é gerenciada pelo Prisma. Não precisamos mais do 'Pool'.

// POST /users - Criar um novo usuário
app.post("/users", async (req, res) => {
  try {
    const { name, email } = req.body;

    const newUser = await prisma.user.create({ // 2. Usa o método 'create' do Prisma
      data: {
        name,
        email,
      },
    });

    res.status(201).json(newUser);
  } catch (error) {
    console.error(error);
    // Adiciona uma verificação para erro de e-mail duplicado
    if (error.code === 'P2002' && error.meta?.target?.includes('email')) {
      return res.status(409).json({ error: "Este e-mail já está em uso." });
    }
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

// GET /users - Listar todos os usuários
app.get("/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany(); // 3. Usa o método 'findMany' do Prisma
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao buscar usuários" });
  }
});

// GET /users/:id - Buscar um usuário específico
app.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ // 4. Usa o método 'findUnique' do Prisma
      where: {
        id: parseInt(id), // O ID no schema é Int, então convertemos para número
      },
    });

    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao buscar usuário" });
  }
});

const PORT = process.env.PORT || 3000; // A porta interna do container deve ser 3000
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));
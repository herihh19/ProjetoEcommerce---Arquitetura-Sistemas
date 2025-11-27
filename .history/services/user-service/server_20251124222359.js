const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router(); // Roteador para a v1

app.use(express.json());

// Rotas POST e GET (Mantidas)
v1Router.post("/users", async (req, res) => {
  try {
    const { name, email } = req.body;
    const newUser = await prisma.user.create({ data: { name, email } });
    res.status(201).json(newUser);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: "Este e-mail já está em uso." });
    }
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

v1Router.get("/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar usuários" });
  }
});

// --- ROTA CORRIGIDA ---
v1Router.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // CORREÇÃO: Removemos parseInt(id) e usamos findFirst para buscar por um campo string.
    // O Notification Service envia a string do 'clientId' (ex: "user_123_test").
    const user = await prisma.user.findFirst({
      where: { 
        OR: [
          // Tenta achar pelo email (se o ID for o email)
          { email: id }, 
          // Tenta achar pelo nome (se o ID for o nome/alias do seed)
          { name: id }
        ]
      }
    });

    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar usuário" });
  }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3000; // PORTA DE CONEXÃO INTERNA CORRETA
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));
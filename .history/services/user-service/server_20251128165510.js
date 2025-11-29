const express = require("express");
const { PrismaClient } = require("@prisma/client");
const rateLimit = require('express-rate-limit');
// 1. IMPORTANTE: Importar o cliente Redis
const { connect, cache } = require('./redisClient'); 

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router(); 

// --- CONFIGURAÇÃO DE SEGURANÇA ---
app.use(express.json({ limit: '200kb' })); 

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, 
  max: 10, 
  message: { error: 'Muitas requisições. Tente novamente em 1 minuto.' }
});
app.use(limiter);

// --- ROTAS ---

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

// --- ROTA COM CACHE (REQUISITO G3) ---
// TTL: 1 dia = 86400 segundos
v1Router.get("/users/:id", cache(86400), async (req, res) => {
  try {
    const { id } = req.params;

    // Lógica Híbrida: Se for número, busca por ID. Se não, busca por email ou nome.
    const idAsInt = parseInt(id);
    const isNumber = !isNaN(idAsInt);

    const whereClause = isNumber 
        ? { id: idAsInt } 
        : { 
            OR: [
              { email: id }, 
              { name: id }
            ]
          };

    const user = await prisma.user.findFirst({
      where: whereClause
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

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  // 2. Conectar ao Redis na inicialização
  await connect();
  console.log(`User service rodando na porta ${PORT}`);
});app.listen(PORT, async () =>
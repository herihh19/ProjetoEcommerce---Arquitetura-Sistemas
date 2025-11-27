const express = require("express");
const { PrismaClient } = require("@prisma/client");
const rateLimit = require('express-rate-limit'); // <--- 1. Importação adicionada

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router(); // Roteador para a v1

// --- CONFIGURAÇÃO DE SEGURANÇA (REQ. ETAPA 3) ---

// 2. Limite de tamanho do JSON (200kb)
// Substitui o antigo app.use(express.json());
app.use(express.json({ limit: '200kb' })); 

// 3. Rate Limiting (10 req/min)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 10, // Max 10 requisições
  message: { error: 'Muitas requisições. Tente novamente em 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ------------------------------------------------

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
    // Aqui tentamos converter para Int se possível, senão buscamos como string (nome/email)
    
    // Lógica Híbrida: Se for número, busca por ID. Se não, busca por email ou nome.
    const idAsInt = parseInt(id);
    const isNumber = !isNaN(idAsInt);

    const whereClause = isNumber 
        ? { id: idAsInt } // Se for número, busca pelo ID padrão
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

const PORT = process.env.PORT || 3000; // PORTA DE CONEXÃO INTERNA CORRETA
app.listen(PORT, () => console.log(`User service rodando na porta ${PORT}`));
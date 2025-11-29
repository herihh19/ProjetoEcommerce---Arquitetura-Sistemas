const express = require("express");
const { PrismaClient } = require("@prisma/client");
const rateLimit = require('express-rate-limit'); // <--- 1. Importação adicionada
const messageBroker = require('./messageBroker');
const { connect, cache } = require('./redisClient');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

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

// --- ROTAS ADICIONADAS AQUI ---

// Rota para CRIAR um novo produto
v1Router.post("/products", async (req, res) => {
  try {
    const { name, description, price, stock } = req.body;
    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock,
      },
    });
    res.status(201).json(product);
  } catch (error) {
    console.error("Erro ao criar produto:", error);
    res.status(500).json({ error: "Erro ao criar produto." });
  }
});

// ROTA COM CACHE DE 4 HORAS (14400 segundos)
v1Router.get("/products", cache(14400), async (req, res) => {
  try {
    const products = await prisma.product.findMany();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produtos." });
  }
});
// Rota para LISTAR todos os produtos
v1Router.get("/products", async (req, res) => {
  try {
    const products = await prisma.product.findMany();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produtos." });
  }
});

// Rota para BUSCAR um produto por ID
v1Router.get("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id: parseInt(id) },
    });
    if (!product) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar produto." });
  }
});

// --- FIM DAS ROTAS ---

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  await connect();
  console.log(`Product service rodando na porta ${PORT}`);
  // Se você tiver consumidor no product-service, mantenha. 
  // Caso contrário, verifique se o arquivo messageBroker exporta essa função.
  if (messageBroker.startConsumer) {
      messageBroker.startConsumer();
  }
});
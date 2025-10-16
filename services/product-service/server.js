const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

app.use(express.json());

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
app.listen(PORT, () => {
  console.log(`Product service rodando na porta ${PORT}`);
  messageBroker.startConsumer();
});
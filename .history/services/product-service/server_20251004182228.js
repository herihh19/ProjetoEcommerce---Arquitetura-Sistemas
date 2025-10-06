// services/product-service/server.js - VERSÃO CORRIGIDA COM PRISMA

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();

app.use(express.json());

// POST /products - Criar um novo produto
app.post("/products", async (req, res) => {
  try {
    const { name, description, price, stock } = req.body;
    const newProduct = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock,
      },
    });
    res.status(201).json(newProduct);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao criar produto" });
  }
});

// GET /products - Listar todos os produtos
app.get("/products", async (req, res) => {
  try {
    const products = await prisma.product.findMany();
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao buscar produtos" });
  }
});

// GET /products/:id - Buscar um produto específico
app.get("/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const product = await prisma.product.findUnique({
        where: { id: parseInt(id) },
      });
  
      if (!product) {
        return res.status(404).json({ error: "Produto não encontrado" });
      }
  
      res.json(product);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Erro ao buscar produto" });
    }
  });
  

// Aqui você pode adicionar as outras rotas (PATCH, DELETE, PATCH /stock) usando o Prisma.

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Product service rodando na porta ${PORT}`));
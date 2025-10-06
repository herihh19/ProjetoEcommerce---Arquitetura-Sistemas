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
      data: { name, description, price, stock },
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

// PATCH /products/:id - Atualizar um produto
app.patch("/products/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description, price } = req.body; // Não inclui 'stock' aqui
  
      const updatedProduct = await prisma.product.update({
        where: { id: parseInt(id) },
        data: { name, description, price },
      });
  
      res.json(updatedProduct);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erro ao atualizar produto" });
    }
});

// DELETE /products/:id - Remover um produto
app.delete("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.product.delete({
            where: { id: parseInt(id) },
        });
        res.status(204).send(); // 204 No Content - sucesso, sem corpo de resposta
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erro ao remover produto" });
    }
});

// PATCH /products/:id/stock - Adicionar ou remover estoque
app.patch("/products/:id/stock", async (req, res) => {
    try {
        const { id } = req.params;
        // Espera um corpo como: { "amount": 10 } para adicionar, ou { "amount": -5 } para remover
        const { amount } = req.body;

        if (typeof amount !== 'number') {
            return res.status(400).json({ error: "O campo 'amount' deve ser um número." });
        }

        const updatedProduct = await prisma.product.update({
            where: { id: parseInt(id) },
            data: {
                stock: {
                    increment: amount, // 'increment' pode ser usado com números negativos para decrementar
                },
            },
        });

        res.json(updatedProduct);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erro ao atualizar estoque do produto" });
    }
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Product service rodando na porta ${PORT}`));
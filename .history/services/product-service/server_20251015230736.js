const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

app.use(express.json());

// Adicione suas rotas de produto aqui (ex: GET /products, POST /products), usando o v1Router

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Product service rodando na porta ${PORT}`);
  messageBroker.startConsumer();
});
// services/order-service/server.js - VERSÃO CORRETA COM PRISMA

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();

app.use(express.json());

// POST /orders - Criar um novo pedido
app.post("/orders", async (req, res) => {
  try {
    const { id_user, total_value, items } = req.body;

    if (!id_user || !total_value || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Dados inválidos para criar o pedido." });
    }

    const newOrder = await prisma.order.create({
      data: {
        id_user,
        total_value,
        status: "AGUARDANDO_PAGAMENTO",
        items: {
          create: items.map(item => ({
            product_id: item.product_id,
            quant: item.quant,
            unit_value: item.unit_value,
            total_value: item.total_value
          })),
        },
      },
      include: {
        items: true,
      },
    });

    res.status(201).json(newOrder);
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    res.status(500).json({ error: "Não foi possível criar o pedido." });
  }
});

// GET /orders?client_id=... - Buscar pedidos de um cliente OU listar todos
app.get('/orders', async (req, res) => {
    try {
        const { client_id } = req.query;
        
        const findOptions = {
            include: {
                items: true,
                payments: true
            }
        };

        if (client_id) {
            findOptions.where = { id_user: client_id };
        }

        const orders = await prisma.order.findMany(findOptions);
        res.json(orders);
    } catch (error) {
        console.error("Erro ao buscar pedidos:", error);
        res.status(500).json({ error: "Não foi possível buscar os pedidos." });
    }
});

// GET /orders/:id - Buscar um pedido específico
app.get('/orders/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                items: true,
                payments: true
            }
        });

        if (!order) {
            return res.status(404).json({ error: 'Pedido não encontrado.' });
        }
        res.json(order);
    } catch (error) {
        console.error("Erro ao buscar pedido:", error);
        res.status(500).json({ error: "Não foi possível buscar o pedido." });
    }
});

// PATCH /orders/:id/status - Atualizar status do pedido
app.patch('/orders/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    // Adicione aqui os status válidos do seu ENUM do Prisma
    const validStatus = ["AGUARDANDO_PAGAMENTO", "FALHA_PAGAMENTO", "PAGO", "CANCELADO"];
    
    if (!status || !validStatus.includes(status)) {
        return res.status(400).json({ error: 'Status inválido fornecido.' });
    }

    try {
        const updatedOrder = await prisma.order.update({
            where: { id },
            data: { status }
        });
        res.json(updatedOrder);
    } catch (error) {
        console.error("Erro ao atualizar status do pedido:", error);
        res.status(500).json({ error: "Não foi possível atualizar o status." });
    }
});


const PORT = process.env.PORT || 3000; // A porta interna do container
app.listen(PORT, () => console.log(`Order service rodando na porta ${PORT}`));
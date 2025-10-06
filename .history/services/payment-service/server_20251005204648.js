// services/payment-service/server.js - VERSÃO COMPLETA

const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();

app.use(express.json());

// POST /payments - Criar um novo pagamento
app.post("/payments", async (req, res) => {
  try {
    const { amount, method, order_id, user_id } = req.body;

    if (!amount || !method || !order_id || !user_id) {
        return res.status(400).json({ error: "Todos os campos (amount, method, order_id, user_id) são obrigatórios." });
    }

    const newPayment = await prisma.payment.create({
      data: {
        amount,
        method,
        order_id,
        user_id,
        status: "PENDENTE",
      },
    });
    res.status(201).json(newPayment);
  } catch (error) {
    console.error("Erro ao criar pagamento:", error);
    res.status(500).json({ error: "Não foi possível criar o pagamento." });
  }
});

// GET /payments?order_id=... - Buscar pagamentos de um pedido
app.get("/payments", async (req, res) => {
    try {
        const { order_id } = req.query;
        if (!order_id) {
            return res.status(400).json({ error: "O order_id é obrigatório na query." });
        }

        const payments = await prisma.payment.findMany({
            where: { order_id },
        });

        res.json(payments);
    } catch (error) {
        console.error("Erro ao buscar pagamentos:", error);
        res.status(500).json({ error: "Não foi possível buscar os pagamentos." });
    }
});

// --- NOVA ROTA ADICIONADA AQUI ---
// PATCH /payments/:id/process - Processar um pagamento (confirmar ou falhar)
app.patch("/payments/:id/process", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatus = ["SUCESSO", "FALHA", "CANCELADO"];
        if (!status || !validStatus.includes(status)) {
            return res.status(400).json({ error: "Status inválido. Use SUCESSO, FALHA ou CANCELADO." });
        }

        const updatedPayment = await prisma.payment.update({
            where: { id: parseInt(id) },
            data: { 
                status: status,
                processedAt: new Date()
            },
        });

        // AQUI VOCÊ PODERIA ADICIONAR A LÓGICA PARA CHAMAR O ORDER-SERVICE
        // E ATUALIZAR O STATUS DO PEDIDO PARA "PAGO" OU "FALHA_PAGAMENTO"

        res.json(updatedPayment);
    } catch (error) {
        console.error("Erro ao processar pagamento:", error);
        res.status(500).json({ error: "Não foi possível processar o pagamento." });
    }
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Payment service rodando na porta ${PORT}`));
// services/payment-service/server.js - VERSÃO FINAL CONECTADA

const express = require("express");
const { PrismaClient } = require("@prisma/client");
const axios = require("axios"); // Importamos o axios

const app = express();
const prisma = new PrismaClient();

app.use(express.json());

// ... (as rotas POST /payments e GET /payments continuam iguais)
app.post("/payments", async (req, res) => {
    try {
      const { amount, method, order_id, user_id } = req.body;
      if (!amount || !method || !order_id || !user_id) {
          return res.status(400).json({ error: "Todos os campos (amount, method, order_id, user_id) são obrigatórios." });
      }
      const newPayment = await prisma.payment.create({
        data: { amount, method, order_id, user_id, status: "PENDENTE" },
      });
      res.status(201).json(newPayment);
    } catch (error) {
      console.error("Erro ao criar pagamento:", error);
      res.status(500).json({ error: "Não foi possível criar o pagamento." });
    }
});
  
app.get("/payments", async (req, res) => {
    try {
        const { order_id } = req.query;
        if (!order_id) {
            return res.status(400).json({ error: "O order_id é obrigatório na query." });
        }
        const payments = await prisma.payment.findMany({ where: { order_id } });
        res.json(payments);
    } catch (error) {
        console.error("Erro ao buscar pagamentos:", error);
        res.status(500).json({ error: "Não foi possível buscar os pagamentos." });
    }
});


// PATCH /payments/:id/process - Processar e NOTIFICAR O SERVIÇO DE PEDIDOS
app.patch("/payments/:id/process", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // "SUCESSO" ou "FALHA"

        const validStatus = ["SUCESSO", "FALHA"];
        if (!status || !validStatus.includes(status)) {
            return res.status(400).json({ error: "Status inválido. Use SUCESSO ou FALHA." });
        }

        const updatedPayment = await prisma.payment.update({
            where: { id: parseInt(id) },
            data: { 
                status: status,
                processedAt: new Date()
            },
        });

        // --- INÍCIO DA COMUNICAÇÃO ENTRE MICROSSERVIÇOS ---
        
        // 1. Determinar o novo status do pedido
        const newOrderStatus = status === 'SUCESSO' ? 'PAGO' : 'FALHA_PAGAMENTO';

        // 2. Chamar a API do order-service para atualizar o status do pedido
        const ordersApiUrl = process.env.ORDERS_API_URL || 'http://orders-service:3000';
        
        await axios.patch(`${ordersApiUrl}/orders/${updatedPayment.order_id}/status`, {
            status: newOrderStatus
        });

        console.log(`Pedido ${updatedPayment.order_id} atualizado para ${newOrderStatus}`);

        // --- FIM DA COMUNICAÇÃO ---

        res.json(updatedPayment);
    } catch (error) {
        // Log detalhado do erro
        if (error.response) {
            console.error("Erro ao chamar o serviço de pedidos:", error.response.data);
        } else {
            console.error("Erro ao processar pagamento:", error);
        }
        res.status(500).json({ error: "Não foi possível processar o pagamento." });
    }
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Payment service rodando na porta ${PORT}`));
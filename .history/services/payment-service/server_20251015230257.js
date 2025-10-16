const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();
aa
app.use(express.json());

// Rota para criar um novo registro de pagamento (parcial ou total)
v1Router.post("/payments", async (req, res) => {
  try {
    const { orderId, orderTotal, amountPaid, paymentMethod } = req.body;
    const payment = await prisma.payment.create({
      data: { orderId, orderTotal, amountPaid, paymentMethod, status: "PENDENTE" },
    });
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: "Erro ao registrar pagamento." });
  }
});

// Rota para "processar" um pagamento (simulação)
v1Router.patch("/payments/:id/process", async (req, res) => {
  try {
    const { id } = req.params;
    // AGORA, O CORPO DA REQUISIÇÃO DEVE CONTER "SUCESSO" OU "FALHA"
    const { status } = req.body; 

    // LÓGICA ATUALIZADA para validar os status em português
    if (status !== 'SUCESSO' && status !== 'FALHA') {
      return res.status(400).json({ error: "Status inválido. Use 'SUCESSO' ou 'FALHA'." });
    }

    const updatedPayment = await prisma.payment.update({
      where: { id },
      data: { status }, // Salva 'SUCESSO' ou 'FALHA' no banco de dados do pagamento
    });

    // LÓGICA ATUALIZADA para checar o status 'SUCESSO'
    if (status === 'SUCESSO') {
      const { orderId, orderTotal } = updatedPayment;
      const successfulPayments = await prisma.payment.findMany({ where: { orderId, status: 'SUCESSO' } });
      const totalPaid = successfulPayments.reduce((sum, p) => sum + p.amountPaid, 0);

      if (totalPaid >= orderTotal) {
        // Envia 'PAGO' para o order-service (o status do pedido)
        await messageBroker.publishEvent('pagamento.processado', { orderId, status: 'PAGO' });
      }
    } else { // Se o status for 'FALHA'
      // Envia 'CANCELADO' para o order-service (o status do pedido)
      await messageBroker.publishEvent('pagamento.processado', { orderId: updatedPayment.orderId, status: 'CANCELADO' });
    }

    res.json(updatedPayment);
  } catch (error) {
    res.status(500).json({ error: "Erro ao processar pagamento." });
  }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3003;
app.listen(PORT, async () => {
  await messageBroker.connect();
  console.log(`Payment service rodando na porta ${PORT}`);
});
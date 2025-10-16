const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

app.use(express.json());

// Rota para criar um novo registro de pagamento (parcial ou total)
v1Router.post("/payments", async (req, res) => {
  try {
    const { orderId, orderTotal, amountPaid, paymentMethod } = req.body;
    const payment = await prisma.payment.create({
      data: { orderId, orderTotal, amountPaid, paymentMethod, status: "PENDING" },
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
    const { status } = req.body; // 'SUCCESS' ou 'FAILED'

    if (status !== 'SUCCESS' && status !== 'FAILED') {
      return res.status(400).json({ error: "Status inválido. Use 'SUCCESS' ou 'FAILED'." });
    }

    const updatedPayment = await prisma.payment.update({ where: { id }, data: { status } });

    if (status === 'SUCCESS') {
      const { orderId, orderTotal } = updatedPayment;
      const successfulPayments = await prisma.payment.findMany({ where: { orderId, status: 'SUCCESS' } });
      const totalPaid = successfulPayments.reduce((sum, p) => sum + p.amountPaid, 0);

      // Se o total pago atingiu o valor do pedido, publica o evento!
      if (totalPaid >= orderTotal) {
        await messageBroker.publishEvent('pagamento.processado', { orderId, status: 'PAGO' });
      }
    } else { // Se o pagamento falhou, cancela o pedido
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
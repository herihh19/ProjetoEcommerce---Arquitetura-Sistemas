const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

app.use(express.json());

// Rota para registrar os meios de pagamento de um pedido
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

// Rota para confirmar o pagamento
v1Router.patch("/payments/:id/process", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // Espera "SUCESSO" ou "FALHA"

    if (status !== 'SUCESSO' && status !== 'FALHA') {
      return res.status(400).json({ error: "Status inválido. Use 'SUCESSO' ou 'FALHA'." });
    }

    const updatedPayment = await prisma.payment.update({ where: { id }, data: { status } });

    if (status === 'SUCESSO') {
      const { orderId, orderTotal } = updatedPayment;
      const successfulPayments = await prisma.payment.findMany({ where: { orderId, status: 'SUCESSO' } });
      const totalPaid = successfulPayments.reduce((sum, p) => sum + p.amountPaid, 0);

      if (totalPaid >= orderTotal) {
        await messageBroker.publishEvent('pagamento.processado', { orderId, status: 'PAGO' });
      }
    } else { // status === 'FALHA'
      await messageBroker.publishEvent('pagamento.processado', { orderId: updatedPayment.orderId, status: 'CANCELADO' });
    }

    res.json(updatedPayment);
  } catch (error) {
      // Loga o erro real no terminal do Docker
      console.error("Falha ao processar pagamento:", error); 
      res.status(500).json({ 
        error: "Erro ao processar pagamento.", 
        // Envia a mensagem de erro real para o Postman
        detalhes: error.message 
      });
     }   }
});

// NOVO ENDPOINT: Rota para buscar os pagamentos de um pedido
v1Router.get('/payments/order/:orderId', async (req, res) => {
    try {
        const { orderId } = req.params;
        const payments = await prisma.payment.findMany({
            where: { orderId: orderId }
        });
        res.json(payments);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar pagamentos.' });
    }
});


app.use("/v1", v1Router);

const PORT = process.env.PORT || 3003;
app.listen(PORT, async () => {
  await messageBroker.connect();
  console.log(`Payment service rodando na porta ${PORT}`);
});
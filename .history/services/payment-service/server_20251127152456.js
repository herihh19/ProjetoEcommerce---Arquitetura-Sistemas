/*const express = require("express");
const { PrismaClient } = require("@prisma/client");
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();
const v1Router = express.Router();

app.use(express.json());

//Rota para registrar os meios de pagamento de um pedido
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

//Rota para confirmar o pagamento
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
      console.error("Falha ao processar pagamento:", error); 
      res.status(500).json({ 
        error: "Erro ao processar pagamento.", 
        detalhes: error.message 
      });
    }
});

//Rota para buscar os pagamentos de um pedido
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
});*/

const express = require("express");
const { PrismaClient } = require("@prisma/client");
const rateLimit = require('express-rate-limit'); // <--- 1. ADICIONADO AQUI
const messageBroker = require('./messageBroker');

const app = express();
const prisma = new PrismaClient();

// --- CONFIGURAÇÃO DE SEGURANÇA (REQ. ETAPA 3) ---

// 2. Limite de tamanho do JSON (200kb)
app.use(express.json({ limit: '200kb' })); 

// 3. Rate Limiting (10 req/min)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 10, // Max 10 requisições
  message: { error: 'Muitas requisições. Acalme-se aí, hacker!' }
});
app.use(limiter);

const v1Router = express.Router();

// app.use(express.json()); <--- REMOVIDO (Já configuramos na linha 12 com o limite)

// --- LÓGICA DO CONSUMER KAFKA ---
async function processNewOrder(orderData) {
  try {
    console.log("Processando novo pedido recebido via Kafka:", orderData);
    
    const { orderId, value, paymentDetails } = orderData; 

    const payment = await prisma.payment.create({
      data: { 
        orderId: String(orderId),
        orderTotal: parseFloat(value),
        amountPaid: 0, 
        paymentMethod: paymentDetails?.method || 'N/A',
        status: "PENDENTE" 
      },
    });
    
    console.log(`[DB] Pagamento criado para o Pedido ${orderId} com status PENDENTE.`);
  } catch (error) {
    console.error("Erro ao salvar pagamento do Kafka:", error);
  }
}

// --- ROTAS REST ---

// Rota para confirmar o pagamento
v1Router.patch("/payments/:id/process", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, amountPaid } = req.body; 

    if (status !== 'SUCESSO' && status !== 'FALHA') {
      return res.status(400).json({ error: "Status inválido. Use 'SUCESSO' ou 'FALHA'." });
    }

    const updatedPayment = await prisma.payment.update({ 
        where: { id: id }, 
        data: { 
            status,
            amountPaid: status === 'SUCESSO' ? amountPaid : 0 
        } 
    });

    if (status === 'SUCESSO') {
      if (updatedPayment.amountPaid >= updatedPayment.orderTotal) {
        await messageBroker.publishEvent('pagamentos_processados', { 
            orderId: updatedPayment.orderId, 
            status: 'PAGO' 
        });
      }
    } else {
      await messageBroker.publishEvent('pagamentos_processados', { 
          orderId: updatedPayment.orderId, 
          status: 'CANCELADO' 
      });
    }

    res.json(updatedPayment);
  } catch (error) {
      console.error("Falha ao processar pagamento:", error); 
      res.status(500).json({ 
        error: "Erro ao processar pagamento.", 
        detalhes: error.message 
      });
    }
});

// Rota para buscar os pagamentos de um pedido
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
  await messageBroker.connect(processNewOrder);
  console.log(`Payment service rodando na porta ${PORT}`);
});
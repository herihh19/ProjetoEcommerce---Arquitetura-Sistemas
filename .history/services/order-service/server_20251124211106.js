const express = require('express');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const messageBroker = require('./messageBroker');

const app = express();
const v1Router = express.Router();
app.use(express.json());

mongoose.connect(process.env.DATABASE_URL)
  .then(() => console.log('MongoDB conectado.'))
  .catch(err => console.error('Falha na conexão com MongoDB:', err));

// Rota para criar um pedido
v1Router.post('/orders', async (req, res) => {
    try {
        const { clientId, items, total, paymentData } = req.body;

        if (!clientId) {
            return res.status(400).json({ error: 'O clientId é obrigatório.' });
        }

        // 1. Salva o pedido no banco (Postgres/Mongo)
        const newOrder = new Order({ clientId, items, total, status: 'PENDENTE' });
        await newOrder.save();

        // 2. Monta a mensagem
        const messagePayload = {
            orderId: newOrder._id,
            clientId: clientId,
            total: total,
            paymentData: paymentData,
            createdAt: new Date()
        };

        // 3. Envia para o Kafka
        // <--- AQUI ESTAVA O PROBLEMA: O nome da função deve bater com o messageBroker.js
        await messageBroker.publishEvent('orders-topic', messagePayload);

        res.status(201).json({ 
            message: 'Pedido criado. Processando pagamento.', 
            order: newOrder 
        });

    } catch (error) {
        console.error("ERRO NO CONTROLLER:", error); // Isso vai mostrar o erro no log se falhar
        res.status(500).json({ error: 'Erro ao criar pedido e enviar evento.' });
    }
});

// ... (Mantenha as rotas GET /orders/:id e /client/:clientId aqui) ...
// Rota ID
v1Router.get('/orders/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order.findById(id); 
        if (!order) return res.status(404).json({ error: 'Pedido não encontrado.' });
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar pedido.' });
    }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3002;
app.listen(PORT, async () => {
    console.log(`Order service rodando na porta ${PORT}`);
    await messageBroker.connect();
});
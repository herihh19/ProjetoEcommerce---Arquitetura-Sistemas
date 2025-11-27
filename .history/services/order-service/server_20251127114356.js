/*const express = require('express');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const messageBroker = require('./messageBroker');

const app = express();
const v1Router = express.Router();
app.use(express.json());

mongoose.connect(process.env.DATABASE_URL)
  .then(() => console.log('MongoDB conectado.'))
  .catch(err => console.error('Falha na conexão com MongoDB:', err));

// Rota para criar um pedido (Requisito #2)
v1Router.post('/orders', async (req, res) => {
    try {
        const { clientId, items, total } = req.body;
        // Validação básica para garantir que o pedido tem um cliente
        if (!clientId) {
            return res.status(400).json({ error: 'O clientId é obrigatório.' });
        }
        const newOrder = new Order({ clientId, items, total });
        await newOrder.save();
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao criar pedido.' });
    }
});

// NOVO ENDPOINT: Rota para buscar pedidos de um cliente (Requisito #3)
v1Router.get('/orders/client/:clientId', async (req, res) => {
    try {
        const { clientId } = req.params;
        const orders = await Order.find({ clientId: clientId });
        if (!orders) {
            return res.status(404).json({ error: 'Nenhum pedido encontrado para este cliente.' });
        }
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar pedidos.' });
    }
});

//Rota para buscar um pedido (order) específico pelo seu ID
v1Router.get('/orders/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // Order.findById é o método do Mongoose para buscar pelo _id
        const order = await Order.findById(id); 
        
        if (!order) {
            return res.status(404).json({ error: 'Pedido (order) não encontrado.' });
        }
        
        res.json(order); // Retorna o pedido encontrado
    } catch (error) {
        // Se o ID for mal formatado (ex: "1" em vez de um ID do Mongo), vai cair aqui
        console.error('Erro ao buscar pedido por ID:', error);
        res.status(500).json({ error: 'Erro ao buscar pedido.' });
    }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3002;
app.listen(PORT, async () => {
    console.log(`Order service rodando na porta ${PORT}`);
    await messageBroker.connect();
});*/

const express = require('express');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const messageBroker = require('./messageBroker');

const app = express();
const v1Router = express.Router();
app.use(express.json());

// Conexão com MongoDB
mongoose.connect(process.env.DATABASE_URL)
  .then(() => console.log('MongoDB conectado.'))
  .catch(err => console.error('Falha na conexão com MongoDB:', err));

// --- LÓGICA DE CONSUMER (Resposta do Pagamento) ---
async function handlePaymentUpdate(data) {
    try {
        const { orderId, status } = data;
        console.log(`Atualizando Pedido ${orderId} para status: ${status}`);

        const updatedOrder = await Order.findByIdAndUpdate(orderId, { status }, { new: true });

        // Se o pedido foi pago com sucesso, avisa o resto do sistema (ex: Notification Service, Estoque)
        if (updatedOrder && status === 'PAGO') {
            const eventPayload = {
                orderId: updatedOrder._id.toString(),
                clientId: updatedOrder.clientId,
                items: updatedOrder.items, 
                total: updatedOrder.total,
                status: 'PAGO'
            };
            // Publica no tópico que o Notification Service vai ouvir
            await messageBroker.publishEvent('pedido.pago', eventPayload);
        }
    } catch (error) {
        console.error("Erro ao atualizar status do pedido via Kafka:", error);
    }
}

// --- ROTAS ---

// Rota para criar um pedido (Requisito #2: Desacoplar e enviar para Kafka)
v1Router.post('/orders', async (req, res) => {
    try {
        // Agora esperamos receber também os dados do pagamento (paymentData)
        const { clientId, items, total, paymentData } = req.body;

        if (!clientId) {
            return res.status(400).json({ error: 'O clientId é obrigatório.' });
        }
        
        // 1. Cria o pedido no Mongo com status inicial (ex: AGUARDANDO_PAGAMENTO)
        // Certifique-se que seu Model tem default status ou passe aqui
        const newOrder = new Order({ clientId, items, total, status: 'AGUARDANDO_PAGAMENTO' });
        await newOrder.save();

        // 2. Monta o payload para o Kafka (Pedido + Pagamento)
        const kafkaPayload = {
            orderId: newOrder._id.toString(), // ID gerado pelo Mongo
            clientId: clientId,
            value: total,
            items: items,
            // Dados sensíveis ou detalhes do pagamento passados pelo front
            paymentDetails: paymentData || { method: 'CREDIT_CARD', details: 'default' } 
        };

        // 3. Envia para o tópico que o payment-service está escutando
        await messageBroker.publishEvent('pedidos_para_pagamento', kafkaPayload);

        res.status(201).json({
            message: "Pedido criado e enviado para processamento de pagamento.",
            order: newOrder
        });

    } catch (error) {
        console.error("Erro no POST /orders:", error);
        res.status(500).json({ error: 'Erro ao criar pedido.' });
    }
});

// Rota para buscar pedidos de um cliente
v1Router.get('/orders/client/:clientId', async (req, res) => {
    try {
        const { clientId } = req.params;
        const orders = await Order.find({ clientId: clientId });
        if (!orders || orders.length === 0) {
            return res.status(404).json({ error: 'Nenhum pedido encontrado para este cliente.' });
        }
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao buscar pedidos.' });
    }
});

// Rota para buscar um pedido específico
v1Router.get('/orders/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order.findById(id); 
        
        if (!order) {
            return res.status(404).json({ error: 'Pedido não encontrado.' });
        }
        
        res.json(order);
    } catch (error) {
        console.error('Erro ao buscar pedido por ID:', error);
        res.status(500).json({ error: 'Erro ao buscar pedido.' });
    }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3002;

// Inicialização
app.listen(PORT, async () => {
    console.log(`Order service rodando na porta ${PORT}`);
    // Conecta ao Kafka passando a função que sabe atualizar o banco
    await messageBroker.connect(handlePaymentUpdate);
});
const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit'); // <--- 1. Importação adicionada
const Order = require('./models/Order');
const messageBroker = require('./messageBroker');
const { connect, cache } = require('./redisClient');

const app = express();

// --- CONFIGURAÇÃO DE SEGURANÇA (REQ. ETAPA 3) ---

// 2. Limite de tamanho do JSON (200kb)
// Substitui o antigo app.use(express.json());
app.use(express.json({ limit: '200kb' })); 

// 3. Rate Limiting (10 req/min)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 10, // Max 10 requisições
  message: { error: 'Muitas requisições. Tente novamente em 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ------------------------------------------------

const v1Router = express.Router();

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

//ROTAS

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
v1Router.get('/orders/:id', cache(2592000), async (req, res) => {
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

// ROTA ADICIONADA: Listar todos os pedidos (necessária para resolver o erro 404/Cannot GET)
v1Router.get('/orders', async (req, res) => {
    try {
        const orders = await Order.find({}); // Busca todos os documentos
        res.json(orders);
    } catch (error) {
        console.error('Erro ao listar todos os pedidos:', error);
        res.status(500).json({ error: 'Erro ao listar todos os pedidos.' });
    }
});
app.use("/v1", v1Router);

const PORT = process.env.PORT || 3002;

// Inicialização
app.listen(PORT, async () => {
    await connect();
    console.log(`Order service rodando na porta ${PORT}`);
    // Conecta ao Kafka passando a função que sabe atualizar o banco
    await messageBroker.connect(handlePaymentUpdate);
});
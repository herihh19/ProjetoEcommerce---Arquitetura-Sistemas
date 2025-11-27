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
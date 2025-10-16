const express = require('express');
const mongoose = require('mongoose');
const Order = require('./models/Order');
const messageBroker = require('./messageBroker');

const app = express();
const v1Router = express.Router();a
app.use(express.json());

mongoose.connect(process.env.DATABASE_URL)
  .then(() => console.log('MongoDB conectado.'))
  .catch(err => console.error('Falha na conexão com MongoDB:', err));

// Exemplo de rota de criação de pedido
v1Router.post('/orders', async (req, res) => {
    try {
        const { clientId, items, total } = req.body;
        const newOrder = new Order({ clientId, items, total });
        await newOrder.save();
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ error: 'Erro ao criar pedido.' });
    }
});

app.use("/v1", v1Router);

const PORT = process.env.PORT || 3002;
app.listen(PORT, async () => {
    console.log(`Order service rodando na porta ${PORT}`);
    await messageBroker.connect();
});
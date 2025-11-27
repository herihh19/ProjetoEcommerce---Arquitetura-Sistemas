// kafkaConsumer.js
const { Kafka } = require('kafkajs');
const mongoose = require('mongoose');
const Payment = require('./models/Payment'); // Seu modelo de Pagamento

const kafka = new Kafka({
  clientId: 'payment-service',
  brokers: ['kafka:29092'], // Porta interna do Docker
});

const consumer = kafka.consumer({ groupId: 'payment-group' });

const runConsumer = async () => {
  await consumer.connect();
  // Inscreve no tópico que o order-service está usando
  await consumer.subscribe({ topic: 'orders-topic', fromBeginning: true });

  console.log('Payment Service: Escutando fila Kafka...');

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const prefix = `${topic}[${partition} | ${message.offset}]`;
        const payload = JSON.parse(message.value.toString());

        console.log(`- Novo pedido recebido: ${payload.orderId}`);

        // AQUI ACONTECE A MÁGICA:
        // Pegamos os dados que vieram do Kafka e salvamos na tabela de Pagamentos
        
        const newPayment = new Payment({
            orderId: payload.orderId,
            clientId: payload.clientId,
            amount: payload.total,
            status: 'APPROVED', // Simulando aprovação imediata
            paymentDetails: payload.paymentData // Dados do cartão, etc
        });

        await newPayment.save();
        console.log(`✔ Pagamento salvo no banco para o pedido ${payload.orderId}`);

      } catch (error) {
        console.error('Erro ao processar mensagem do Kafka:', error);
      }
    },
  });
};

module.exports = runConsumer;
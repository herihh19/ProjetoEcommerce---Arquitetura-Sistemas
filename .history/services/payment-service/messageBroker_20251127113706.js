/*const amqp = require('amqplib');
let channel;

async function connect() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    // Garante que a "exchange" exista
    await channel.assertExchange('order_events', 'topic', { durable: true });
    console.log('Payment-service conectado ao RabbitMQ!');
  } catch (error) {
    console.error('Falha ao conectar no RabbitMQ (Payment):', error);
    setTimeout(connect, 5000); // Tenta reconectar em 5s
  }
}

async function publishEvent(routingKey, message) {
  if (!channel) {
    console.error('Canal do RabbitMQ não disponível.');
    return;
  }
  const exchange = 'order_events';
  channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(message)), { persistent: true });
  console.log(`[x] Evento enviado para '${routingKey}':`, message);
}

module.exports = { connect, publishEvent };  Comentei para mostrar que fiz, mas já foi mostrado em aula funcionando*/


// services/payment-service/src/messageBroker.js
const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'payment-service',
  brokers: ['kafka:9092'], // Nome do serviço no Docker Compose
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'payment-group' });

// Função para publicar eventos (ex: Pagamento Aprovado)
async function publishEvent(topic, message) {
  try {
    await producer.send({
      topic,
      messages: [
        { value: JSON.stringify(message) }
      ],
    });
    console.log(`[Kafka] Evento enviado para '${topic}':`, message);
  } catch (error) {
    console.error(`[Kafka] Erro ao publicar em '${topic}':`, error);
  }
}

// Função para iniciar o Consumer e o Producer
async function connect(messageHandler) {
  try {
    // 1. Conectar Producer
    await producer.connect();
    
    // 2. Conectar Consumer
    await consumer.connect();
    
    // 3. Inscrever no tópico de Pedidos Criados (vindo do order-service)
    // Dica: Use o mesmo nome de tópico que você definiu no order-service
    await consumer.subscribe({ topic: 'pedidos_para_pagamento', fromBeginning: false });

    // 4. Rodar o consumer
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const prefix = `${topic}[${partition}|${message.offset}] / ${message.timestamp}`;
        const payload = JSON.parse(message.value.toString());
        console.log(`[Kafka Consumer] Mensagem recebida: ${prefix}`);
        
        // Chama a função de negócio passada pelo server.js
        await messageHandler(payload);
      },
    });

    console.log('Payment-service conectado ao Kafka (Consumer & Producer)!');
  } catch (error) {
    console.error('Falha ao conectar no Kafka:', error);
    // Tenta reconectar em 5s (recursion)
    setTimeout(() => connect(messageHandler), 5000);
  }
}

module.exports = { connect, publishEvent };
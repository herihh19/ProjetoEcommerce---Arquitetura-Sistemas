/*const amqp = require('amqplib');
const Order = require('./models/Order');
let channel;

async function connect() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    await channel.assertExchange('order_events', 'topic', { durable: true });
    console.log('Order-service conectado ao RabbitMQ!');
    startConsumer(); // Inicia o consumidor de eventos
  } catch (error) {
    console.error('Falha ao conectar no RabbitMQ (Order):', error);
    setTimeout(connect, 5000);
  }
}

async function publishEvent(routingKey, message) {
  const exchange = 'order_events';
  channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(message)), { persistent: true });
  console.log(`[x] Evento enviado para '${routingKey}':`, message);
}

async function startConsumer() {
  const exchange = 'order_events';
  const queueName = 'order_payment_update_queue';
  await channel.assertQueue(queueName, { durable: true });
  // Ouve apenas eventos de 'pagamento.processado'
  channel.bindQueue(queueName, exchange, 'pagamento.processado');

  console.log('Aguardando por eventos de pagamento...');
  channel.consume(queueName, async (msg) => {
    if (msg.content) {
      try {
        const { orderId, status } = JSON.parse(msg.content.toString());
        const updatedOrder = await Order.findByIdAndUpdate(orderId, { status }, { new: true });

        // Se o pedido foi pago, publica o próximo evento na cadeia
        if (updatedOrder && status === 'PAGO') {
          const eventPayload = {
            orderId: updatedOrder._id.toString(),
            clientId: updatedOrder.clientId,
            items: updatedOrder.items.map(i => ({ productId: i.productId, quantity: i.quantity })),
            total: updatedOrder.total,
          };
          // Publica o evento 'pedido.pago' para que os outros serviços (estoque, notificação) possam ouvir
          publishEvent('pedido.pago', eventPayload);
        }
        channel.ack(msg); // Confirma que a mensagem foi processada
      } catch (error) {
          console.error("Erro ao processar mensagem de pagamento:", error)
          // Em caso de erro, não confirma a mensagem para que ela possa ser reprocessada
      }
    }
  });
}

module.exports = { connect };*/
// services/order-service/src/messageBroker.js
// services/order-service/src/messageBroker.js
const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'order-service',
  brokers: ['kafka:9092'], // Nome do serviço no Docker
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'order-group' });

async function publishEvent(topic, message) {
  try {
    await producer.send({
      topic,
      messages: [
        { 
            // Usar o ID como key garante a ordem correta na partição
            key: message.orderId ? message.orderId.toString() : undefined,
            value: JSON.stringify(message) 
        }
      ],
    });
    console.log(`[Kafka Producer] Enviado para '${topic}':`, message);
  } catch (error) {
    console.error(`[Kafka Producer] Erro ao enviar para '${topic}':`, error);
  }
}

// A função connect agora recebe um callback 'messageHandler' para processar eventos recebidos
async function connect(messageHandler) {
  try {
    await producer.connect();
    await consumer.connect();

    // Inscreve no tópico de resposta dos pagamentos
    // Esse tópico deve ser o mesmo que o payment-service usa para enviar a confirmação
    await consumer.subscribe({ topic: 'pagamentos_processados', fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const payload = JSON.parse(message.value.toString());
        console.log(`[Kafka Consumer] Mensagem recebida de '${topic}':`, payload);
        
        // Chama a lógica de negócio no server.js
        if (messageHandler) {
            await messageHandler(payload);
        }
      },
    });

    console.log('Order-service conectado ao Kafka!');
  } catch (error) {
    console.error('Falha ao conectar no Kafka:', error);
    setTimeout(() => connect(messageHandler), 5000);
  }
}

module.exports = { connect, publishEvent };
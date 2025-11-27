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
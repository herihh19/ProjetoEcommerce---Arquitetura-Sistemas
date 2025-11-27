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
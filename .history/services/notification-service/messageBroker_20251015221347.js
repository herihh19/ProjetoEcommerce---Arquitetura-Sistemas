const amqp = require('amqplib');

async function connect() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();
    const exchange = 'order_events';
    await channel.assertExchange(exchange, 'topic', { durable: true });

    const queueName = 'notification_queue';
    await channel.assertQueue(queueName, { durable: true });
    // Ouve eventos com a chave 'pedido.pago'
    channel.bindQueue(queueName, exchange, 'pedido.pago');

    console.log('Aguardando por eventos para notificação...');
    channel.consume(queueName, (msg) => {
      if (msg.content) {
        handleOrderPaid(JSON.parse(msg.content.toString()));
        // Confirma que a mensagem foi processada com sucesso
        channel.ack(msg);
      }
    });
  } catch (error) {
    console.error('Falha no consumidor de notificação:', error);
    // Tenta reconectar em 5 segundos
    setTimeout(connect, 5000);
  }
}

function handleOrderPaid(event) {
  console.log('================================================');
  console.log(`📧 NOTIFICAÇÃO: Pedido ${event.orderId} PAGO!`);
  console.log(`   Cliente: ${event.clientId} | Valor: ${event.total}`);
  console.log('================================================');
  // Aqui você poderia adicionar a lógica real de envio de e-mail ou SMS
}

module.exports = { connect };
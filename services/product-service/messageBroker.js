const amqp = require('amqplib');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function startConsumer() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();
    const exchange = 'order_events';
    await channel.assertExchange(exchange, 'topic', { durable: true });

    const queueName = 'product_stock_update_queue';
    await channel.assertQueue(queueName, { durable: true });
    // Ouve apenas eventos de 'pedido.pago'
    channel.bindQueue(queueName, exchange, 'pedido.pago');

    console.log('Aguardando por eventos de pedido.pago para atualizar estoque...');
    channel.consume(queueName, (msg) => {
      if (msg.content) {
        handleOrderPaid(JSON.parse(msg.content.toString()));
        channel.ack(msg);
      }
    });
  } catch (error) {
    console.error('Erro no consumidor de estoque (Product):', error);
    setTimeout(startConsumer, 5000);
  }
}

async function handleOrderPaid(event) {
  try {
    const { items, orderId } = event;
    // Usa uma transação para garantir que o estoque de TODOS os produtos seja atualizado, ou nenhum.
    await prisma.$transaction(
      items.map(item =>
        prisma.product.update({
          where: { id: parseInt(item.productId) },
          data: { stock: { decrement: item.quantity } },
        })
      )
    );
    console.log(`Estoque atualizado para o pedido ${orderId}.`);
  } catch (error) {
    console.error(`Falha ao atualizar estoque para o pedido ${orderId}:`, error);
  }
}

module.exports = { startConsumer };
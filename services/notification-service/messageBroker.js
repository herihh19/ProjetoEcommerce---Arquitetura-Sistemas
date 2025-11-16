// notification-service/messageBroker.js

const amqp = require('amqplib');
const axios = require('axios'); // 1. Importa o axios

// 2. URL interna do Docker para o users-service (porta 3006)
// Usamos o nome do serviço 'users-service' que o Docker entende
const USERS_SERVICE_URL = 'http://users-service:3006/v1/users';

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
        // Chama a função async para lidar com a mensagem
        handleOrderPaid(JSON.parse(msg.content.toString()));
        // Confirma que a mensagem foi processada
        channel.ack(msg);
      }
    });
  } catch (error) {
    console.error('Falha no consumidor de notificação:', error);
    // Tenta reconectar em 5 segundos
    setTimeout(connect, 5000);
  }
}

// 3. Função atualizada para ser 'async' e buscar o nome
async function handleOrderPaid(event) {
  try {
    // 4. Usa o event.clientId (que veio do orders-service) para buscar o usuário
    const response = await axios.get(`${USERS_SERVICE_URL}/${event.clientId}`);
    
    // 5. Pega o nome do usuário da resposta
    const nomeCliente = response.data.name; 
    const orderId = event.orderId;

    // 6. CUMPRE O REQUISITO DE LOG!
    console.log('================================================');
    console.log(`📧 NOTIFICAÇÃO:`);
    console.log(`${nomeCliente}, seu pedido ${orderId} foi PAGO com sucesso e será despachado em breve.`);
    console.log('================================================');
    
  } catch (error) {
    console.error('Erro ao buscar usuário para notificação:', error.message);
    // Fallback: se a busca do nome falhar, loga a informação básica
    console.log(`📧 NOTIFICAÇÃO: Pedido ${event.orderId} PAGO! (Falha ao buscar nome do cliente)`);
  }
}

module.exports = { connect };
/*const amqp = require('amqplib');
const axios = require('axios'); // 1. Importa o axios

// 2. URL interna do Docker para o users-service (porta 3006)
// Usamos o nome do serviço 'users-service' que o Docker entende
const USERS_SERVICE_URL = 'http://users-service:3000/v1/users';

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
module.exports = { connect };*/

// notification-service/messageBroker.js
const { Kafka } = require('kafkajs');
const axios = require('axios');

// Configuração do cliente Kafka
const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: ['kafka:9092'], // Nome do serviço no Docker Compose
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const consumer = kafka.consumer({ groupId: 'notification-group' });

// URL interna do Docker para o users-service
// O users-service roda na porta 3000 DENTRO do container (a porta 3006 é só para fora)
const USERS_SERVICE_URL = 'http://users-service:3000/v1/users';

async function connect() {
  try {
    await consumer.connect();
    
    // Inscreve no tópico que o order-service emite quando tudo dá certo
    // fromBeginning: false -> Só pega notificações de agora em diante
    await consumer.subscribe({ topic: 'pedido.pago', fromBeginning: false });

    console.log('Notification Service conectado ao Kafka! Aguardando eventos...');

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
            const payload = JSON.parse(message.value.toString());
            console.log(`[Kafka] Notificação recebida para o Pedido: ${payload.orderId}`);
            
            // Chama a lógica de negócio
            await handleOrderPaid(payload);

        } catch (err) {
            console.error('Erro ao processar mensagem de notificação:', err);
        }
      },
    });

  } catch (error) {
    console.error('Falha ao conectar no Kafka (Notification):', error);
    // Tenta reconectar em 5 segundos
    setTimeout(connect, 5000);
  }
}

// Lógica de Negócio (Mantida igual, apenas adaptada para async/await onde precisa)
async function handleOrderPaid(event) {
  try {
    // O event.clientId deve vir do payload do Kafka enviado pelo OrderService
    const clientId = event.clientId;
    
    if (!clientId) {
        console.log(`📧 NOTIFICAÇÃO: Pedido ${event.orderId} PAGO! (Cliente desconhecido)`);
        return;
    }

    // Busca dados no User Service via HTTP (comunicação síncrona auxiliar)
    const response = await axios.get(`${USERS_SERVICE_URL}/${clientId}`);
    
    const nomeCliente = response.data.name || 'Cliente'; 
    const orderId = event.orderId;

    // LOG DE SUCESSO (REQUISITO DO PROFESSOR)
    console.log('================================================');
    console.log(`📧 NOTIFICAÇÃO:`);
    console.log(`${nomeCliente}, seu pedido ${orderId} foi PAGO com sucesso e será despachado em breve.`);
    console.log('================================================');
    
  } catch (error) {
    // Se der erro ao chamar o users-service (ex: timeout, usuario nao achado)
    console.error('Erro ao buscar usuário para notificação:', error.message);
    // Fallback: loga mesmo sem o nome
    console.log(`📧 NOTIFICAÇÃO: Pedido ${event.orderId} PAGO! (Falha ao buscar nome do cliente)`);
  }
}

module.exports = { connect };
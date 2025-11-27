const { Kafka } = require('kafkajs');
const axios = require('axios');

// URL do Users Service (interno do Docker)
// Certifique-se que a porta 3000 ou 3001 bate com o que está no docker-compose do users-service
const USERS_SERVICE_URL = 'http://users-service:3000/v1/users'; // CORREÇÃO PARA PORTA 3000
// OBS: Se no seu docker-compose o users-service roda na 3000, mude acima.

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: ['kafka:29092'], // Porta interna do Docker
});

// Grupo exclusivo para garantir que a notificação receba a mensagem
// independente dos outros serviços
const consumer = kafka.consumer({ groupId: 'notification-service-group' });

async function connect() {
  try {
    await consumer.connect();
    console.log('✅ Notification Service conectado ao Kafka!');

    // Inscreve no tópico que o Order Service emite quando tudo termina
    // No passo anterior (Order Service), chamamos esse tópico de 'order-paid-events'
    await consumer.subscribe({ topic: 'order-paid-events', fromBeginning: true });

    console.log('Aguardando eventos de pedidos pagos...');

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const payload = JSON.parse(message.value.toString());
        
        // Chama a sua lógica original de buscar nome e logar
        await handleOrderPaid(payload);
      },
    });

  } catch (error) {
    console.error('❌ Falha no consumidor de notificação:', error);
    setTimeout(connect, 5000);
  }
}

// Lógica de Negócio (Mantida igual à sua, apenas adaptada para o payload do Kafka)
async function handleOrderPaid(event) {
  try {
    // O payload do 'order-paid-events' tem: { orderId, clientId, items, total }
    console.log(`🔍 Buscando dados do cliente: ${event.clientId}`);

    const response = await axios.get(`${USERS_SERVICE_URL}/${event.clientId}`);
    const nomeCliente = response.data.name; 
    const orderId = event.orderId;

    // SEU LOG REQUISITADO:
    console.log('================================================');
    console.log(`📧 NOTIFICAÇÃO:`);
    console.log(`${nomeCliente}, seu pedido ${orderId} foi PAGO com sucesso e será despachado em breve.`);
    console.log('================================================');
    
  } catch (error) {
    console.error('Erro ao buscar usuário para notificação:', error.message);
    // Fallback
    console.log(`📧 NOTIFICAÇÃO (Fallback): Pedido ${event.orderId} PAGO! (Cliente ID: ${event.clientId})`);
  }
}

module.exports = { connect };
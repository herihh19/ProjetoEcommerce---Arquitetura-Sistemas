const { Kafka } = require('kafkajs');
const Order = require('./models/Order');

// Configuração do cliente Kafka
const kafka = new Kafka({
  clientId: 'order-service',
  brokers: ['kafka:29092'], // Porta interna do Docker
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'order-service-group' });

async function connect() {
  try {
    // 1. Conectar Producer
    await producer.connect();
    console.log('✅ Kafka Producer conectado!');

    // 2. Conectar Consumer (Para ouvir atualizações de pagamento)
    await consumer.connect();
    console.log('✅ Kafka Consumer conectado!');

    // 3. Inscrever nos tópicos que queremos ouvir
    // Vamos ouvir o tópico onde o Payment Service avisa que processou o pagamento
    await consumer.subscribe({ topic: 'payment-updates', fromBeginning: true });

    // 4. Iniciar o processamento de mensagens (Consumer)
    await startConsumer();

  } catch (error) {
    console.error('❌ Falha ao conectar no Kafka:', error);
    // Tenta reconectar em 5 segundos se falhar
    setTimeout(connect, 5000);
  }
}

// Função para enviar mensagens (Producer)
async function publishEvent(topic, message) {
  try {
    await producer.send({
      topic: topic,
      messages: [
        { value: JSON.stringify(message) }
      ],
    });
    console.log(`[x] Evento enviado para o tópico '${topic}'`);
  } catch (error) {
    console.error(`Erro ao publicar no tópico ${topic}:`, error);
  }
}

// Lógica de consumo (Consumer)
async function startConsumer() {
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const payload = JSON.parse(message.value.toString());
        console.log(`Evento recebido do tópico ${topic}:`, payload);

        // Lógica: Atualizar status do pedido quando o pagamento for processado
        if (topic === 'payment-updates') {
          const { orderId, status } = payload;
          
          // Atualiza o pedido no banco
          const updatedOrder = await Order.findByIdAndUpdate(orderId, { status }, { new: true });

          if (updatedOrder && (status === 'PAGO' || status === 'APPROVED')) {
             console.log(`✅ Pedido ${orderId} atualizado para PAGO/APPROVED.`);

             // Opcional: Avisar outros sistemas que finalizou
             const eventPayload = {
                orderId: updatedOrder._id.toString(),
                clientId: updatedOrder.clientId,
                items: updatedOrder.items,
                total: updatedOrder.total,
             };
             // Se precisar avisar notificação/estoque, descomente abaixo:
             // await publishEvent('order-paid-events', eventPayload);
          }
        }
      } catch (error) {
        console.error("Erro ao processar mensagem do Kafka:", error);
      }
    },
  });
}

module.exports = { connect, publishEvent };
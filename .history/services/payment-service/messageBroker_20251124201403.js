const { Kafka } = require('kafkajs');
const { PrismaClient } = require('@prisma/client');

// Instancia o Prisma aqui para salvar dados direto do Consumer
const prisma = new PrismaClient();

// Configuração do Kafka
const kafka = new Kafka({
  clientId: 'payment-service',
  brokers: ['kafka:29092'], // Endereço interno do Docker
});

const producer = kafka.producer();
const consumer = kafka.consumer({ groupId: 'payment-service-group' });

async function connect() {
  try {
    // 1. Conecta Producer (para enviar confirmações) e Consumer (para ler pedidos)
    await producer.connect();
    await consumer.connect();
    console.log('✅ Payment Service: Conectado ao Kafka!');

    // 2. Inscreve no tópico de pedidos (criado pelo Order Service)
    await consumer.subscribe({ topic: 'orders-topic', fromBeginning: true });

    // 3. Inicia o loop para ler mensagens
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const payload = JSON.parse(message.value.toString());
          console.log(`[Kafka] Novo pedido recebido: ${payload.orderId}`);

          // Chama a função que salva no banco
          await createPendingPayment(payload);

        } catch (error) {
          console.error('❌ Erro ao processar mensagem do Kafka:', error);
        }
      },
    });

  } catch (error) {
    console.error('❌ Falha ao conectar no Kafka (Payment):', error);
    // Tenta reconectar em 5s se falhar
    setTimeout(connect, 5000);
  }
}

// Função auxiliar: Salva o pagamento PENDENTE no banco via Prisma
async function createPendingPayment(payload) {
  try {
    // Verifica se já existe para não duplicar (Idempotência)
    // Ajuste 'payload.orderId' para String ou Int conforme seu schema.prisma
    const exists = await prisma.payment.findFirst({
      where: { orderId: payload.orderId.toString() } 
    });

    if (!exists) {
      await prisma.payment.create({
        data: {
          orderId: payload.orderId.toString(),
          orderTotal: parseFloat(payload.total),
          amountPaid: 0, // Começa zerado
          paymentMethod: "CREDIT_CARD", // Valor padrão ou vindo do payload
          status: "PENDENTE"
        }
      });
      console.log(`✔ Pagamento criado no banco para OrderID: ${payload.orderId}`);
    } else {
        console.log(`⚠ Pagamento já existia para OrderID: ${payload.orderId}`);
    }
  } catch (err) {
    console.error("Erro ao salvar pagamento via Kafka:", err);
  }
}

// Função para publicar eventos (usada no server.js após processar pagamento)
async function publishEvent(topic, message) {
  try {
    await producer.send({
      topic: topic,
      messages: [
        { value: JSON.stringify(message) }
      ],
    });
    console.log(`[x] Evento enviado para '${topic}':`, message);
  } catch (error) {
    console.error(`Erro ao publicar no tópico ${topic}:`, error);
  }
}

module.exports = { connect, publishEvent };
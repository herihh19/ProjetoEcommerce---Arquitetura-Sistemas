const express = require('express');
const messageBroker = require('./messageBroker'); // Assumindo que você tem o mesmo messageBroker.js
const app = express();

// --- LÓGICA DO CONSUMER (O QUE FALTA) ---
async function setupConsumer() {
  // Garante que a conexão com o RabbitMQ está pronta
  await messageBroker.connect(); 

  // Pede ao messageBroker para "ouvir" (subscrever) o evento 'pagamento.processado'
  await messageBroker.subscribe('pagamento.processado', (data) => {
    
    // data é o payload que o payments-service enviou: { orderId, status }
    console.log('Evento [pagamento.processado] recebido:', data); 
    
    const { orderId, status } = data;

    // Seu requisito de log:
    if (status === 'PAGO') {
      // Por enquanto, só temos o ID do pedido, não o nome do cliente.
      console.log(`[Notificação]: Pedido ${orderId}, seu pedido foi PAGO com sucesso e será despachado em breve.`);
    }
    
    // Adicione mais lógicas se precisar (ex: status === 'CANCELADO')
  });
}
// ----------------------------------------

const PORT = process.env.PORT || 3004;
app.listen(PORT, async () => {
  console.log(`Notification service escutando na porta ${PORT}`);
  // Inicia o servidor E o consumer
  await setupConsumer(); 
});
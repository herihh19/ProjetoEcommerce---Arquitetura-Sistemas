// notification-service/server.js (O CÓDIGO CORRETO)

const express = require('express');
const messageBroker = require('./messageBroker');
const app = express();

const PORT = process.env.PORT || 3004;

app.listen(PORT, async () => {
  console.log(`Notification service escutando na porta ${PORT}`);
  // Apenas chame o 'connect'. 
  // A lógica do consumer JÁ ESTÁ DENTRO dele.
  await messageBroker.connect(); 
});
// notification-service/server.js
const express = require('express');
const messageBroker = require('./messageBroker');
const app = express();

const PORT = process.env.PORT || 3004;

// Endpoint de health check (opcional, mas bom pra saber se está vivo)
app.get('/health', (req, res) => {
    res.send('Notification Service is running');
});

app.listen(PORT, async () => {
  console.log(`Notification service escutando na porta ${PORT}`);
  
  // Conecta ao Kafka e começa a escutar o tópico
  await messageBroker.connect(); 
});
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
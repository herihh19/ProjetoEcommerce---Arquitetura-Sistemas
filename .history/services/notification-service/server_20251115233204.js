const express = require('express');
const messageBroker = require('./messageBroker'); // Apenas importe
const app = express();

const PORT = process.env.PORT || 3004;
app.listen(PORT, async () => {
  console.log(`Notification service escutando na porta ${PORT}`);
  // Apenas chame o connect. Ele vai iniciar o consumer automaticamente.
  await messageBroker.connect(); 
});
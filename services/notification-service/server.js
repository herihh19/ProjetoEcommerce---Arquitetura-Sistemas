const express = require('express');
const messageBroker = require('./messageBroker');
const app = express();

const PORT = process.env.PORT || 3004;
app.listen(PORT, async () => {
  console.log(`Notification service escutando na porta ${PORT}`);
  await messageBroker.connect();
});
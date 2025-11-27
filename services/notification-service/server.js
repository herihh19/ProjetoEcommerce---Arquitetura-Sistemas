const express = require('express');
const rateLimit = require('express-rate-limit'); // <--- 1. Importação adicionada
const messageBroker = require('./messageBroker');
const app = express();

// --- CONFIGURAÇÃO DE SEGURANÇA (REQ. ETAPA 3) ---

// 2. Limite de tamanho do JSON (200kb)
app.use(express.json({ limit: '200kb' }));

// 3. Rate Limiting (10 req/min)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 10, // Max 10 requisições
  message: { error: 'Muitas requisições. Tente novamente em 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ------------------------------------------------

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
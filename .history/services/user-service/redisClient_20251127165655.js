const redis = require('redis');

// URL de conexão baseada no nome do serviço no Docker ('redis-cache')
const client = redis.createClient({
    url: 'redis://redis-cache:6379'
});

client.on('error', (err) => console.log('Redis Client Error', err));

async function connect() {
    if (!client.isOpen) {
        await client.connect();
        console.log("Conectado ao Redis!");
    }
}

// Middleware para cachear rotas do Express
function cache(duration) {
    return async (req, res, next) => {
        try {
            // Se o Redis cair, a API continua funcionando sem cache
            if (!client.isOpen) return next();

            const key = req.originalUrl || req.url;
            const cachedData = await client.get(key);
            
            if (cachedData) {
                console.log(`[CACHE HIT] Recuperado do Redis: ${key}`);
                return res.json(JSON.parse(cachedData));
            } else {
                console.log(`[CACHE MISS] Buscando no banco: ${key}`);
                const originalSend = res.json;
                res.json = (body) => {
                    // duration = -1 significa infinito (para payments/types)
                    if (duration === -1) {
                        client.set(key, JSON.stringify(body));
                    } else {
                        client.setEx(key, duration, JSON.stringify(body));
                    }
                    originalSend.call(res, body);
                };
                next();
            }
        } catch (error) {
            console.error("Erro no middleware de cache:", error);
            next();
        }
    };
}

module.exports = { client, connect, cache };
```
*Observação: O código acima já está configurado para conectar no host `redis-cache` que vimos na sua foto.*

---

### Passo 3: Instalar a dependência

No terminal, instale a biblioteca do Redis nos serviços:

```bash
cd services/users-service && npm install redis
cd ../products-service && npm install redis
cd ../order-service && npm install redis
cd ../payment-service && npm install redis
cd ../..
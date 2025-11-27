const axios = require('axios');

// --- CONFIGURAÇÃO DAS PORTAS ---
// Ajuste conforme o seu docker-compose.yml
const USERS_API = 'http://localhost:3001/v1';    // User Service
const PRODUCTS_API = 'http://localhost:3001/v1'; // Product Service (as vezes rodam juntos ou na 3000)
const ORDERS_API = 'http://localhost:3002/v1';   // Order Service
const PAYMENTS_API = 'http://localhost:3003/v1'; // Payment Service

// Função auxiliar para esperar (delay)
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runSeed() {
    console.log("🌱 Iniciando Seed End-to-End...");

    try {
        // 1. CRIAR USUÁRIO (Se você tiver esse serviço)
        // Se não tiver endpoint de criar, você terá que pegar um ID manual do banco
        console.log("\n1. Criando Usuário...");
        // Ajuste a rota conforme seu User Service
        // const userResponse = await axios.post(`${USERS_API}/users`, {
        //     name: "Maria Seed",
        //     email: `maria${Date.now()}@teste.com`,
        //     password: "123"
        // });
        // const userId = userResponse.data._id || userResponse.data.id;
        
        // MODO SIMPLIFICADO (Se não tiver endpoint de user pronto, usamos ID fixo para teste)
        const userId = "user_123_test"; 
        console.log(`✅ Usuário definido: ${userId}`);


        // 2. DEFINIR PRODUTO
        // Mesma lógica: cria via API ou define fixo
        console.log("\n2. Definindo Produto...");
        const productItem = {
            productId: "prod_iphone_15",
            quantity: 1,
            price: 5000.00
        };
        console.log(`✅ Produto definido: ${productItem.productId}`);


       // 3. CRIAR PEDIDO (Order Service) -> ACIONA KAFKA
        console.log("\n3. Criando Pedido...");
        const orderPayload = {
            clientId: userId,
            items: [productItem],
            total: 5000.00,
            paymentData: {
                cardToken: "tok_visa_123",
                cardHolder: "MARIA SEED"
            }
        };

        const orderResponse = await axios.post(`${ORDERS_API}/orders`, orderPayload);
        
        // --- CORREÇÃO AQUI ---
        // Verifica se o pedido veio dentro de "order" ou direto no corpo da resposta
        const orderData = orderResponse.data.order || orderResponse.data;
        const orderId = orderData._id || orderData.id; 
        // ---------------------

        if (!orderId) {
            console.error("RESPOSTA DO SERVIDOR:", JSON.stringify(orderResponse.data, null, 2));
            throw new Error("O servidor respondeu, mas não veio ID no pedido.");
        }

        console.log(`✅ Pedido Criado! ID: ${orderId}`);
        console.log(`📨 (O Order Service deve ter enviado mensagem para o Kafka agora...)`);


        // 4. AGUARDAR PROCESSAMENTO ASSÍNCRONO
        // O Payment Service precisa receber a mensagem do Kafka e salvar no banco.
        // Vamos tentar buscar o pagamento algumas vezes até ele aparecer.
        console.log("\n4. Aguardando Payment Service processar mensagem do Kafka...");
        
        let paymentId = null;
        let attempts = 0;

        while (!paymentId && attempts < 10) {
            await sleep(1000); // Espera 2 segundos
            attempts++;
            
            try {
                // Busca pagamentos deste pedido
                const payResponse = await axios.get(`${PAYMENTS_API}/payments/order/${orderId}`);
                const payments = payResponse.data;

                if (payments && payments.length > 0) {
                    paymentId = payments[0].id; // Pega o ID do primeiro pagamento encontrado
                    console.log(`✅ Pagamento encontrado no banco! ID: ${paymentId} (Status: ${payments[0].status})`);
                } else {
                    process.stdout.write("."); // Loading effect
                }
            } catch (err) {
                process.stdout.write("x");
            }
        }

        if (!paymentId) {
            throw new Error("Timeout: O pagamento não foi criado pelo Kafka a tempo.");
        }


        // 5. CONFIRMAR PAGAMENTO (Payment Service) -> ACIONA KAFKA DE VOLTA
        console.log("\n5. Confirmando Pagamento (Simulando Gateway)...");
        const processResponse = await axios.patch(`${PAYMENTS_API}/payments/${paymentId}/process`, {
            status: "SUCESSO"
        });
        console.log(`✅ Pagamento Confirmado! Status novo: ${processResponse.data.status}`);
        console.log(`📨 (O Payment Service enviou 'payment-updates' para o Kafka)`);


        // 6. VERIFICAÇÃO FINAL (Order Service)
        // O Order Service deve ter ouvido a volta e atualizado o status para PAGO.
        console.log("\n6. Verificando Status Final do Pedido...");
        await sleep(2000); // Dá tempo do Kafka processar a volta

        const finalOrderCheck = await axios.get(`${ORDERS_API}/orders/${orderId}`);
        const finalStatus = finalOrderCheck.data.status;

        console.log(`\n==========================================`);
        console.log(`RESULTADO FINAL DO FLUXO END-TO-END:`);
        console.log(`Pedido ID: ${orderId}`);
        console.log(`Status Final: ${finalStatus}`); // Deve ser PAGO ou APPROVED
        console.log(`==========================================\n`);

    } catch (error) {
        console.error("\n❌ ERRO NO SEED:");
        if (error.response) {
            console.error(`Status: ${error.response.status}`);
            console.error(`Data:`, error.response.data);
        } else {
            console.error(error.message);
        }
    }
}

runSeed();
const axios = require('axios');

// Configuração das URLs dos serviços
const USERS_URL = 'http://localhost:3006/v1/users';
const PRODUCTS_URL = 'http://localhost:3001/v1/products';
const ORDERS_URL = 'http://localhost:3002/v1/orders';
const PAYMENTS_URL = 'http://localhost:3003/v1/payments';

// Função auxiliar para esperar (delay)
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runSeeds() {
    console.log('🌱 INICIANDO SEED DO SISTEMA (FLUXO END-TO-END)...\n');

    try {
        // 1. CRIAR USUÁRIO
        console.log('1. Criando Usuário...');
        const userPayload = { name: "Seed User", email: `seed.${Date.now()}@teste.com` };
        const userRes = await axios.post(USERS_URL, userPayload);
        const userId = userRes.data.id; 
        console.log(`✅ Usuário criado com ID: ${userId}`);

        // 2. CRIAR PRODUTO
        console.log('\n2. Criando Produto...');
        const productPayload = { name: "Produto Seed", description: "Teste Automático", price: 100.00, stock: 10 };
        const productRes = await axios.post(PRODUCTS_URL, productPayload);
        const productId = productRes.data.id;
        console.log(`✅ Produto criado com ID: ${productId}`);

        // 3. CRIAR PEDIDO (Gatilho do Kafka)
        console.log('\n3. Criando Pedido (Disparando Kafka)...');
        const orderPayload = {
            clientId: userId.toString(), // Garante consistência com o usuário criado
            items: [{ productId: productId.toString(), quantity: 1, price: 100.00 }],
            total: 100.00,
            paymentData: { method: "PIX_SEED" }
        };
        const orderRes = await axios.post(ORDERS_URL, orderPayload);
        const orderId = orderRes.data.order._id;
        console.log(`✅ Pedido criado com ID: ${orderId}`);
        console.log('   (Evento enviado para o Kafka...)');

        // 4. AGUARDAR PROCESSAMENTO DO KAFKA
        console.log('\n4. Aguardando 5 segundos para o Payment-Service consumir a mensagem...');
        await wait(5000);

        // 5. VERIFICAR SE O PAGAMENTO FOI CRIADO (Consistência)
        console.log('5. Verificando Pagamento Automático...');
        const paymentsRes = await axios.get(`${PAYMENTS_URL}/order/${orderId}`);
        
        if (paymentsRes.data.length > 0) {
            const paymentId = paymentsRes.data[0].id;
            console.log(`✅ Pagamento encontrado no banco! ID: ${paymentId} (Status: ${paymentsRes.data[0].status})`);
            
            // 6. CONFIRMAR PAGAMENTO (Fechar o ciclo)
            console.log('\n6. Confirmando Pagamento...');
            await axios.patch(`${PAYMENTS_URL}/${paymentId}/process`, {
                status: "SUCESSO",
                amountPaid: 100.00
            });
            console.log('✅ Pagamento confirmado! Verifique os logs do Notification Service.');
        } else {
            console.error('❌ ERRO: Pagamento não foi encontrado. O Kafka falhou?');
        }

    } catch (error) {
        console.error('\n❌ FALHA NO SEED:', error.message);
        if (error.response) {
            console.error('Detalhes:', error.response.data);
        }
    }
}

runSeeds();
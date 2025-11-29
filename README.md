E-commerce Microservices

Este projeto implementa uma arquitetura de microsserviços para um e-commerce.

A solução utiliza comunicação assíncrona orientada a eventos com Apache Kafka, cache distribuído com Redis, API Gateway com Kong, bancos de dados heterogêneos (PostgreSQL e MongoDB) e proteção contra ataques (Rate Limiting).

🚀 Tecnologias e Arquitetura

Linguagem: Node.js (Express)
API Gateway: Kong (DB-less mode) - Ponto único de entrada.
Mensageria: Apache Kafka + Zookeeper (Confluent).
Cache: Redis.
Bancos de Dados: PostgreSQL (Users, Products, Payments) e MongoDB (Orders).
Infraestrutura: Docker & Docker Compose.
Monitoramento: Kafka UI, Redis Commander, Mongo Express, PgAdmin, Kong Manager.


Fluxo de Dados (End-to-End)
Pedido Criado: O order-service recebe a requisição via Kong, salva no Mongo e produz um evento no Kafka (pedidos_para_pagamento).
Processamento: O payment-service consome o evento e cria o registro de pagamento no Postgres (status PENDENTE).
Confirmação: Ao confirmar o pagamento (PATCH), um novo evento (pagamentos_processados) é disparado.
Notificação: O notification-service consome a confirmação, consulta os dados do usuário e exibe o log de envio.

🛠️ Como Rodar o Projeto

Requisito: Docker e Docker Compose instalados.

Subir o ambiente:
Execute o comando abaixo na raiz do projeto. Ele irá construir as imagens, instalar dependências e subir todos os containers.

docker compose up -d --build


Atenção: Aguarde cerca de 60 segundos após o comando finalizar para garantir que o Kafka, o Zookeeper e o Kong completem as suas inicializações.

Verificar Status:
Certifique-se de que todos os containers estão com status Up:

docker ps


🧪 Roteiro de Testes (Passo a Passo)

Para facilitar a correção, um arquivo executável requests.sh está disponível na raiz com todos os cURLs prontos, já configurados para usar o Kong Gateway (Porta 8000).

1. Teste de Fluxo Completo (Kafka)

A. Criar Dados Iniciais (Seeds):
Use os comandos do requests.sh para criar Usuário e Produto.

B. Criar Pedido (Gatilho):
Ao criar um pedido, o sistema dispara o evento assíncrono.

curl -X POST http://localhost:8000/v1/orders ...


C. Confirmar Pagamento:
Ao confirmar o pagamento, o ciclo fecha-se e a notificação é gerada no terminal do Docker.

curl -X PATCH http://localhost:8000/v1/payments/{ID}/process ...


2. Teste de Segurança (Rate Limit)

Tente realizar mais de 10 requisições por minuto em qualquer rota. A API retornará erro 429 Too Many Requests.

📸 Evidências de Funcionamento

1. Infraestrutura e Kafka (Kafka UI)

O painel do Kafka UI demonstra que os Consumer Groups (order-group, payment-group, notification-group) estão estáveis e conectados.
<img width="1803" height="473" alt="kafka ui" src="https://github.com/user-attachments/assets/3036e780-fb67-4040-9722-2f4ecb2db2a5" />

2. API Gateway (Kong Manager)

Visualização do Painel do Kong demonstrando que os 4 microsserviços (user, product, order, payment) foram reconhecidos e estão ativos (Enabled).

<img width="1894" height="863" alt="image" src="https://github.com/user-attachments/assets/8b010c7f-7689-49ff-ab4d-ab0355af893a" />

3. Fluxo End-to-End (Log de Notificação)

O log do notification-service comprova que a mensagem percorreu todo o trajeto (Order -> Kafka -> Payment -> Kafka -> Notification) com sucesso.
<img width="1046" height="278" alt="notificacao kafka" src="https://github.com/user-attachments/assets/6746b41d-dbff-453d-9804-7e832750276c" />

4. Teste de Performance (Cache Redis)

Comparativo de tempo de resposta na rota /payments/types.

1.ª Requisição: Tempo maior (Processamento no Backend e Banco).
2.ª Requisição: Tempo extremamente baixo (Hit no Cache Redis).

<img width="1048" height="280" alt="Captura de tela 2025-11-28 110609" src="https://github.com/user-attachments/assets/6433c936-01c3-4ff9-9293-b62843b9880a" />

🔗 Interfaces de Gerenciamento

O projeto expõe as seguintes interfaces visuais para facilitar a correção e o monitoramento:

Kong Manager: http://localhost:8002

Kafka UI: http://localhost:8080

Redis Commander: http://localhost:8082

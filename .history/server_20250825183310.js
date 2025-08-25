const express = require('express');
const app = express();
app.use(express.json());
// ================================
// "Banco de dados" em memória
// ================================
let produtos = [
{ id: 1, nome: 'Teclado Mecânico', preco: 250.00, estoque: 10 },
{ id: 2, nome: 'Mouse Gamer', preco: 150.00, estoque: 15 },
{ id: 3, nome: 'Monitor 24"', preco: 900.00, estoque: 5 }
];
let pedidos = [];
let proximoProdutoId = produtos.length + 1;
let proximoPedidoId = 1;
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

// ================================
// Helpers de validação/utilidade
// ================================
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isValidPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isValidStock = (v) => Number.isInteger(v) && v >= 0;
function parseId(param) {
const id = Number(param);
if (!Number.isInteger(id) || id <= 0) return null;
return id;

}
function findProdutoById(id) {
return produtos.find(p => p.id === id);
}
// ================================
// Rotas de Produtos
// ================================
// GET /produtos - lista todos
app.get('/produtos', (req, res) => {
res.json(produtos);
});
// GET /produtos/:id - busca por id
app.get('/produtos/:id', (req, res) => {
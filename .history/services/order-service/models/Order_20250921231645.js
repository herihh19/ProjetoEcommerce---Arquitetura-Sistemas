const mongoose = require('mongoose');

// Schema dos itens do pedido
const itemSchema = new mongoose.Schema({
  productId: { type: String, required: true },   // ID do produto
  quantity: { type: Number, required: true },    // quantidade comprada
  price: { type: Number, required: true }        // preço unitário no momento da compra
}, { _id: false });

// Schema principal do Pedido
const orderSchema = new mongoose.Schema({
  clientId: { type: String, required: true },    // ID do cliente que fez o pedido
  items: { type: [itemSchema], required: true }, // lista de produtos
  total: { type: Number, required: true },       // valor total do pedido
  status: {                                      // status do pedido
    type: String,
    enum: ["AGUARDANDO_PAGAMENTO", "PAGO", "CANCELADO"],
    default: "AGUARDANDO_PAGAMENTO"
  },
  createdAt: { type: Date, default: Date.now }   // data de criação
});

// Exporta o modelo para ser usado no server.js
module.exports = mongoose.model('Order', orderSchema);

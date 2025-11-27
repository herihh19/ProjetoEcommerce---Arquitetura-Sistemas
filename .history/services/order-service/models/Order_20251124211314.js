const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: true
  },
  items: [{
    productId: String,
    quantity: Number,
    price: Number
  }],
  total: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    // AQUI ESTÁ A CORREÇÃO: Adicione 'PENDENTE', 'PAGO', 'CANCELADO'
    enum: ['pending', 'paid', 'canceled', 'PENDENTE', 'PAGO', 'CANCELADO', 'APPROVED'], 
    default: 'PENDENTE'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Order', orderSchema);
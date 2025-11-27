const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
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
    default: 'PENDENTE' 
    // SEM 'enum': Agora ele aceita qualquer palavra (PENDENTE, PAGO, etc)
  },
  paymentData: { // Adicionei para garantir que não dê erro se vier
    type: Object 
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Order', OrderSchema);
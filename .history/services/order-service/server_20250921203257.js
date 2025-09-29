const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  productId: String,
  quantity: Number,
  price: Number
}, { _id: false });

const orderSchema = new mongoose.Schema({
  clientId: String,
  items: [itemSchema],
  total: Number,
  status: { type: String, enum: ["AGUARDANDO_PAGAMENTO","PAGO","CANCELADO"], default: "AGUARDANDO_PAGAMENTO" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);

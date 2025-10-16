const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  clientId: { type: String, required: true },
  items: { type: [itemSchema], required: true },
  total: { type: Number, required: true },
  status: {
    type: String,
    enum: ["AGUARDANDO_PAaGAMENTO", "PAGO", "CANCELADO"],
    default: "AGUARDANDO_PAGAMENTO"
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);

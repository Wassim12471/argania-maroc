import mongoose from 'mongoose';

export const ORDER_STATUSES = ['nouvelle', 'confirmee', 'expediee', 'livree', 'annulee'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    slug: String,
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, required: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    customer: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, trim: true, lowercase: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
    },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    total: { type: Number, required: true },
    paymentMethod: { type: String, default: 'cod' }, // cod = paiement à la livraison
    status: { type: String, enum: ORDER_STATUSES, default: 'nouvelle' },
    note: String,
    acceptedTermsAt: Date,
  },
  { timestamps: true }
);

// Liste des commandes de l'administration (filtre par statut, plus récentes d'abord) et recherche par client
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'customer.phone': 1 });

export const Order = mongoose.model('Order', orderSchema);

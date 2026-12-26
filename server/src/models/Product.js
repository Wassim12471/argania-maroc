import mongoose from 'mongoose';

const faqSchema = new mongoose.Schema({ q: String, a: String }, { _id: false });

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    // seuls a-z, 0-9 et tirets: c'est ce que le routeur SEO reconnaît (sinon la fiche renverrait une 404)
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 100, match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Adresse (slug) invalide: lettres minuscules, chiffres et tirets seulement.'] },
    category: { type: String, required: true, index: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 400 },
    description: { type: String, required: true },
    benefits: [String],
    ingredients: String,
    usage: String,
    size: String,
    price: { type: Number, required: true, min: 0, max: 1000000 },
    compareAtPrice: { type: Number, min: 0 },
    stock: { type: Number, default: 0, min: 0, validate: { validator: Number.isInteger, message: 'Le stock doit être un nombre entier.' } },
    images: [String],
    featured: { type: Boolean, default: false, index: true },
    faq: [faqSchema],
  },
  { timestamps: true }
);

productSchema.index({ createdAt: -1 });
productSchema.index({ category: 1, featured: -1, createdAt: -1 });

export const Product = mongoose.model('Product', productSchema);

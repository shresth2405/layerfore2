const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    productName: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true },
    materials: [{ type: String }],
    thumbnail: { type: String, required: true },
    images: [{ type: String }],
    modelUrl: { type: String, required: true },
    modelPublicId: { type: String, default: null },
    imagePublicIds: [{ type: String }],
    specs: { type: mongoose.Schema.Types.Mixed, default: {} },
    features: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model('Product', ProductSchema);

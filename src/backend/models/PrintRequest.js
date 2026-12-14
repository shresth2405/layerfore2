const mongoose = require('mongoose');

const PrintRequestSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    customerEmail: { type: String, required: true },
    product: {
      file: { type: String, required: true },
      filePublicId: { type: String, default: null },
      storedFileName: { type: String, default: null, index: true },
      fileName: { type: String, required: true },
      material: { type: String, required: true },
      color: { type: String, required: true },
      infill: { type: Number, required: true },
      layerHeight: { type: Number, required: true },
    },
    status: { type: String, default: 'Quoted' },
    estimatedPrice: { type: Number, required: true },
    quotation: { type: String },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.PrintRequest || mongoose.model('PrintRequest', PrintRequestSchema);

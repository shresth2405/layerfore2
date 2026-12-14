const mongoose = require('mongoose');

const ConsultationSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    name: { type: String, required: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true },
    message: { type: String, required: true, maxlength: 4000 },
    status: { type: String, default: 'Received' },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Consultation || mongoose.model('Consultation', ConsultationSchema);

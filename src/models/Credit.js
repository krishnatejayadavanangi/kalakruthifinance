import mongoose from 'mongoose';

const CreditSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  personName: {
    type: String,
    required: true,
  },
  purpose: {
    type: String,
    default: '',
  },
  amount: {
    type: Number,
    required: true,
    default: 0,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['Pending', 'Settled'],
    default: 'Pending',
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

export default mongoose.models.Credit || mongoose.model('Credit', CreditSchema);
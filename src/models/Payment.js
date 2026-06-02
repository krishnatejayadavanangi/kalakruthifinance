import mongoose from 'mongoose';

// Force model recreation
if (mongoose.models.Payment) {
  delete mongoose.models.Payment;
}

const InstallmentSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    default: 0,
  },
  date: {
    type: Date,
    required: true,
  },
  note: {
    type: String,
    default: '',
  },
}, { _id: true });

const PaymentSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  customerName: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    default: '',
  },
  occasion: {
    type: String,
    required: true,
  },

  // ✅ FROM PROJECT — these come from the Event form
  amount: {
    type: Number,
    default: 0,    // Base service price
  },
  allowance: {
    type: Number,
    default: 0,    // Extra fees (added to total)
  },
  advance: {
    type: Number,
    default: 0,    // Initial payment received (counted in received)
  },

  // ✅ AUTO-CALCULATED
  totalAmount: {
    type: Number,
    default: 0,    // = amount + allowance
  },
  advancePaid: {
    type: Number,
    default: 0,    // = advance + sum of installments
  },
  remainingAmount: {
    type: Number,
    default: 0,    // = totalAmount - advancePaid
  },

  installments: {
    type: [InstallmentSchema],
    default: [],
  },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Completed'],
    default: 'Pending',
  },
}, {
  timestamps: true,
});

const Payment = mongoose.model('Payment', PaymentSchema);
export default Payment;
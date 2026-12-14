import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  flowType: {
    type: String,
    required: true,
    enum: ['EXPENSE', 'INCOME', 'TRANSFER', 'KHATA_GAVE', 'KHATA_GOT']
  },
  amount: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null },
  toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null },
  partyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', default: null },
  affectWallet: { type: Boolean, default: true },
  category: { type: String, trim: true, maxlength: 60, default: 'Other' },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  dueDate: { type: Date, default: null },
  date: { type: Date, required: true, default: Date.now }
}, { timestamps: true });

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, partyId: 1, date: -1 });
transactionSchema.index({ userId: 1, accountId: 1, date: -1 });
transactionSchema.index({ userId: 1, flowType: 1, date: -1 });

export default mongoose.model('Transaction', transactionSchema);

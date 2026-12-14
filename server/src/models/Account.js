import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  type: { type: String, required: true, enum: ['CASH', 'BANK', 'UPI', 'CARD'] },
  balance: { type: Number, required: true, default: 0, validate: Number.isSafeInteger }
}, { timestamps: true });

accountSchema.index({ userId: 1, name: 1 }, { unique: true });
export default mongoose.model('Account', accountSchema);

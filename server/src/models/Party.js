import mongoose from 'mongoose';

const partySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, trim: true, maxlength: 20, default: '' },
  category: { type: String, trim: true, maxlength: 60, default: 'Other' },
  netBalance: { type: Number, required: true, default: 0, validate: Number.isSafeInteger },
  lastActivityAt: { type: Date, default: null }
}, { timestamps: true });

partySchema.index({ userId: 1, name: 1 });
export default mongoose.model('Party', partySchema);

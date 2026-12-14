import { Router } from 'express';
import { body, param } from 'express-validator';
import Party from '../models/Party.js';
import Transaction from '../models/Transaction.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const search = req.query.search ? new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
  const filter = { userId: req.user.id };
  if (search) filter.$or = [{ name: search }, { phone: search }, { category: search }];
  const parties = await Party.find(filter).sort({ lastActivityAt: -1, name: 1 });
  res.json({ success: true, data: { parties }, message: 'Parties loaded' });
}));

router.post('/', [
  body('name').isString().trim().isLength({ min: 1, max: 100 }),
  body('phone').optional().isString().trim().isLength({ max: 20 }),
  body('category').optional().isString().trim().isLength({ max: 60 })
], validate, asyncHandler(async (req, res) => {
  const party = await Party.create({ userId: req.user.id, ...req.body });
  res.status(201).json({ success: true, data: { party }, message: 'Party created' });
}));

router.get('/:id/ledger', [param('id').isMongoId()], validate, asyncHandler(async (req, res) => {
  const party = await Party.findOne({ _id: req.params.id, userId: req.user.id });
  if (!party) return res.status(404).json({ success: false, data: null, message: 'Party not found' });
  const transactions = await Transaction.find({ userId: req.user.id, partyId: party.id })
    .sort({ date: -1, createdAt: -1 }).populate('accountId', 'name type');
  res.json({ success: true, data: { party, transactions }, message: 'Party ledger loaded' });
}));

router.patch('/:id', [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('phone').optional().isString().trim().isLength({ max: 20 }),
  body('category').optional().isString().trim().isLength({ max: 60 }),
  body().custom((_, { req }) => Object.keys(req.body).some((key) => ['name', 'phone', 'category'].includes(key))).withMessage('Provide name, phone, or category')
], validate, asyncHandler(async (req, res) => {
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => ['name', 'phone', 'category'].includes(key)));
  const party = await Party.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: update }, { new: true, runValidators: true });
  if (!party) return res.status(404).json({ success: false, data: null, message: 'Party not found' });
  res.json({ success: true, data: { party }, message: 'Party updated' });
}));

export default router;

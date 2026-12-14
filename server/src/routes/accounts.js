import { Router } from 'express';
import { body, param } from 'express-validator';
import Account from '../models/Account.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const accounts = await Account.find({ userId: req.user.id }).sort({ createdAt: 1 });
  res.json({ success: true, data: { accounts }, message: 'Accounts loaded' });
}));

router.post('/', [
  body('name').isString().trim().isLength({ min: 1, max: 80 }),
  body('type').isIn(['CASH', 'BANK', 'UPI', 'CARD']),
  body('balance').optional().isInt({ min: 0, max: Number.MAX_SAFE_INTEGER })
], validate, asyncHandler(async (req, res) => {
  const account = await Account.create({
    userId: req.user.id,
    name: req.body.name,
    type: req.body.type,
    balance: req.body.balance ?? 0
  });
  res.status(201).json({ success: true, data: { account }, message: 'Account created' });
}));

router.patch('/:id', [
  param('id').isMongoId(),
  body('name').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('type').optional().isIn(['CASH', 'BANK', 'UPI', 'CARD']),
  body().custom((_, { req }) => Object.keys(req.body).some((key) => ['name', 'type'].includes(key))).withMessage('Provide name or type')
], validate, asyncHandler(async (req, res) => {
  const account = await Account.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: Object.fromEntries(Object.entries(req.body).filter(([key]) => ['name', 'type'].includes(key))) },
    { new: true, runValidators: true }
  );
  if (!account) return res.status(404).json({ success: false, data: null, message: 'Account not found' });
  res.json({ success: true, data: { account }, message: 'Account updated' });
}));

export default router;

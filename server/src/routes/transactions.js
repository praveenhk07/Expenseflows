import { Router } from 'express';
import { body, param, query } from 'express-validator';
import Party from '../models/Party.js';
import Transaction from '../models/Transaction.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { createTransaction, deleteTransaction, updateTransaction } from '../services/transactionService.js';

const router = Router();
router.use(authenticate);
const transactionFields = [
  body('flowType').isIn(['EXPENSE', 'INCOME', 'TRANSFER', 'KHATA_GAVE', 'KHATA_GOT']),
  body('amount').isInt({ min: 1, max: Number.MAX_SAFE_INTEGER }),
  body('accountId').optional({ nullable: true }).isMongoId(),
  body('toAccountId').optional({ nullable: true }).isMongoId(),
  body('partyId').optional({ nullable: true }).isMongoId(),
  body('affectWallet').optional().isBoolean(),
  body('category').optional().isString().trim().isLength({ max: 60 }),
  body('note').optional().isString().trim().isLength({ max: 500 }),
  body('date').optional().isISO8601(),
  body('dueDate').optional({ nullable: true }).isISO8601()
];

router.get('/', [
  query('flowType').optional().isIn(['EXPENSE', 'INCOME', 'TRANSFER', 'KHATA_GAVE', 'KHATA_GOT']),
  query('accountId').optional().isMongoId(),
  query('partyId').optional().isMongoId(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601()
], validate, asyncHandler(async (req, res) => {
  const filter = { userId: req.user.id };
  if (req.query.flowType) filter.flowType = req.query.flowType;
  if (req.query.category) filter.category = req.query.category;
  for (const field of ['accountId', 'partyId']) {
    if (req.query[field]) filter[field] = req.query[field];
  }
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) filter.date.$lte = new Date(req.query.to);
  }
  if (req.query.search) {
    const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingParties = await Party.find({
      userId: req.user.id, name: new RegExp(escaped, 'i')
    }).distinct('_id');
    filter.$or = [{ note: new RegExp(escaped, 'i') }, { category: new RegExp(escaped, 'i') }, { partyId: { $in: matchingParties } }];
  }
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 250);
  const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).limit(limit)
    .populate('accountId', 'name type').populate('toAccountId', 'name type').populate('partyId', 'name phone netBalance');
  res.json({ success: true, data: { transactions }, message: 'Transactions loaded' });
}));

router.post('/', transactionFields, validate, asyncHandler(async (req, res) => {
  const transaction = await createTransaction(req.user.id, req.body);
  res.status(201).json({ success: true, data: { transaction }, message: 'Transaction created' });
}));

router.patch('/:id', [param('id').isMongoId(), ...transactionFields], validate, asyncHandler(async (req, res) => {
  const transaction = await updateTransaction(req.user.id, req.params.id, req.body);
  res.json({ success: true, data: { transaction }, message: 'Transaction updated' });
}));

router.delete('/:id', [param('id').isMongoId()], validate, asyncHandler(async (req, res) => {
  await deleteTransaction(req.user.id, req.params.id);
  res.json({ success: true, data: null, message: 'Transaction deleted' });
}));

export default router;

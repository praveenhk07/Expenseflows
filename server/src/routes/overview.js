import { Router } from 'express';
import Account from '../models/Account.js';
import Budget from '../models/Budget.js';
import Party from '../models/Party.js';
import Transaction from '../models/Transaction.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { currentMonth, monthRange } from '../utils/dates.js';

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const month = currentMonth();
  const { start, end } = monthRange(month);
  const [wallet, flows, parties, budgets, expenseGroups, recentTransactions] = await Promise.all([
    Account.aggregate([{ $match: { userId: req.user._id } }, { $group: { _id: null, total: { $sum: '$balance' } } }]),
    Transaction.aggregate([
      { $match: { userId: req.user._id, date: { $gte: start, $lt: end }, flowType: { $in: ['INCOME', 'EXPENSE'] } } },
      { $group: { _id: '$flowType', total: { $sum: '$amount' } } }
    ]),
    Party.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: null, receive: { $sum: { $cond: [{ $gt: ['$netBalance', 0] }, '$netBalance', 0] } }, pay: { $sum: { $cond: [{ $lt: ['$netBalance', 0] }, { $abs: '$netBalance' }, 0] } } } }
    ]),
    Budget.find({ userId: req.user.id, month }).lean(),
    Transaction.aggregate([
      { $match: { userId: req.user._id, flowType: 'EXPENSE', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } }
    ]),
    Transaction.find({ userId: req.user.id }).sort({ date: -1 }).limit(8)
      .populate('accountId', 'name').populate('toAccountId', 'name').populate('partyId', 'name').lean()
  ]);
  const totals = Object.fromEntries(flows.map(({ _id, total }) => [_id, total]));
  const spent = new Map(expenseGroups.map(({ _id, spent: amount }) => [_id, amount]));
  const budgetProgress = budgets.map((budget) => ({
    ...budget,
    spent: spent.get(budget.category) || 0,
    remaining: budget.limitAmount - (spent.get(budget.category) || 0)
  }));
  res.json({
    success: true,
    data: {
      month,
      totalWalletBalance: wallet[0]?.total || 0,
      monthlyExpense: totals.EXPENSE || 0,
      monthlyIncome: totals.INCOME || 0,
      totalToReceive: parties[0]?.receive || 0,
      totalToPay: Math.abs(parties[0]?.pay || 0),
      budgets: budgetProgress,
      recentTransactions
    },
    message: 'Overview loaded'
  });
}));

export default router;

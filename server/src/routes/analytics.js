import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import Party from '../models/Party.js';
import Budget from '../models/Budget.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { currentMonth, monthRange } from '../utils/dates.js';

const router = Router();
router.use(authenticate);

router.get('/monthly', asyncHandler(async (req, res) => {
  const month = req.query.month || currentMonth();
  const { start, end } = monthRange(month);
  const [categoryExpenses, flowTotals, budgets, topPendingParties] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: req.user._id, flowType: 'EXPENSE', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', amount: { $sum: '$amount' } } },
      { $sort: { amount: -1 } }
    ]),
    Transaction.aggregate([
      { $match: { userId: req.user._id, date: { $gte: start, $lt: end }, flowType: { $in: ['INCOME', 'EXPENSE'] } } },
      { $group: { _id: '$flowType', amount: { $sum: '$amount' } } }
    ]),
    Budget.find({ userId: req.user.id, month }).lean(),
    Party.aggregate([
      { $match: { userId: req.user._id, netBalance: { $ne: 0 } } },
      { $addFields: { pendingAmount: { $abs: '$netBalance' } } },
      { $sort: { pendingAmount: -1 } },
      { $limit: 10 },
      { $project: { name: 1, phone: 1, netBalance: 1, lastActivityAt: 1 } }
    ])
  ]);
  const spent = new Map(categoryExpenses.map(({ _id, amount }) => [_id, amount]));
  const budgetProgress = budgets.map((budget) => ({
    ...budget,
    spent: spent.get(budget.category) || 0,
    remaining: budget.limitAmount - (spent.get(budget.category) || 0)
  }));
  res.json({
    success: true,
    data: {
      month,
      categoryExpenses,
      income: flowTotals.find(({ _id }) => _id === 'INCOME')?.amount || 0,
      expense: flowTotals.find(({ _id }) => _id === 'EXPENSE')?.amount || 0,
      budgets: budgetProgress,
      topPendingParties: topPendingParties.map((party) => ({
        ...party,
        balanceType: party.netBalance > 0 ? 'TO_RECEIVE' : 'TO_PAY',
        amount: Math.abs(party.netBalance)
      }))
    },
    message: 'Monthly analytics loaded'
  });
}));

export default router;

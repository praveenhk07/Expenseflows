import { Router } from 'express';
import { body, query } from 'express-validator';
import Budget from '../models/Budget.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  [query('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/)],
  validate,
  asyncHandler(async (req, res) => {
    const budgets = await Budget.find({
      userId: req.user.id,
      month: req.query.month,
    }).sort({ category: 1 });

    res.json({
      success: true,
      data: { budgets },
      message: 'Budgets loaded',
    });
  })
);

router.put(
  '/',
  [
    body('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/),
    body('budgets').isArray({ min: 1, max: 50 }),
    body('budgets.*.category')
      .isString()
      .trim()
      .isLength({ min: 1, max: 60 }),
    body('budgets.*.limitAmount')
      .isInt({ min: 0, max: Number.MAX_SAFE_INTEGER }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { month, budgets: inputs } = req.body;

    const categories = inputs.map(({ category }) =>
      category.trim().toLowerCase()
    );

    if (new Set(categories).size !== categories.length) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Budget categories must be unique within the request',
      });
    }

    await Budget.bulkWrite(
      inputs.map(({ category, limitAmount }) => ({
        updateOne: {
          filter: {
            userId: req.user.id,
            month,
            category: category.trim(),
          },
          update: {
            $set: { limitAmount },
          },
          upsert: true,
        },
      }))
    );

    const budgets = await Budget.find({
      userId: req.user.id,
      month,
    }).sort({ category: 1 });

    res.json({
      success: true,
      data: { budgets },
      message: 'Budgets saved',
    });
  })
);

export default router;
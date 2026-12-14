import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const passwordRules = body('password')
  .isString()
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters');

function issueToken(user) {
  return jwt.sign(
    { userId: user.id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function userData(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    currency: user.currency
  };
}

router.post(
  '/register',
  [
    body('name').isString().trim().isLength({ min: 1, max: 100 }),
    body('email').isEmail().normalizeEmail(),
    passwordRules
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;

      const existing = await User.exists({ email });

      if (existing) {
        return res.status(409).json({
          success: false,
          data: null,
          message: 'An account with this email already exists'
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await User.create({
        name,
        email,
        passwordHash
      });

      return res.status(201).json({
        success: true,
        data: {
          user: userData(user),
          token: issueToken(user)
        },
        message: 'Account created'
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          data: null,
          message: 'An account with this email already exists'
        });
      }

      return next(error);
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isString().notEmpty()
  ],
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findOne({
        email: req.body.email
      }).select('+passwordHash');

      const matches =
        user &&
        (await bcrypt.compare(
          req.body.password,
          user.passwordHash
        ));

      if (!matches) {
        return res.status(401).json({
          success: false,
          data: null,
          message: 'Invalid email or password'
        });
      }

      return res.json({
        success: true,
        data: {
          user: userData(user),
          token: issueToken(user)
        },
        message: 'Signed in'
      });
    } catch (error) {
      return next(error);
    }
  }
);

router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    data: {
      user: userData(req.user)
    },
    message: 'Current user'
  });
});

export default router;
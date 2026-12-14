import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = Number(process.env.PORT || 5000);

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }
  await connectDatabase(process.env.MONGODB_URI);
  app.listen(port, () => console.log(`Expense Khata API listening on port ${port}`));
} catch (error) {
  console.error('Unable to start Expense Khata API:', error);
  process.exitCode = 1;
}

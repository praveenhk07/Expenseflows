import mongoose from 'mongoose';
import Account from '../models/Account.js';
import Party from '../models/Party.js';
import Transaction from '../models/Transaction.js';

const flowTypes = new Set(['EXPENSE', 'INCOME', 'TRANSFER', 'KHATA_GAVE', 'KHATA_GOT']);
const fields = ['flowType', 'amount', 'accountId', 'toAccountId', 'partyId', 'affectWallet', 'category', 'note', 'dueDate', 'date'];

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function normalize(input) {
  if (!flowTypes.has(input.flowType)) throw badRequest('Unsupported transaction type');
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw badRequest('amount must be a positive integer in minor currency units');

  const transaction = {
    flowType: input.flowType,
    amount: input.amount,
    accountId: input.accountId || null,
    toAccountId: input.toAccountId || null,
    partyId: input.partyId || null,
    affectWallet: input.affectWallet ?? true,
    category: input.category?.trim() || 'Other',
    note: input.note?.trim() || '',
    dueDate: input.dueDate || null,
    date: input.date ? new Date(input.date) : new Date()
  };
  if (typeof transaction.affectWallet !== 'boolean') throw badRequest('affectWallet must be a boolean');
  if (Number.isNaN(transaction.date.valueOf()) || (transaction.dueDate && Number.isNaN(new Date(transaction.dueDate).valueOf()))) {
    throw badRequest('date and dueDate must be valid dates');
  }

  const { flowType } = transaction;
  if (flowType === 'TRANSFER') {
    if (!transaction.accountId || !transaction.toAccountId || transaction.accountId === transaction.toAccountId) {
      throw badRequest('Transfers require two different accounts');
    }
    if (transaction.partyId) throw badRequest('Transfers cannot include a party');
  } else if (flowType === 'KHATA_GAVE' || flowType === 'KHATA_GOT') {
    if (!transaction.partyId) throw badRequest('Khata entries require a party');
    if (transaction.affectWallet && !transaction.accountId) throw badRequest('Wallet-affecting khata entries require an account');
    if (transaction.toAccountId) throw badRequest('Khata entries cannot include a destination account');
  } else {
    if (!transaction.accountId) throw badRequest('Income and expenses require an account');
    if (transaction.toAccountId || transaction.partyId) throw badRequest('Income and expenses cannot include a destination account or party');
  }
  return transaction;
}

async function changeAccount(userId, accountId, delta, session, preventNegative = false) {
  if (!accountId || delta === 0) return;
  const filter = { _id: accountId, userId };
  if (preventNegative && delta < 0) filter.balance = { $gte: -delta };
  const account = await Account.findOneAndUpdate(filter, { $inc: { balance: delta } }, { new: true, session });
  if (!account) {
    const exists = await Account.exists({ _id: accountId, userId }).session(session);
    throw badRequest(exists ? 'Insufficient account balance' : 'Account not found');
  }
}

async function changeParty(userId, partyId, delta, activityDate, session) {
  if (!partyId || delta === 0) return;
  const party = await Party.findOneAndUpdate(
    { _id: partyId, userId },
    { $inc: { netBalance: delta }, $max: { lastActivityAt: activityDate } },
    { new: true, session }
  );
  if (!party) throw badRequest('Party not found');
}

export function effects(transaction, reverse = false) {
  const { flowType: type, amount } = transaction;
  const direction = reverse ? -1 : 1;
  if (type === 'EXPENSE') return { account: -amount * direction, destination: 0, party: 0 };
  if (type === 'INCOME') return { account: amount * direction, destination: 0, party: 0 };
  if (type === 'TRANSFER') return { account: -amount * direction, destination: amount * direction, party: 0 };
  if (type === 'KHATA_GAVE') return { account: transaction.affectWallet ? -amount * direction : 0, destination: 0, party: amount * direction };
  return { account: transaction.affectWallet ? amount * direction : 0, destination: 0, party: -amount * direction };
}

async function apply(userId, transaction, session, reverse = false) {
  const effect = effects(transaction, reverse);
  await changeAccount(userId, transaction.accountId, effect.account, session, !reverse);
  await changeAccount(userId, transaction.toAccountId, effect.destination, session, !reverse);
  await changeParty(userId, transaction.partyId, effect.party, transaction.date, session);
}

async function refreshPartyActivity(userId, partyId, session) {
  if (!partyId) return;
  const latest = await Transaction.findOne({ userId, partyId }).sort({ date: -1 }).select('date').session(session);
  await Party.updateOne({ _id: partyId, userId }, { $set: { lastActivityAt: latest?.date || null } }, { session });
}

async function runAtomic(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function createTransaction(userId, input) {
  const data = normalize(input);
  return runAtomic(async (session) => {
    const [transaction] = await Transaction.create([{ ...data, userId }], { session });
    await apply(userId, transaction, session);
    return transaction;
  });
}

export async function updateTransaction(userId, id, input) {
  const data = normalize(input);
  return runAtomic(async (session) => {
    const transaction = await Transaction.findOne({ _id: id, userId }).session(session);
    if (!transaction) {
      const error = new Error('Transaction not found');
      error.status = 404;
      throw error;
    }
    const previousPartyId = transaction.partyId?.toString();
    await apply(userId, transaction, session, true);
    for (const field of fields) transaction[field] = data[field];
    await transaction.save({ session });
    await apply(userId, transaction, session);
    if (previousPartyId && previousPartyId !== transaction.partyId?.toString()) {
      await refreshPartyActivity(userId, previousPartyId, session);
    }
    return transaction;
  });
}

export async function deleteTransaction(userId, id) {
  return runAtomic(async (session) => {
    const transaction = await Transaction.findOne({ _id: id, userId }).session(session);
    if (!transaction) {
      const error = new Error('Transaction not found');
      error.status = 404;
      throw error;
    }
    const partyId = transaction.partyId?.toString();
    await apply(userId, transaction, session, true);
    await transaction.deleteOne({ session });
    await refreshPartyActivity(userId, partyId, session);
  });
}

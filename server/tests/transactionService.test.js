import test from 'node:test';
import assert from 'node:assert/strict';
import { effects, normalize } from '../src/services/transactionService.js';

const id = '64b000000000000000000001';
const otherId = '64b000000000000000000002';

test('requires a positive safe integer amount in minor currency units', () => {
  assert.throws(() => normalize({ flowType: 'EXPENSE', amount: 10.5, accountId: id }), /positive integer/);
  assert.throws(() => normalize({ flowType: 'EXPENSE', amount: 0, accountId: id }), /positive integer/);
  assert.throws(() => normalize({ flowType: 'EXPENSE', amount: Number.MAX_SAFE_INTEGER + 1, accountId: id }), /positive integer/);
});

test('rejects transfers to the same account and wallet-affecting khata without an account', () => {
  assert.throws(() => normalize({ flowType: 'TRANSFER', amount: 100, accountId: id, toAccountId: id }), /two different accounts/);
  assert.throws(() => normalize({ flowType: 'KHATA_GAVE', amount: 100, partyId: id }), /require an account/);
});

test('transfer applies equal and opposite wallet effects and reverses exactly', () => {
  const transfer = normalize({ flowType: 'TRANSFER', amount: 2500, accountId: id, toAccountId: otherId });
  assert.deepEqual(effects(transfer), { account: -2500, destination: 2500, party: 0 });
  assert.deepEqual(effects(transfer, true), { account: 2500, destination: -2500, party: 0 });
});

test('khata entries update party balance independently from optional wallet effects', () => {
  const gave = normalize({ flowType: 'KHATA_GAVE', amount: 500, partyId: id, accountId: otherId });
  assert.deepEqual(effects(gave), { account: -500, destination: 0, party: 500 });
  assert.deepEqual(effects(gave, true), { account: 500, destination: 0, party: -500 });

  const gotWithoutWallet = normalize({ flowType: 'KHATA_GOT', amount: 500, partyId: id, affectWallet: false });
  assert.deepEqual(effects(gotWithoutWallet), { account: 0, destination: 0, party: -500 });
  assert.deepEqual(effects(gotWithoutWallet, true), { account: 0, destination: 0, party: 500 });
});

test('party balances are positive when the party owes the user', () => {
  const gave = normalize({ flowType: 'KHATA_GAVE', amount: 700, partyId: id, affectWallet: false });
  const got = normalize({ flowType: 'KHATA_GOT', amount: 200, partyId: id, affectWallet: false });
  assert.equal(effects(gave).party + effects(got).party, 500);
});

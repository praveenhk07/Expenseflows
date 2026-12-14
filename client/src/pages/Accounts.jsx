import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Page, Empty, Notice } from '../components/Page.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney, toMinorUnits } from '../utils/currency.js';

export default function Accounts() {
  const { token, user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [add, setAdd] = useState({ name: '', type: 'CASH', balance: '' });
  const [transfer, setTransfer] = useState({ accountId: '', toAccountId: '', amount: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const money = (amount) => formatMoney(amount, user.currency);
  async function load() { const data = await api('/accounts', { token }); setAccounts(data.accounts); }
  useEffect(() => { load().catch((e) => setError(e.message)); }, [token]);

  async function addAccount(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/accounts', { token, method: 'POST', body: { name: add.name, type: add.type, balance: Math.round(Number(add.balance || 0) * 100) } });
      setAdd({ name: '', type: 'CASH', balance: '' });
      setMessage('Wallet added.');
      await load();
    } catch (e) { setError(e.message); }
  }

  async function moveMoney(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/transactions', { token, method: 'POST', body: { ...transfer, flowType: 'TRANSFER', amount: toMinorUnits(transfer.amount), date: new Date().toISOString(), category: 'Transfer', note: 'Account transfer' } });
      setTransfer({ ...transfer, amount: '' });
      setMessage('Transfer completed.');
      await load();
    } catch (e) { setError(e.message); }
  }

  return <Page eyebrow="YOUR POCKETS & ACCOUNTS" title="Accounts">
    <Notice message={error} error /><Notice message={message} />
    <div className="account-grid">{accounts.map((account) => <article className="account-card" key={account._id}><div className="account-symbol">{account.type === 'CASH' ? '◉' : account.type === 'UPI' ? '⌁' : account.type === 'CARD' ? '▤' : '▥'}</div><div><span className="eyebrow">{account.type}</span><h2>{account.name}</h2><strong>{money(account.balance)}</strong></div><span className="account-foot">Available balance</span></article>)}</div>
    {!accounts.length && <section className="panel"><Empty>Add your first wallet to start tracking real-money activity.</Empty></section>}
    <div className="content-grid accounts-forms">
      <form className="panel account-form" onSubmit={addAccount}><div className="eyebrow">NEW WALLET</div><h2>Add an account</h2><label>Account name<input required value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Cash, UPI, Main bank…" /></label><div className="form-grid"><label>Type<select value={add.type} onChange={(e) => setAdd({ ...add, type: e.target.value })}><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="BANK">Bank account</option><option value="CARD">Credit card</option></select></label><label>Opening balance<input type="number" min="0" step="0.01" value={add.balance} onChange={(e) => setAdd({ ...add, balance: e.target.value })} /></label></div><button className="button button-primary">Add wallet</button></form>
      <form className="panel account-form" onSubmit={moveMoney}><div className="eyebrow">MOVE MONEY</div><h2>Transfer between wallets</h2><div className="form-grid"><label>From<select required value={transfer.accountId} onChange={(e) => setTransfer({ ...transfer, accountId: e.target.value })}><option value="">Select wallet</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label><label>To<select required value={transfer.toAccountId} onChange={(e) => setTransfer({ ...transfer, toAccountId: e.target.value })}><option value="">Select wallet</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label></div><label>Amount<input required type="number" min="0.01" step="0.01" value={transfer.amount} onChange={(e) => setTransfer({ ...transfer, amount: e.target.value })} /></label><button className="button button-primary" disabled={accounts.length < 2}>Transfer funds ↗</button><small className="muted">Transfers change balances without counting as income or expense.</small></form>
    </div>
  </Page>;
}

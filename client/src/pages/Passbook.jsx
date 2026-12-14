import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Page, Empty, Notice } from '../components/Page.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney, toMinorUnits } from '../utils/currency.js';

const typeNames = { EXPENSE: 'Expense', INCOME: 'Income', TRANSFER: 'Transfer', KHATA_GAVE: 'You gave', KHATA_GOT: 'You got' };
const emptyForm = () => ({ flowType: 'EXPENSE', amount: '', category: 'Other', accountId: '', toAccountId: '', partyId: '', affectWallet: true, note: '', date: new Date().toISOString().slice(0, 10), dueDate: '' });

export default function Passbook() {
  const { token, user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [parties, setParties] = useState([]);
  const [filters, setFilters] = useState({ flowType: '', category: '', accountId: '', partyId: '', search: '', from: '', to: '' });
  const [form, setForm] = useState(emptyForm());
  const [editing, setEditing] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const money = (amount) => formatMoney(amount, user.currency);

  async function load() {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    const [txData, accountData, partyData] = await Promise.all([
      api(`/transactions?${query}`, { token }), api('/accounts', { token }), api('/parties', { token })
    ]);
    setTransactions(txData.transactions);
    setAccounts(accountData.accounts);
    setParties(partyData.parties);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, [token, filters]);

  function beginEdit(item) {
    setEditing(item._id);
    setForm({
      flowType: item.flowType, amount: (item.amount / 100).toFixed(2), category: item.category || 'Other',
      accountId: item.accountId?._id || '', toAccountId: item.toAccountId?._id || '', partyId: item.partyId?._id || '',
      affectWallet: item.affectWallet, note: item.note || '', date: new Date(item.date).toISOString().slice(0, 10),
      dueDate: item.dueDate ? new Date(item.dueDate).toISOString().slice(0, 10) : ''
    });
    setOpen(true);
  }

  async function save(event) {
    event.preventDefault();
    setError('');
    try {
      const body = {
        ...form, amount: toMinorUnits(form.amount), date: new Date(`${form.date}T12:00:00`).toISOString(),
        accountId: form.flowType === 'KHATA_GAVE' || form.flowType === 'KHATA_GOT' ? (form.affectWallet ? form.accountId : null) : form.accountId,
        dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : null,
        partyId: form.flowType.startsWith('KHATA_') ? form.partyId : null,
        toAccountId: form.flowType === 'TRANSFER' ? form.toAccountId : null
      };
      await api(editing ? `/transactions/${editing}` : '/transactions', { token, method: editing ? 'PATCH' : 'POST', body });
      setMessage(editing ? 'Transaction updated.' : 'Transaction added.');
      setOpen(false);
      await load();
    } catch (e) { setError(e.message); }
  }

  async function remove(id) {
    if (!window.confirm('Delete this transaction and reverse its wallet/party effects?')) return;
    try { await api(`/transactions/${id}`, { token, method: 'DELETE' }); await load(); setMessage('Transaction deleted.'); }
    catch (e) { setError(e.message); }
  }

  const khata = form.flowType.startsWith('KHATA_');
  return <Page eyebrow="EVERY RUPEE, ACCOUNTED FOR" title="Passbook" action={<button className="button button-primary" onClick={() => { setEditing(''); setForm(emptyForm()); setOpen(true); }}>＋ Add transaction</button>}>
    <Notice message={error} error /><Notice message={message} />
    <section className="panel filter-panel"><div className="filter-grid"><input aria-label="Search transactions" placeholder="Search notes or people…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /><select value={filters.flowType} onChange={(e) => setFilters({ ...filters, flowType: e.target.value })}><option value="">All types</option>{Object.entries(typeNames).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select><select value={filters.accountId} onChange={(e) => setFilters({ ...filters, accountId: e.target.value })}><option value="">All wallets</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select><select value={filters.partyId} onChange={(e) => setFilters({ ...filters, partyId: e.target.value })}><option value="">All people</option>{parties.map((party) => <option key={party._id} value={party._id}>{party.name}</option>)}</select><input placeholder="Category" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} /><input type="date" aria-label="From date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /><input type="date" aria-label="To date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></div></section>
    <section className="panel passbook-panel"><div className="table-scroll"><table><thead><tr><th>TRANSACTION</th><th>TYPE</th><th>ACCOUNT / PERSON</th><th>DATE</th><th>AMOUNT</th><th></th></tr></thead><tbody>
      {transactions.map((item) => <tr key={item._id}><td><strong>{item.note || item.category || typeNames[item.flowType]}</strong><small>{item.category}</small></td><td><span className="type-pill">{typeNames[item.flowType]}</span></td><td>{item.partyId?.name || item.accountId?.name || '—'}{item.toAccountId && <small>to {item.toAccountId.name}</small>}</td><td>{new Date(item.date).toLocaleDateString()}</td><td className={item.flowType === 'EXPENSE' || item.flowType === 'KHATA_GAVE' ? 'amount-negative' : 'amount-positive'}>{money(item.amount)}</td><td><button className="text-button" onClick={() => beginEdit(item)}>Edit</button> <button className="text-button danger-text" onClick={() => remove(item._id)}>Delete</button></td></tr>)}
    </tbody></table></div>{!transactions.length && <Empty>No transactions match these filters.</Empty>}</section>
    {open && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}><form className="modal-card" onSubmit={save}><div className="panel-heading"><div><div className="eyebrow">{editing ? 'UPDATE YOUR RECORD' : 'NEW ENTRY'}</div><h2>{editing ? 'Edit transaction' : 'Add transaction'}</h2></div><button type="button" className="icon-button" onClick={() => setOpen(false)}>×</button></div>
      <label>Transaction type<select value={form.flowType} onChange={(e) => setForm({ ...form, flowType: e.target.value })}>{Object.entries(typeNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <div className="form-grid"><label>Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label><label>{khata ? 'Party' : form.flowType === 'TRANSFER' ? 'From wallet' : 'Wallet'}<select required value={khata ? form.partyId : form.accountId} onChange={(e) => setForm({ ...form, [khata ? 'partyId' : 'accountId']: e.target.value })}><option value="">Select</option>{(khata ? parties : accounts).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
        {form.flowType === 'TRANSFER' && <label>To wallet<select required value={form.toAccountId} onChange={(e) => setForm({ ...form, toAccountId: e.target.value })}><option value="">Select wallet</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label>}
        {!khata && form.flowType !== 'TRANSFER' && <label>Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></label>}
        <label>Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        {khata && <><label>Due date<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label><label className="check-label"><input type="checkbox" checked={form.affectWallet} onChange={(e) => setForm({ ...form, affectWallet: e.target.checked })} /> Update wallet balance</label>{form.affectWallet && <label>Wallet<select required value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}><option value="">Select wallet</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label>}</>}
        <label className="span-two">Note<input maxLength="500" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      </div><div className="modal-actions"><button type="button" className="button button-light" onClick={() => setOpen(false)}>Cancel</button><button className="button button-primary">{editing ? 'Save changes' : 'Add transaction'}</button></div>
    </form></div>}
  </Page>;
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Page, Empty, Notice } from '../components/Page.jsx';
import { formatMoney } from '../utils/currency.js';

const flowLabels = { EXPENSE: 'Expense', INCOME: 'Income', TRANSFER: 'Transfer', KHATA_GAVE: 'You gave', KHATA_GOT: 'You got' };

export default function Overview() {
  const { token, user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/overview', { token }).then(setOverview).catch((e) => setError(e.message)); }, [token]);
  const money = (value) => formatMoney(value, user.currency);

  return <Page eyebrow="YOUR FINANCES AT A GLANCE" title={`Good ${new Date().getHours() < 12 ? 'morning' : 'day'}, ${user.name.split(' ')[0]}`}>
    <Notice message={error} error />
    {overview && <>
      <div className="stat-grid">
        <article className="stat-card stat-primary"><div className="stat-label">Total wallet balance</div><div className="stat-value">{money(overview.totalWalletBalance)}</div><span className="stat-foot">Across all your accounts</span></article>
        <article className="stat-card"><div className="stat-label">Spent this month</div><div className="stat-value">{money(overview.monthlyExpense)}</div><span className="stat-foot">Your monthly outflow</span></article>
        <article className="stat-card"><div className="stat-label">Income this month</div><div className="stat-value">{money(overview.monthlyIncome)}</div><span className="stat-foot">Income received</span></article>
        <article className="stat-card"><div className="stat-label">To receive <span className="dot dot-green" /></div><div className="stat-value">{money(overview.totalToReceive)}</div><span className="stat-foot">Others owe you</span></article>
        <article className="stat-card"><div className="stat-label">To pay <span className="dot dot-amber" /></div><div className="stat-value">{money(overview.totalToPay)}</div><span className="stat-foot">You owe others</span></article>
      </div>
      <div className="content-grid">
        <section className="panel"><div className="panel-heading"><div><div className="eyebrow">KEEP AN EYE ON IT</div><h2>Monthly budgets</h2></div><Link className="text-link" to="/analytics">Manage budgets ↗</Link></div>
          {overview.budgets.length ? <div className="budget-list">{overview.budgets.map((budget) => {
            const progress = budget.limitAmount ? Math.min((budget.spent / budget.limitAmount) * 100, 100) : 0;
            return <div className="budget-row" key={budget._id}><div className="budget-meta"><strong>{budget.category}</strong><span>{money(budget.spent)} <small>of {money(budget.limitAmount)}</small></span></div><div className="progress-track"><span className={progress >= 100 ? 'over-budget' : ''} style={{ width: `${progress}%` }} /></div></div>;
          })}</div> : <Empty>No budgets set for this month. <Link to="/analytics">Set one up</Link></Empty>}
        </section>
        <section className="panel"><div className="panel-heading"><div><div className="eyebrow">LATEST ACTIVITY</div><h2>Recent transactions</h2></div><Link className="text-link" to="/passbook">View passbook ↗</Link></div>
          {overview.recentTransactions.length ? <div className="transaction-list">{overview.recentTransactions.map((transaction) => <div className="transaction-row" key={transaction._id}><span className={`transaction-icon ${transaction.flowType.toLowerCase()}`}>{transaction.flowType === 'EXPENSE' ? '−' : transaction.flowType === 'INCOME' ? '+' : '↔'}</span><div className="transaction-desc"><strong>{transaction.partyId?.name || transaction.category || flowLabels[transaction.flowType]}</strong><small>{flowLabels[transaction.flowType]} · {new Date(transaction.date).toLocaleDateString()}</small></div><strong className={transaction.flowType === 'EXPENSE' ? 'amount-negative' : 'amount-positive'}>{transaction.flowType === 'EXPENSE' ? '−' : '+'}{money(transaction.amount)}</strong></div>)}</div> : <Empty>No activity yet. <Link to="/passbook">Add your first entry</Link></Empty>}
        </section>
      </div>
    </>}
  </Page>;
}

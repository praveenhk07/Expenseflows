import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/client.js';
import { Page, Empty, Notice } from '../components/Page.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { currentMonth, formatMoney } from '../utils/currency.js';

const colors = ['#43866c', '#d2a35a', '#7da8a0', '#ce8069', '#8391ae', '#b9a477', '#90aa78'];

export default function Analytics() {
  const { token, user } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const money = (value) => formatMoney(value, user.currency);

  async function load() {
    setData(await api(`/analytics/monthly?month=${month}`, { token }));
  }
  useEffect(() => { load().catch((e) => setError(e.message)); }, [month, token]);

  async function saveBudget(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/budgets', { token, method: 'PUT', body: { month, budgets: [{ category, limitAmount: Math.round(Number(limit) * 100) }] } });
      setCategory('');
      setLimit('');
      setMessage('Budget saved.');
      await load();
    } catch (e) { setError(e.message); }
  }

  const chartData = data?.categoryExpenses.map((item) => ({ name: item._id, amount: item.amount })) || [];
  return <Page eyebrow="SPENDING WITH CONTEXT" title="Analytics & budgets" action={<input className="month-picker" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}>
    <Notice message={error} error /><Notice message={message} />
    {data && <>
      <div className="cashflow-cards"><div className="cashflow-card"><span>Income</span><strong className="amount-positive">{money(data.income)}</strong></div><div className="cashflow-card"><span>Expenses</span><strong className="amount-negative">{money(data.expense)}</strong></div><div className="cashflow-card"><span>Net cashflow</span><strong className={data.income >= data.expense ? 'amount-positive' : 'amount-negative'}>{money(data.income - data.expense)}</strong></div></div>
      <div className="content-grid analytics-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">WHERE IT GOES</div><h2>Expense by category</h2></div></div>
          {chartData.length ? <div className="chart-area"><ResponsiveContainer width="100%" height={280}><PieChart><Pie data={chartData} dataKey="amount" nameKey="name" innerRadius={66} outerRadius={100} paddingAngle={4}>{chartData.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer><div className="chart-legend">{chartData.map((item, index) => <div key={item.name}><span style={{ background: colors[index % colors.length] }} />{item.name}<strong>{money(item.amount)}</strong></div>)}</div></div> : <Empty>No expense records for this month.</Empty>}
        </section>
        <section className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">CASHFLOW</div><h2>Income vs. expense</h2></div></div>
          <div className="chart-area"><ResponsiveContainer width="100%" height={280}><BarChart data={[{ name: 'Income', amount: data.income }, { name: 'Expense', amount: data.expense }]} margin={{ left: 10, right: 12, top: 10 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis tickFormatter={(value) => `${Math.round(value / 100)}`} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => money(value)} /><Bar dataKey="amount" radius={[8, 8, 0, 0]}>{[0, 1].map((index) => <Cell key={index} fill={index === 0 ? '#43866c' : '#d2a35a'} />)}</Bar></BarChart></ResponsiveContainer></div>
        </section>
      </div>
      <div className="content-grid">
        <section className="panel"><div className="panel-heading"><div><div className="eyebrow">MONTHLY PLAN</div><h2>Budget progress</h2></div></div>
          {data.budgets.length ? <div className="budget-list">{data.budgets.map((budget) => { const progress = budget.limitAmount ? Math.min((budget.spent / budget.limitAmount) * 100, 100) : 0; return <div className="budget-row" key={budget._id}><div className="budget-meta"><strong>{budget.category}</strong><span>{money(budget.spent)} <small>of {money(budget.limitAmount)}</small></span></div><div className="progress-track"><span className={progress >= 100 ? 'over-budget' : ''} style={{ width: `${progress}%` }} /></div></div>; })}</div> : <Empty>No budgets for this month yet.</Empty>}
        </section>
        <section className="panel"><div className="panel-heading"><div><div className="eyebrow">SET A LIMIT</div><h2>Add category budget</h2></div></div>
          <form className="budget-form" onSubmit={saveBudget}><label>Category<input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Groceries" /></label><label>Monthly limit<input required type="number" min="0" step="0.01" value={limit} onChange={(e) => setLimit(e.target.value)} /></label><button className="button button-primary">Save budget</button></form>
        </section>
      </div>
      <section className="panel pending-panel"><div className="panel-heading"><div><div className="eyebrow">KHATABOOK SNAPSHOT</div><h2>People with pending balances</h2></div></div>
        {data.topPendingParties.length ? <div className="pending-grid">{data.topPendingParties.map((party) => <div className="pending-person" key={party._id}><span className="avatar">{party.name.slice(0, 1)}</span><strong>{party.name}</strong><span className={party.netBalance > 0 ? 'amount-positive' : 'amount-negative'}>{party.balanceType === 'TO_RECEIVE' ? 'To receive' : 'To pay'} {money(party.amount)}</span></div>)}</div> : <Empty>Everyone is settled up.</Empty>}
      </section>
    </>}
  </Page>;
}

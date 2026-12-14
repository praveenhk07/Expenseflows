import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { Page, Empty, Notice } from '../components/Page.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney, toMinorUnits } from '../utils/currency.js';

const blankParty = { name: '', phone: '', category: 'Personal' };

export default function Khata() {
  const { token, user } = useAuth();
  const [parties, setParties] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [ledger, setLedger] = useState([]);
  const [search, setSearch] = useState('');
  const [partyForm, setPartyForm] = useState(blankParty);
  const [entry, setEntry] = useState({ flowType: 'KHATA_GAVE', amount: '', accountId: '', affectWallet: true, note: '', dueDate: '' });
  const [showPartyForm, setShowPartyForm] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const money = (amount) => formatMoney(amount, user.currency);

  async function loadParties() {
    const [{ parties: rows }, { accounts: wallets }] = await Promise.all([
      api(`/parties${search ? `?search=${encodeURIComponent(search)}` : ''}`, { token }),
      api('/accounts', { token })
    ]);
    setParties(rows);
    setAccounts(wallets);
    if (!selectedId && rows.length) setSelectedId(rows[0]._id);
  }
  useEffect(() => { loadParties().catch((e) => setError(e.message)); }, [token, search]);
  useEffect(() => {
    if (!selectedId) { setLedger([]); return; }
    api(`/parties/${selectedId}/ledger`, { token })
      .then(({ transactions }) => setLedger(transactions))
      .catch((e) => setError(e.message));
  }, [selectedId, token]);
  const selected = useMemo(() => parties.find((party) => party._id === selectedId), [parties, selectedId]);
  const phone = selected?.phone?.replace(/\D/g, '');
  const reminder = selected && `https://wa.me/${phone || ''}?text=${encodeURIComponent(`Hi ${selected.name}, a quick reminder about our pending balance of ${money(Math.abs(selected.netBalance))}. Thank you!`)}`;

  async function addParty(event) {
    event.preventDefault();
    setError('');
    try {
      const { party } = await api('/parties', { token, method: 'POST', body: partyForm });
      setPartyForm(blankParty);
      setShowPartyForm(false);
      await loadParties();
      setSelectedId(party._id);
    } catch (e) { setError(e.message); }
  }

  async function addEntry(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/transactions', {
        token, method: 'POST',
        body: {
          flowType: entry.flowType, partyId: selectedId, amount: toMinorUnits(entry.amount),
          accountId: entry.affectWallet ? entry.accountId : null,
          affectWallet: entry.affectWallet, note: entry.note, dueDate: entry.dueDate || null,
          category: selected?.category || 'Other', date: new Date().toISOString()
        }
      });
      setMessage('Entry added to the party ledger.');
      setEntry({ ...entry, amount: '', note: '', dueDate: '' });
      await Promise.all([loadParties(), api(`/parties/${selectedId}/ledger`, { token }).then(({ transactions }) => setLedger(transactions))]);
    } catch (e) { setError(e.message); }
  }

  return <Page eyebrow="PEOPLE & PROMISES" title="Khatabook" action={<button className="button button-primary" onClick={() => setShowPartyForm(!showPartyForm)}>＋ Add person</button>}>
    <Notice message={error} error /><Notice message={message} />
    {showPartyForm && <form className="panel inline-form" onSubmit={addParty}><div className="form-grid"><label>Name<input required value={partyForm.name} onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })} /></label><label>Phone<input value={partyForm.phone} onChange={(e) => setPartyForm({ ...partyForm, phone: e.target.value })} /></label><label>Category<input value={partyForm.category} onChange={(e) => setPartyForm({ ...partyForm, category: e.target.value })} /></label></div><button className="button button-primary">Save person</button></form>}
    <div className="khata-layout">
      <section className="panel party-panel"><input className="search-input" placeholder="Search people…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {parties.length ? <div className="party-list">{parties.map((party) => <button key={party._id} className={`party-item ${selectedId === party._id ? 'selected' : ''}`} onClick={() => setSelectedId(party._id)}><span className="avatar">{party.name.slice(0, 1).toUpperCase()}</span><span className="party-copy"><strong>{party.name}</strong><small>{party.category}</small></span><strong className={party.netBalance >= 0 ? 'amount-positive' : 'amount-negative'}>{money(Math.abs(party.netBalance))}<small>{party.netBalance > 0 ? 'To receive' : party.netBalance < 0 ? 'To pay' : 'Settled'}</small></strong></button>)}</div> : <Empty>No people found. Add someone to get started.</Empty>}
      </section>
      <section className="panel ledger-panel">
        {selected ? <>
          <div className="ledger-title"><div><div className="eyebrow">{selected.category} · LEDGER</div><h2>{selected.name}</h2><span className="muted">{selected.phone || 'No phone number'}</span></div>
            <div className="ledger-balance"><span>{selected.netBalance > 0 ? 'TO RECEIVE' : selected.netBalance < 0 ? 'TO PAY' : 'SETTLED'}</span><strong className={selected.netBalance >= 0 ? 'amount-positive' : 'amount-negative'}>{money(Math.abs(selected.netBalance))}</strong>{selected.netBalance !== 0 && <a className="button button-light button-small" href={reminder} target="_blank" rel="noreferrer">WhatsApp reminder ↗</a>}</div>
          </div>
          <form className="khata-entry" onSubmit={addEntry}>
            <div className="entry-toggle"><button type="button" className={entry.flowType === 'KHATA_GAVE' ? 'active' : ''} onClick={() => setEntry({ ...entry, flowType: 'KHATA_GAVE' })}>＋ You gave</button><button type="button" className={entry.flowType === 'KHATA_GOT' ? 'active' : ''} onClick={() => setEntry({ ...entry, flowType: 'KHATA_GOT' })}>− You got</button></div>
            <div className="form-grid"><label>Amount<input required type="number" step="0.01" min="0.01" value={entry.amount} onChange={(e) => setEntry({ ...entry, amount: e.target.value })} /></label><label>Wallet<select value={entry.accountId} disabled={!entry.affectWallet} required={entry.affectWallet} onChange={(e) => setEntry({ ...entry, accountId: e.target.value })}><option value="">Select wallet</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label><label>Due date<input type="date" value={entry.dueDate} onChange={(e) => setEntry({ ...entry, dueDate: e.target.value })} /></label><label>Note<input value={entry.note} onChange={(e) => setEntry({ ...entry, note: e.target.value })} /></label></div>
            <div className="entry-actions"><label className="check-label"><input type="checkbox" checked={entry.affectWallet} onChange={(e) => setEntry({ ...entry, affectWallet: e.target.checked })} /> Also update wallet balance</label><button className="button button-primary">Add ledger entry</button></div>
          </form>
          <div className="timeline">{ledger.length ? ledger.map((item) => <div className="timeline-item" key={item._id}><span className={`timeline-dot ${item.flowType === 'KHATA_GAVE' ? 'green' : 'amber'}`} /><div className="timeline-content"><strong>{item.flowType === 'KHATA_GAVE' ? 'You gave' : 'You got'} {money(item.amount)}</strong><small>{new Date(item.date).toLocaleDateString()} {item.note && `· ${item.note}`}{item.dueDate && ` · Due ${new Date(item.dueDate).toLocaleDateString()}`}</small></div><span className={item.flowType === 'KHATA_GAVE' ? 'amount-positive' : 'amount-negative'}>{item.flowType === 'KHATA_GAVE' ? 'To receive' : 'To pay'}</span></div>) : <Empty>There are no ledger entries for this person yet.</Empty>}</div>
        </> : <Empty>Add a person or select one to see their ledger.</Empty>}
      </section>
    </div>
  </Page>;
}

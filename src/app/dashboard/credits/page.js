'use client';

import { useState, useEffect, useCallback } from 'react';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Group records by personName (case-insensitive)
function groupByPerson(records) {
  const map = {};
  records.forEach((r) => {
    const key = (r.personName || 'Unknown').trim().toLowerCase();
    if (!map[key]) {
      map[key] = {
        personName: (r.personName || 'Unknown').trim(),
        records: [],
        totalCredit: 0,
        totalDebit: 0,
      };
    }
    map[key].records.push(r);
    if (r.type === 'credit') map[key].totalCredit += r.amount || 0;
    if (r.type === 'debit') map[key].totalDebit += r.amount || 0;
  });
  return Object.values(map).sort((a, b) =>
    a.personName.localeCompare(b.personName)
  );
}

export default function CreditsPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  // view: 'home' | 'all-payments' | 'all-credits' | 'all-debits' | 'person'
  const [view, setView] = useState('home');
  const [selectedPerson, setSelectedPerson] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [form, setForm] = useState({
    type: 'credit',
    personName: '',
    purpose: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'Pending',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState('');
  const [txnFilter, setTxnFilter] = useState('all');

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/credits');
      const data = await res.json();
      if (Array.isArray(data)) setRecords(data);
    } catch (err) {
      console.error('Fetch error:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const credits = records.filter((r) => r.type === 'credit');
  const debits = records.filter((r) => r.type === 'debit');
  const totalCredits = credits.reduce((a, r) => a + (r.amount || 0), 0);
  const totalDebits = debits.reduce((a, r) => a + (r.amount || 0), 0);

  const allPersons = groupByPerson(records);
  const creditPersons = groupByPerson(credits);
  const debitPersons = groupByPerson(debits);

  // Which list to show per view
  const listForView =
    view === 'all-credits'
      ? creditPersons
      : view === 'all-debits'
      ? debitPersons
      : allPersons;

  // Person records (filtered by view context)
  const personRecords = selectedPerson
    ? records.filter(
        (r) =>
          (r.personName || '').trim().toLowerCase() ===
          selectedPerson.personName.toLowerCase()
      )
    : [];
  const personCredits = personRecords.filter((r) => r.type === 'credit');
  const personDebits = personRecords.filter((r) => r.type === 'debit');
  const personTotalCredit = personCredits.reduce((a, r) => a + (r.amount || 0), 0);
  const personTotalDebit = personDebits.reduce((a, r) => a + (r.amount || 0), 0);
  const personNet = personTotalCredit - personTotalDebit;

  // Forms
  const openAddForm = (type, prefillName = '') => {
    setEditRecord(null);
    setForm({
      type,
      personName: prefillName,
      purpose: '',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      notes: '',
    });
    setShowForm(true);
  };

  const openEditForm = (record) => {
    setEditRecord(record);
    setForm({
      type: record.type,
      personName: record.personName || '',
      purpose: record.purpose || '',
      amount: record.amount || '',
      date: record.date ? new Date(record.date).toISOString().slice(0, 10) : '',
      status: record.status || 'Pending',
      notes: record.notes || '',
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditRecord(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) || 0 };
      const url = editRecord ? `/api/credits/${editRecord._id}` : '/api/credits';
      const method = editRecord ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        closeForm();
        await fetchRecords();
        if (selectedPerson) {
          setSelectedPerson((prev) => ({
            ...prev,
            personName: form.personName || prev.personName,
          }));
        }
      } else {
        const data = await res.json();
        alert(data.error || 'Save failed');
      }
    } catch {
      alert('Failed to save');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this record?')) return;
    try {
      const res = await fetch(`/api/credits/${id}`, { method: 'DELETE' });
      if (res.ok) fetchRecords();
    } catch {
      alert('Failed to delete');
    }
  };

  const inputStyle = (name) => ({
    width: '100%',
    padding: '11px 14px',
    border: `1.5px solid ${focused === name ? '#e07b00' : '#e8dcc8'}`,
    borderRadius: '9px',
    fontSize: '14px',
    color: '#3a2a00',
    backgroundColor: '#fffdf7',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'Georgia, serif',
    transition: 'all 0.2s',
    boxShadow: focused === name ? '0 0 0 3px rgba(224,123,0,0.12)' : 'none',
  });

  const labelStyle = {
    display: 'block',
    fontSize: '11px',
    fontWeight: '700',
    color: '#a07030',
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    marginBottom: '7px',
    fontFamily: 'Georgia, serif',
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }

        .page-wrap {
          padding: 28px 24px;
          font-family: Georgia, serif;
          background: #fdf8f0;
          min-height: 100vh;
          width: 100%;
        }

        .page-header { margin-bottom: 24px; }
        .page-title {
          font-size: 26px;
          font-weight: 700;
          color: #3a2000;
          letter-spacing: 1px;
        }
        .page-subtitle {
          font-size: 13px;
          color: #b08040;
          margin-top: 4px;
          letter-spacing: 0.5px;
        }

        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          background: #fff8ee;
          border: 1.5px solid #f0d9a0;
          color: #a07030;
          font-size: 13px;
          font-weight: 600;
          font-family: Georgia, serif;
          border-radius: 8px;
          cursor: pointer;
          margin-bottom: 20px;
          transition: all 0.2s;
        }
        .back-btn:hover {
          background: #fff3d6;
          color: #3a2000;
        }

        /* ── 3 Summary Cards (Home) ── */
        .summary-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 28px;
        }
        .sum-card {
          border-radius: 16px;
          padding: 22px 20px;
          cursor: pointer;
          border: 2px solid;
          transition: all 0.25s;
          position: relative;
          overflow: hidden;
        }
        .sum-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 28px rgba(0,0,0,0.1);
        }
        .sum-card.all {
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border-color: #e07b00;
        }
        .sum-card.credit {
          background: linear-gradient(135deg, #e8f8f0, #d4f0e0);
          border-color: #27ae60;
        }
        .sum-card.debit {
          background: linear-gradient(135deg, #fff0f0, #ffe0e0);
          border-color: #c0392b;
        }
        .sum-icon { font-size: 28px; margin-bottom: 8px; }
        .sum-label {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #555;
          margin-bottom: 4px;
        }
        .sum-title {
          font-size: 15px;
          font-weight: 700;
          color: #1a1a1a;
          margin-bottom: 8px;
        }
        .sum-amount {
          font-size: 22px;
          font-weight: 800;
          font-family: Arial, sans-serif;
          margin-bottom: 4px;
        }
        .sum-card.all .sum-amount { color: #a05a00; }
        .sum-card.credit .sum-amount { color: #1a7040; }
        .sum-card.debit .sum-amount { color: #b02020; }
        .sum-count {
          font-size: 11px;
          color: #777;
          font-weight: 600;
        }

        /* ── Section Header ── */
        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
          flex-wrap: wrap;
          gap: 10px;
        }
        .section-label {
          font-size: 15px;
          font-weight: 700;
          color: #a05a00;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .btn-add {
          padding: 10px 20px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.8px;
          font-family: Georgia, serif;
          box-shadow: 0 4px 14px rgba(224,123,0,0.35);
          transition: all 0.2s;
        }
        .btn-add:hover {
          background: linear-gradient(135deg, #c86d00, #e09010);
          transform: translateY(-1px);
        }

        /* ── Person List ── */
        .person-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .person-card {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 14px;
          padding: 16px 18px;
          display: flex;
          align-items: center;
          gap: 14px;
          cursor: pointer;
          transition: all 0.22s;
          box-shadow: 0 2px 10px rgba(180,100,0,0.05);
        }
        .person-card:hover {
          border-color: #e07b00;
          box-shadow: 0 6px 20px rgba(224,123,0,0.15);
          transform: translateY(-2px);
        }
        .person-avatar {
          width: 48px; height: 48px;
          border-radius: 50%;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          font-weight: 700;
          color: #fff;
          flex-shrink: 0;
          box-shadow: 0 3px 10px rgba(224,123,0,0.3);
        }
        .person-info { flex: 1; min-width: 0; }
        .person-name {
          font-size: 15px;
          font-weight: 700;
          color: #3a2000;
          margin-bottom: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .person-tags {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .tag {
          font-size: 11px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 20px;
          letter-spacing: 0.3px;
        }
        .tag-credit { background: #e8f8f0; color: #1a7040; }
        .tag-debit  { background: #fff0f0; color: #b02020; }

        .person-right {
          text-align: right;
          flex-shrink: 0;
        }
        .person-net-label {
          font-size: 10px;
          font-weight: 700;
          color: #aaa;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-bottom: 2px;
        }
        .person-net {
          font-size: 16px;
          font-weight: 800;
          font-family: Arial, sans-serif;
        }
        .person-txn-count {
          font-size: 11px;
          color: #c8a060;
          margin-top: 3px;
        }
        .person-chevron {
          font-size: 20px;
          color: #e07b00;
          margin-left: 8px;
          flex-shrink: 0;
        }

        /* ── Person Detail View ── */
        .person-detail-header {
          background: linear-gradient(135deg, #fff8e8, #ffeac0);
          border: 2px solid #f0c060;
          border-radius: 16px;
          padding: 20px 22px;
          margin-bottom: 22px;
        }
        .person-detail-name {
          font-size: 22px;
          font-weight: 700;
          color: #3a2000;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .person-detail-avatar {
          width: 44px; height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          display: flex; align-items: center; justify-content: center;
          font-size: 18px; font-weight: 700; color: #fff;
          box-shadow: 0 3px 10px rgba(224,123,0,0.3);
        }
        .person-detail-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .detail-stat {
          background: #fff;
          border-radius: 10px;
          padding: 12px 14px;
          text-align: center;
          border: 1.5px solid #f0d9a0;
        }
        .detail-stat-label {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: #b08040;
          margin-bottom: 4px;
        }
        .detail-stat-val {
          font-size: 16px;
          font-weight: 800;
          font-family: Arial, sans-serif;
        }

        /* ── Tab Filter ── */
        .tab-row {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
          flex-wrap: wrap;
        }
        .tab-btn {
          padding: 8px 18px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 700;
          font-family: Georgia, serif;
          cursor: pointer;
          border: 1.5px solid #f0d9a0;
          background: #fff;
          color: #a07030;
          transition: all 0.2s;
        }
        .tab-btn.active-all {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border-color: transparent;
          box-shadow: 0 3px 10px rgba(224,123,0,0.3);
        }
        .tab-btn.active-credit {
          background: linear-gradient(135deg, #27ae60, #2ecc71);
          color: #fff;
          border-color: transparent;
        }
        .tab-btn.active-debit {
          background: linear-gradient(135deg, #c0392b, #e74c3c);
          color: #fff;
          border-color: transparent;
        }

        /* ── Transaction List ── */
        .txn-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .txn-card {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 12px;
          padding: 14px 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 2px 8px rgba(180,100,0,0.05);
          transition: all 0.2s;
        }
        .txn-card:hover { box-shadow: 0 5px 16px rgba(180,100,0,0.12); }
        .txn-type-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .txn-info { flex: 1; min-width: 0; }
        .txn-purpose {
          font-size: 14px;
          font-weight: 600;
          color: #3a2000;
          margin-bottom: 3px;
        }
        .txn-meta {
          font-size: 11px;
          color: #b08040;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .txn-right { text-align: right; flex-shrink: 0; }
        .txn-amount {
          font-size: 16px;
          font-weight: 700;
          font-family: Arial, sans-serif;
          margin-bottom: 3px;
        }
        .txn-status {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 10px;
          display: inline-block;
          letter-spacing: 0.3px;
        }
        .status-Pending { background: #fff4e5; color: #a05a00; }
        .status-Settled { background: #e8f8f0; color: #1a7040; }

        .txn-actions {
          display: flex;
          gap: 6px;
          margin-left: 8px;
          flex-shrink: 0;
        }
        .btn-edit, .btn-delete {
          padding: 5px 11px;
          font-size: 11px;
          font-weight: 700;
          border-radius: 6px;
          cursor: pointer;
          font-family: Georgia, serif;
          border: 1.5px solid;
          transition: all 0.18s;
        }
        .btn-edit {
          background: #fff8ee;
          border-color: #f0d9a0;
          color: #a07030;
        }
        .btn-edit:hover { background: #e07b00; color: #fff; border-color: transparent; }
        .btn-delete {
          background: #fff5f5;
          border-color: #f5b5b5;
          color: #c0392b;
        }
        .btn-delete:hover { background: #c0392b; color: #fff; border-color: transparent; }

        .empty-state {
          text-align: center;
          padding: 48px 20px;
          background: #fff;
          border: 1.5px dashed #f0d9a0;
          border-radius: 14px;
          color: #c8a060;
          font-size: 14px;
        }

        /* ── Modal ── */
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(28px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .form-overlay {
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.32);
          display: flex; align-items: center; justify-content: center;
          z-index: 2000; padding: 16px;
          animation: fadeIn 0.22s ease;
          backdrop-filter: blur(2px);
        }
        .form-modal {
          background: linear-gradient(135deg, #fffdf5, #fef6e4);
          border-radius: 18px;
          width: 100%; max-width: 500px;
          max-height: 92vh; overflow-y: auto;
          box-shadow: 0 24px 64px rgba(180,100,0,0.18);
          animation: slideUp 0.3s ease-out;
          border: 1.5px solid #f0d9a0;
        }
        .form-top-bar {
          height: 5px;
          border-radius: 18px 18px 0 0;
          background: linear-gradient(90deg, #e07b00, #f5a623, #e07b00);
        }
        .form-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 24px 16px;
          border-bottom: 1.5px solid #f0d9a0;
          gap: 12px;
        }
        .form-title { font-size: 18px; font-weight: 700; color: #3a2000; }
        .form-subtitle { font-size: 12px; color: #b08040; margin-top: 4px; }
        .close-btn {
          width: 34px; height: 34px;
          border-radius: 50%; border: 1.5px solid #e8dcc8;
          background: #fff8ee; color: #b08040;
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .close-btn:hover { background: #e07b00; color: #fff; }
        .form-body { padding: 22px 24px; }
        .form-grid-2 {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 14px; margin-bottom: 14px;
        }
        .field { margin-bottom: 14px; }
        .type-toggle {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 10px; margin-bottom: 14px;
        }
        .type-btn {
          padding: 11px;
          border-radius: 10px;
          border: 1.5px solid #e8dcc8;
          font-family: Georgia, serif;
          font-size: 13px; font-weight: 700;
          cursor: pointer;
          background: #fff8ee;
          color: #a07030;
        }
        .type-btn.active-credit {
          background: linear-gradient(135deg, #27ae60, #2ecc71);
          color: #fff; border-color: transparent;
        }
        .type-btn.active-debit {
          background: linear-gradient(135deg, #c0392b, #e74c3c);
          color: #fff; border-color: transparent;
        }
        .form-actions {
          display: flex; gap: 10px;
          padding: 16px 24px 22px;
          border-top: 1.5px solid #f0d9a0;
        }
        .btn-cancel {
          flex: 1; padding: 12px;
          background: #fff8ee; color: #a07030;
          border: 1.5px solid #e8dcc8; border-radius: 10px;
          font-size: 13px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 600;
        }
        .btn-cancel:hover { background: #f0e0c0; }
        .btn-submit {
          flex: 2; padding: 12px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff; border: none; border-radius: 10px;
          font-size: 14px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 700;
          letter-spacing: 0.8px;
          box-shadow: 0 4px 14px rgba(224,123,0,0.35);
        }
        .btn-submit:disabled { background: #d0c0a0; cursor: not-allowed; }

        @media (max-width: 768px) {
          .summary-row { grid-template-columns: 1fr; gap: 12px; }
          .person-detail-stats { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 600px) {
          .page-wrap { padding: 16px 12px; }
          .form-grid-2 { grid-template-columns: 1fr; }
          .txn-card { flex-wrap: wrap; }
          .txn-actions { width: 100%; justify-content: flex-end; }
          .person-detail-stats { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-wrap">

        {/* ── Page Header ── */}
        <div className="page-header">
          <h1 className="page-title">
            {view === 'home'
              ? '📒 Credits & Debits'
              : view === 'all-payments'
              ? '📋 All Payments'
              : view === 'all-credits'
              ? '💚 All Credits'
              : view === 'all-debits'
              ? '❤️ All Debits'
              : `👤 ${selectedPerson?.personName}`}
          </h1>
          <p className="page-subtitle">
            {view === 'home'
              ? 'Track who owes you and what you owe'
              : view === 'all-payments'
              ? 'All people with transactions'
              : view === 'all-credits'
              ? 'People who owe you money'
              : view === 'all-debits'
              ? 'People you owe money to'
              : 'All transactions for this person'}
          </p>
        </div>

        {/* ── Back Button ── */}
        {view !== 'home' && (
          <button
            className="back-btn"
            onClick={() => {
              if (view === 'person') {
                // Go back to the previous list, or home if none
                setView('home');
                setSelectedPerson(null);
              } else {
                setView('home');
              }
            }}
          >
            ← Back to Overview
          </button>
        )}

        {/* ════════ HOME VIEW — 3 CARDS ════════ */}
        {view === 'home' && (
          <>
            <div className="summary-row">
              {/* Card 1: All Payments */}
              <div className="sum-card all" onClick={() => setView('all-payments')}>
                <div className="sum-icon">📋</div>
                <div className="sum-label">View All</div>
                <div className="sum-title">All Payments</div>
                <div className="sum-amount">{formatCurrency(totalCredits + totalDebits)}</div>
                <div className="sum-count">
                  {allPersons.length} {allPersons.length === 1 ? 'person' : 'people'} total
                </div>
              </div>

              {/* Card 2: Credits */}
              <div className="sum-card credit" onClick={() => setView('all-credits')}>
                <div className="sum-icon">💚</div>
                <div className="sum-label">Money to Receive</div>
                <div className="sum-title">Credits</div>
                <div className="sum-amount">{formatCurrency(totalCredits)}</div>
                <div className="sum-count">
                  {creditPersons.length} {creditPersons.length === 1 ? 'person owes' : 'people owe'} you
                </div>
              </div>

              {/* Card 3: Debits */}
              <div className="sum-card debit" onClick={() => setView('all-debits')}>
                <div className="sum-icon">❤️</div>
                <div className="sum-label">Money to Pay</div>
                <div className="sum-title">Debits</div>
                <div className="sum-amount">{formatCurrency(totalDebits)}</div>
                <div className="sum-count">
                  You owe {debitPersons.length} {debitPersons.length === 1 ? 'person' : 'people'}
                </div>
              </div>
            </div>

            {/* Quick add button */}
            <div className="section-header">
              <div className="section-label">⚡ Quick Action</div>
              <button className="btn-add" onClick={() => openAddForm('credit')}>
                + Add New Entry
              </button>
            </div>

            {loading && (
              <div className="empty-state">Loading...</div>
            )}
            {!loading && allPersons.length === 0 && (
              <div className="empty-state">
                No records yet. Click + Add New Entry to get started.
              </div>
            )}
          </>
        )}

        {/* ════════ ALL PAYMENTS / CREDITS / DEBITS VIEW ════════ */}
        {(view === 'all-payments' || view === 'all-credits' || view === 'all-debits') && (
          <>
            <div className="section-header">
              <div className="section-label">
                {view === 'all-payments' && '👥 All People'}
                {view === 'all-credits' && '💚 People With Credits'}
                {view === 'all-debits'  && '❤️ People With Debits'}
              </div>
              <button
                className="btn-add"
                onClick={() =>
                  openAddForm(view === 'all-debits' ? 'debit' : 'credit')
                }
              >
                + Add {view === 'all-debits' ? 'Debit' : view === 'all-credits' ? 'Credit' : 'Entry'}
              </button>
            </div>

            {loading ? (
              <div className="empty-state">Loading...</div>
            ) : listForView.length === 0 ? (
              <div className="empty-state">
                No {view === 'all-credits' ? 'credit' : view === 'all-debits' ? 'debit' : ''} records yet.
              </div>
            ) : (
              <div className="person-list">
                {listForView.map((p) => {
                  // Decide what amount + color to display per view
                  let displayAmount, displayColor, displayLabel;
                  if (view === 'all-credits') {
                    displayAmount = p.totalCredit;
                    displayColor = '#1a7040';
                    displayLabel = 'Credit';
                  } else if (view === 'all-debits') {
                    displayAmount = p.totalDebit;
                    displayColor = '#b02020';
                    displayLabel = 'Debit';
                  } else {
                    // all-payments → show net
                    displayAmount = p.totalCredit - p.totalDebit;
                    displayColor =
                      displayAmount > 0 ? '#1a7040'
                      : displayAmount < 0 ? '#b02020'
                      : '#a07030';
                    displayLabel = 'Net';
                  }

                  const initial = p.personName.charAt(0).toUpperCase();
                  const txnCount =
                    view === 'all-credits'
                      ? p.records.filter(r => r.type === 'credit').length
                      : view === 'all-debits'
                      ? p.records.filter(r => r.type === 'debit').length
                      : p.records.length;

                  const avatarBg =
                    view === 'all-credits'
                      ? 'linear-gradient(135deg,#27ae60,#2ecc71)'
                      : view === 'all-debits'
                      ? 'linear-gradient(135deg,#c0392b,#e74c3c)'
                      : 'linear-gradient(135deg,#e07b00,#f5a623)';

                  return (
                    <div
                      key={p.personName}
                      className="person-card"
                      onClick={() => {
                        setSelectedPerson(p);
                        // Pre-set the filter based on which view we came from
                        if (view === 'all-credits') setTxnFilter('credit');
                        else if (view === 'all-debits') setTxnFilter('debit');
                        else setTxnFilter('all');
                        setView('person');
                      }}
                    >
                      <div className="person-avatar" style={{ background: avatarBg }}>
                        {initial}
                      </div>
                      <div className="person-info">
                        <div className="person-name">{p.personName}</div>
                        {view === 'all-payments' ? (
                          <div className="person-tags">
                            {p.totalCredit > 0 && (
                              <span className="tag tag-credit">
                                ↑ {formatCurrency(p.totalCredit)}
                              </span>
                            )}
                            {p.totalDebit > 0 && (
                              <span className="tag tag-debit">
                                ↓ {formatCurrency(p.totalDebit)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="person-txn-count">
                            {txnCount} transaction{txnCount !== 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                      <div className="person-right">
                        <div className="person-net-label">{displayLabel}</div>
                        <div className="person-net" style={{ color: displayColor }}>
                          {view === 'all-payments' && displayAmount >= 0 ? '+' : ''}
                          {view === 'all-payments' && displayAmount < 0 ? '-' : ''}
                          {formatCurrency(Math.abs(displayAmount))}
                        </div>
                      </div>
                      <div className="person-chevron">›</div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ════════ PERSON DETAIL VIEW ════════ */}
        {view === 'person' && selectedPerson && (() => {
          const filteredTxns =
            txnFilter === 'credit'
              ? personCredits
              : txnFilter === 'debit'
              ? personDebits
              : personRecords;

          return (
            <>
              <div className="person-detail-header">
                <div className="person-detail-name">
                  <div className="person-detail-avatar">
                    {selectedPerson.personName.charAt(0).toUpperCase()}
                  </div>
                  {selectedPerson.personName}
                </div>
                <div className="person-detail-stats">
                  <div className="detail-stat">
                    <div className="detail-stat-label">Credits</div>
                    <div className="detail-stat-val" style={{ color: '#1a7040' }}>
                      {formatCurrency(personTotalCredit)}
                    </div>
                  </div>
                  <div className="detail-stat">
                    <div className="detail-stat-label">Debits</div>
                    <div className="detail-stat-val" style={{ color: '#b02020' }}>
                      {formatCurrency(personTotalDebit)}
                    </div>
                  </div>
                  <div className="detail-stat">
                    <div className="detail-stat-label">Net Balance</div>
                    <div
                      className="detail-stat-val"
                      style={{
                        color:
                          personNet > 0
                            ? '#1a7040'
                            : personNet < 0
                            ? '#b02020'
                            : '#a07030',
                      }}
                    >
                      {personNet >= 0 ? '+' : ''}
                      {formatCurrency(Math.abs(personNet))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="section-header">
                <div className="section-label">📋 Transactions</div>
                <button
                  className="btn-add"
                  onClick={() => openAddForm(
                    txnFilter === 'debit' ? 'debit' : 'credit',
                    selectedPerson.personName
                  )}
                >
                  + Add Entry
                </button>
              </div>

              <div className="tab-row">
                <button
                  className={`tab-btn ${txnFilter === 'all' ? 'active-all' : ''}`}
                  onClick={() => setTxnFilter('all')}
                >
                  All ({personRecords.length})
                </button>
                <button
                  className={`tab-btn ${txnFilter === 'credit' ? 'active-credit' : ''}`}
                  onClick={() => setTxnFilter('credit')}
                >
                  💚 Credits ({personCredits.length})
                </button>
                <button
                  className={`tab-btn ${txnFilter === 'debit' ? 'active-debit' : ''}`}
                  onClick={() => setTxnFilter('debit')}
                >
                  ❤️ Debits ({personDebits.length})
                </button>
              </div>

              {filteredTxns.length === 0 ? (
                <div className="empty-state">No transactions found.</div>
              ) : (
                <div className="txn-list">
                  {filteredTxns.map((rec) => {
                    const isCredit = rec.type === 'credit';
                    return (
                      <div key={rec._id} className="txn-card">
                        <div
                          className="txn-type-dot"
                          style={{ background: isCredit ? '#27ae60' : '#c0392b' }}
                        />
                        <div className="txn-info">
                          <div className="txn-purpose">
                            {rec.purpose || '(No purpose)'}
                          </div>
                          <div className="txn-meta">
                            <span>📅 {formatDate(rec.date)}</span>
                            {rec.notes && <span>📝 {rec.notes}</span>}
                          </div>
                        </div>
                        <div className="txn-right">
                          <div
                            className="txn-amount"
                            style={{ color: isCredit ? '#1a7040' : '#b02020' }}
                          >
                            {isCredit ? '+' : '-'}{formatCurrency(rec.amount)}
                          </div>
                          <span className={`txn-status status-${rec.status}`}>
                            {rec.status}
                          </span>
                        </div>
                        <div className="txn-actions">
                          <button
                            className="btn-edit"
                            onClick={() => openEditForm(rec)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDelete(rec._id)}
                          >
                            Del
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

      </div>

      {/* ════════ FORM MODAL ════════ */}
      {showForm && (
        <div className="form-overlay" onClick={closeForm}>
          <div className="form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="form-top-bar" />

            <div className="form-header">
              <div>
                <h2 className="form-title">
                  {editRecord ? '✏️ Edit Entry' : '✨ New Entry'}
                </h2>
                <p className="form-subtitle">
                  {form.type === 'credit' ? 'Money to receive' : 'Money to pay'}
                </p>
              </div>
              <button className="close-btn" onClick={closeForm} type="button">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-body">

                <div style={{ marginBottom: '14px' }}>
                  <label style={labelStyle}>Entry Type</label>
                  <div className="type-toggle">
                    <button
                      type="button"
                      className={`type-btn ${form.type === 'credit' ? 'active-credit' : ''}`}
                      onClick={() => setForm((p) => ({ ...p, type: 'credit' }))}
                    >
                      💚 Credit
                    </button>
                    <button
                      type="button"
                      className={`type-btn ${form.type === 'debit' ? 'active-debit' : ''}`}
                      onClick={() => setForm((p) => ({ ...p, type: 'debit' }))}
                    >
                      ❤️ Debit
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label style={labelStyle}>Person Name *</label>
                  <input
                    type="text"
                    name="personName"
                    value={form.personName}
                    onChange={handleChange}
                    onFocus={() => setFocused('personName')}
                    onBlur={() => setFocused('')}
                    required
                    style={inputStyle('personName')}
                  />
                </div>

                <div className="field">
                  <label style={labelStyle}>Purpose / Reason</label>
                  <input
                    type="text"
                    name="purpose"
                    value={form.purpose}
                    onChange={handleChange}
                    placeholder="e.g. Wedding photoshoot, Loan..."
                    onFocus={() => setFocused('purpose')}
                    onBlur={() => setFocused('')}
                    style={inputStyle('purpose')}
                  />
                </div>

                <div className="form-grid-2">
                  <div>
                    <label style={labelStyle}>Amount (₹) *</label>
                    <input
                      type="number"
                      name="amount"
                      value={form.amount}
                      onChange={handleChange}
                      placeholder="0"
                      required
                      min="0"
                      onFocus={() => setFocused('amount')}
                      onBlur={() => setFocused('')}
                      style={inputStyle('amount')}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Date *</label>
                    <input
                      type="date"
                      name="date"
                      value={form.date}
                      onChange={handleChange}
                      required
                      onFocus={() => setFocused('date')}
                      onBlur={() => setFocused('')}
                      style={inputStyle('date')}
                    />
                  </div>
                </div>

                <div className="field">
                  <label style={labelStyle}>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    onFocus={() => setFocused('status')}
                    onBlur={() => setFocused('')}
                    style={inputStyle('status')}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Settled">Settled</option>
                  </select>
                </div>

                <div className="field">
                  <label style={labelStyle}>Notes</label>
                  <input
                    type="text"
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Optional notes..."
                    onFocus={() => setFocused('notes')}
                    onBlur={() => setFocused('')}
                    style={inputStyle('notes')}
                  />
                </div>

              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={saving}>
                  {saving ? 'Saving...' : editRecord ? 'Update Entry' : 'Add Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
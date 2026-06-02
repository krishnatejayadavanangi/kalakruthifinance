'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const STATUSES = ['Pending', 'Completed'];

const statusColors = {
  Pending:   '#e67e22',
  Completed: '#27ae60',
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function toInputDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  return d.toISOString().split('T')[0];
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editPayment, setEditPayment] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [statusPopup, setStatusPopup] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const popupRef = useRef(null);

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Form state — amount/allowance/advance are now read-only display values
  const [form, setForm] = useState({
    amount: '',
    allowance: '',
    advance: '',
    paymentStatus: 'Pending',
    installments: [],            // Existing locked installments
    newInstallment: {            // Only the new one being added (editable)
      amount: '',
      date: toInputDate(new Date()),
    },
    showNewInstallmentForm: false,
  });
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState('');

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      const res = await fetch(`/api/payments?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data)) setPayments(data);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    }
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        setStatusPopup(null);
      }
    }
    if (statusPopup) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [statusPopup]);

  const handleEdit = (payment) => {
    setEditPayment(payment);
    setForm({
      amount:        payment.amount        || 0,
      allowance:     payment.allowance     || 0,
      advance:       payment.advance       || 0,
      paymentStatus: payment.paymentStatus || 'Pending',
      installments: (payment.installments || []).map(i => ({
        _id: i._id,
        amount: i.amount || 0,
        date:   toInputDate(i.date),
        note:   i.note   || '',
      })),
      newInstallment: {
        amount: '',
        date: toInputDate(new Date()),
      },
      showNewInstallmentForm: false,
    });
  };

  const handleClose = () => {
    setEditPayment(null);
    setForm({
      amount: '', allowance: '', advance: '',
      paymentStatus: 'Pending', installments: [],
      newInstallment: { amount: '', date: toInputDate(new Date()) },
      showNewInstallmentForm: false,
    });
  };

  const handleStatusFormChange = (e) => {
    setForm(prev => ({ ...prev, paymentStatus: e.target.value }));
  };

  // New installment form
  const showAddInstallmentForm = () => {
    setForm(prev => ({
      ...prev,
      showNewInstallmentForm: true,
      newInstallment: {
        amount: '',
        date: toInputDate(new Date()),
      },
    }));
  };

  const cancelNewInstallment = () => {
    setForm(prev => ({
      ...prev,
      showNewInstallmentForm: false,
      newInstallment: { amount: '', date: toInputDate(new Date()) },
    }));
  };

  const handleNewInstChange = (field, value) => {
    setForm(prev => ({
      ...prev,
      newInstallment: { ...prev.newInstallment, [field]: value },
    }));
  };

  const confirmAddInstallment = () => {
    const amt = Number(form.newInstallment.amount) || 0;
    if (amt <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (!form.newInstallment.date) {
      alert('Please select a date');
      return;
    }
    setForm(prev => ({
      ...prev,
      installments: [
        ...prev.installments,
        {
          amount: amt,
          date: prev.newInstallment.date,
          note: '',
        },
      ],
      showNewInstallmentForm: false,
      newInstallment: { amount: '', date: toInputDate(new Date()) },
    }));
  };

  const removeInstallment = (index) => {
    if (!confirm('Delete this installment?')) return;
    setForm(prev => ({
      ...prev,
      installments: prev.installments.filter((_, idx) => idx !== index),
    }));
  };

  // Live calculations
  const amountNum    = Number(form.amount)    || 0;
  const allowanceNum = Number(form.allowance) || 0;
  const advanceNum   = Number(form.advance)   || 0;
  const totalNum     = amountNum + allowanceNum;
  const installmentsSum = form.installments.reduce(
    (sum, i) => sum + (Number(i.amount) || 0), 0
  );
  const receivedNum  = advanceNum + installmentsSum;
  const remainNum    = totalNum - receivedNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/payments/${editPayment._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount:        amountNum,
          allowance:     allowanceNum,
          advance:       advanceNum,
          installments:  form.installments,
          paymentStatus: form.paymentStatus,
        }),
      });
      if (res.ok) {
        handleClose();
        fetchPayments();
      } else {
        const data = await res.json();
        alert(data.error || 'Something went wrong');
      }
    } catch {
      alert('Failed to save payment');
    }
    setSaving(false);
  };

  const openStatusPopup = (e, paymentId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setStatusPopup({
      id: paymentId,
      x: rect.left,
      y: rect.bottom + window.scrollY + 6,
    });
  };

  const handleStatusChange = async (paymentId, newStatus) => {
    setUpdatingId(paymentId);
    setStatusPopup(null);

    const payment = payments.find(p => p._id === paymentId);
    if (!payment) return;

    setPayments(prev =>
      prev.map(p => p._id === paymentId ? { ...p, paymentStatus: newStatus } : p)
    );

    try {
      const res = await fetch(`/api/payments/${paymentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount:        payment.amount        || 0,
          allowance:     payment.allowance     || 0,
          advance:       payment.advance       || 0,
          installments:  payment.installments  || [],
          paymentStatus: newStatus,
        }),
      });
      if (!res.ok) fetchPayments();
    } catch {
      fetchPayments();
    }
    setUpdatingId(null);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/payments/${deleteConfirm._id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDeleteConfirm(null);
        fetchPayments();
      } else {
        alert('Failed to delete');
      }
    } catch {
      alert('Failed to delete payment');
    }
    setDeleting(false);
  };

  // Summary
  const totalAmount    = payments.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
  const totalReceived  = payments.reduce((acc, p) => acc + (p.advancePaid || 0), 0);
  const totalRemaining = payments.reduce((acc, p) => acc + (p.remainingAmount || 0), 0);
  const pendingCount   = payments.filter(p => p.paymentStatus !== 'Completed').length;

  const summaryCards = [
    { label: 'Total Amount',   value: formatCurrency(totalAmount),    color: '#3a2000' },
    { label: 'Total Received', value: formatCurrency(totalReceived),  color: '#27ae60' },
    { label: 'Total Pending',  value: formatCurrency(totalRemaining), color: '#e67e22' },
    { label: 'Unpaid Clients', value: pendingCount,                   color: '#c0392b' },
  ];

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
        * { box-sizing: border-box; }

        .page-wrap {
          padding: 28px 24px;
          font-family: Georgia, serif;
          background: #fdf8f0;
          min-height: 100vh;
        }
        .page-header { margin-bottom: 22px; }
        .page-title {
          font-size: 26px; font-weight: 700;
          color: #3a2000; margin: 0 0 4px;
          letter-spacing: 1px;
        }
        .page-subtitle {
          font-size: 13px; color: #b08040;
          margin: 0; letter-spacing: 0.5px;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }
        .summary-card {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 12px;
          padding: 18px;
          text-align: center;
          box-shadow: 0 2px 10px rgba(180,100,0,0.06);
        }
        .summary-value {
          font-size: 20px; font-weight: 700;
          margin-bottom: 4px;
          font-family: Arial, sans-serif;
        }
        .summary-label {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          color: #a07030;
          font-weight: 600;
        }
        .filter-bar {
          display: flex; gap: 10px;
          flex-wrap: wrap; margin-bottom: 18px;
          padding: 14px 16px;
          background: #fff8ee;
          border: 1.5px solid #f0d9a0;
          border-radius: 12px;
        }
        .filter-input, .filter-select {
          padding: 9px 13px;
          border: 1.5px solid #e8dcc8;
          border-radius: 8px;
          font-size: 13px; color: #3a2000;
          background: #fffdf7;
          outline: none;
          font-family: Georgia, serif;
          flex: 1; min-width: 140px;
        }
        .filter-input:focus, .filter-select:focus {
          border-color: #e07b00;
          box-shadow: 0 0 0 3px rgba(224,123,0,0.1);
        }
        .filter-select { max-width: 180px; }
        .table-wrapper {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(180,100,0,0.08);
        }
        .table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .events-table {
          width: 100%;
          border-collapse: collapse;
          font-family: Georgia, serif;
          font-size: 13px;
          min-width: 900px;
        }
        .events-table thead tr {
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border-bottom: 2px solid #f0d9a0;
        }
        .events-table thead th {
          padding: 13px 14px;
          text-align: left;
          font-size: 10px;
          font-weight: 700;
          color: #a07030;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          white-space: nowrap;
        }
        .events-table thead th:first-child { padding-left: 20px; }
        .events-table thead th:last-child  { text-align: center; padding-right: 20px; }
        .events-table tbody tr {
          border-bottom: 1px solid #f5ead0;
          transition: background 0.15s;
        }
        .events-table tbody tr:last-child { border-bottom: none; }
        .events-table tbody tr:hover { background: #fffbf0; }
        .events-table tbody td {
          padding: 14px 14px;
          color: #3a2000;
          vertical-align: middle;
        }
        .events-table tbody td:first-child { padding-left: 20px; }
        .events-table tbody td:last-child  { padding-right: 20px; text-align: center; }
        .td-serial { color: #6a5030; font-size: 14px; font-weight: 600; width: 40px; }
        .td-name { font-size: 14px; font-weight: 700; color: #3a2000; display: inline-block; }
        .td-phone { font-size: 12px; font-weight: 500; color: #8A5F41; margin-left: 6px; font-family: Arial, sans-serif; }
        .td-occasion { font-size: 13px; font-weight: 600; color: #8A5F41; }
        .td-amount { font-size: 14px; font-weight: 600; color: #3a2000; font-family: Arial, sans-serif; white-space: nowrap; }
        .td-received { color: #27ae60; font-weight: 700; }
        .td-remaining { color: #e67e22; font-weight: 700; }

        .status-clickable {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.3px;
          white-space: nowrap;
          cursor: pointer;
          padding: 5px 12px;
          border-radius: 6px;
          border: 1.5px dashed transparent;
          transition: all 0.18s;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: transparent;
          font-family: Georgia, serif;
        }
        .status-clickable:hover { background: #fff8ee; border-color: currentColor; }
        .status-clickable::after { content: '▾'; font-size: 10px; opacity: 0.7; }
        .status-clickable.updating { opacity: 0.5; pointer-events: none; }

        .status-popup {
          position: absolute;
          z-index: 9999;
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 10px;
          box-shadow: 0 8px 28px rgba(180,100,0,0.25);
          padding: 6px;
          min-width: 160px;
        }
        .status-popup-title {
          font-size: 10px;
          font-weight: 700;
          color: #a07030;
          text-transform: uppercase;
          letter-spacing: 1.2px;
          padding: 8px 10px 6px;
          border-bottom: 1px solid #f5ead0;
          margin-bottom: 4px;
          font-family: Georgia, serif;
        }
        .status-option {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 9px 12px;
          font-size: 13px;
          font-weight: 700;
          font-family: Georgia, serif;
          border: none;
          background: transparent;
          width: 100%;
          text-align: left;
          cursor: pointer;
          border-radius: 6px;
        }
        .status-option:hover { background: #fff8ee; }
        .status-option-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .status-option.active-current { background: #fff3d6; }

        .action-buttons { display: inline-flex; align-items: center; gap: 6px; justify-content: center; }
        .btn-update {
          padding: 7px 18px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          box-shadow: 0 2px 8px rgba(224,123,0,0.3);
        }
        .btn-update:hover {
          background: linear-gradient(135deg, #c86d00, #e09010);
          transform: translateY(-1px);
        }
        .btn-delete-icon {
          width: 32px; height: 32px;
          background: #fff; color: #c0392b;
          border: 1.5px solid #f0d0c8;
          border-radius: 8px;
          font-size: 14px; cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .btn-delete-icon:hover {
          background: #c0392b; color: #fff;
          border-color: #c0392b;
          transform: translateY(-1px);
        }

        .empty-state { text-align: center; padding: 60px 20px; }
        .empty-text { color: #c8a060; font-size: 15px; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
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
          background: linear-gradient(135deg, #fffdf5 0%, #fef6e4 100%);
          border-radius: 18px;
          width: 100%; max-width: 580px;
          max-height: 92vh; overflow-y: auto;
          box-shadow: 0 24px 64px rgba(180,100,0,0.18);
          animation: slideUp 0.3s ease-out;
          border: 1.5px solid #f0d9a0;
        }
        .form-top-bar {
          height: 5px;
          background: linear-gradient(90deg, #e07b00, #f5a623, #e07b00);
        }
        .form-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 24px 16px;
          border-bottom: 1.5px solid #f0d9a0;
          gap: 12px;
          position: sticky; top: 5px;
          background: #fffdf5;
          z-index: 5;
        }
        .form-title { margin: 0; font-size: 18px; font-weight: 700; color: #3a2000; }
        .form-subtitle { margin: 4px 0 0; font-size: 12px; color: #b08040; }
        .close-btn {
          width: 34px; height: 34px;
          border-radius: 50%; border: 1.5px solid #e8dcc8;
          background: #fff8ee; color: #b08040;
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .close-btn:hover { background: #e07b00; color: #fff; }
        .form-body { padding: 22px 24px; }
        .form-actions {
          display: flex; gap: 10px;
          padding: 16px 24px 22px;
          border-top: 1.5px solid #f0d9a0;
          position: sticky; bottom: 0;
          background: #fef6e4;
        }
        .btn-cancel {
          flex: 1; padding: 12px;
          background: #fff8ee; color: #a07030;
          border: 1.5px solid #e8dcc8; border-radius: 10px;
          font-size: 13px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 600;
        }
        .btn-cancel:hover { background: #f0d9a0; color: #5a3000; }
        .btn-submit {
          flex: 2; padding: 12px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff; border: none; border-radius: 10px;
          font-size: 14px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 700;
          letter-spacing: 0.8px;
          box-shadow: 0 4px 14px rgba(224,123,0,0.35);
        }
        .btn-submit:hover:not(:disabled) {
          background: linear-gradient(135deg, #c86d00, #e09010);
          transform: translateY(-1px);
        }
        .btn-submit:disabled { background: #d0c0a0; cursor: not-allowed; }

        /* ── READ-ONLY PROJECT VALUES (3 boxes) ── */
        .project-values-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          margin-bottom: 14px;
        }
        .readonly-money-box {
          padding: 11px 14px 11px 28px;
          background: #f5ead0;
          border: 1.5px solid #e8d5a0;
          border-radius: 9px;
          font-size: 14px;
          font-weight: 700;
          color: #3a2000;
          font-family: Arial, sans-serif;
          position: relative;
          cursor: not-allowed;
          user-select: none;
        }
        .readonly-money-prefix {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 13px;
          font-weight: 700;
          color: #a07030;
          font-family: Arial, sans-serif;
          pointer-events: none;
        }
        .readonly-money-box.amt    { color: #3a2000; }
        .readonly-money-box.allow  { color: #e07b00; }
        .readonly-money-box.adv    { color: #1a7040; }

        .lock-icon {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 11px;
          opacity: 0.5;
        }

        .total-breakdown {
          margin-top: 10px;
          padding: 10px 14px;
          background: linear-gradient(135deg, #fff8ee, #fff3d6);
          border: 1.5px solid #f0d9a0;
          border-radius: 9px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          color: #6a5030;
          font-family: Arial, sans-serif;
        }
        .total-breakdown strong {
          color: #3a2000;
          font-size: 14px;
        }

        .info-banner {
          background: #fff8ee;
          border-left: 3px solid #e07b00;
          padding: 8px 12px;
          font-size: 11px;
          color: #8a6030;
          border-radius: 6px;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        select.editable-status {
          padding: 11px 14px;
          border: 1.5px solid #e8dcc8;
          border-radius: 9px;
          font-size: 14px;
          color: #3a2a00;
          background: #fffdf7;
          outline: none;
          width: 100%;
          font-family: Arial, sans-serif;
          font-weight: 600;
          cursor: pointer;
        }
        select.editable-status:focus {
          border-color: #e07b00;
          box-shadow: 0 0 0 3px rgba(224,123,0,0.12);
        }

        /* Installments */
        .installments-section {
          margin-top: 18px;
          padding-top: 18px;
          border-top: 1.5px dashed #f0d9a0;
        }
        .inst-head {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 12px;
        }
        .inst-title {
          font-size: 12px; font-weight: 700;
          color: #a07030;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          font-family: Georgia, serif;
        }
        .btn-add-inst {
          padding: 7px 14px;
          background: #fff8ee;
          color: #e07b00;
          border: 1.5px solid #e07b00;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
        }
        .btn-add-inst:hover {
          background: #e07b00; color: #fff;
        }

        /* Advance shows as #0 installment */
        .inst-advance-row {
          background: linear-gradient(135deg, #e8f8f0, #d4f0e0);
          border: 1.5px solid #27ae60;
          border-radius: 10px;
          padding: 12px 14px;
          margin-bottom: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .inst-advance-label {
          font-size: 11px;
          font-weight: 700;
          color: #1a7040;
          letter-spacing: 0.5px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .inst-advance-amount {
          font-size: 16px;
          font-weight: 800;
          color: #1a7040;
          font-family: Arial, sans-serif;
        }

        /* Read-only Installment Row */
        .inst-row-readonly {
          background: #fffaf0;
          border: 1.5px solid #f0d9a0;
          border-radius: 10px;
          padding: 12px 14px;
          margin-bottom: 10px;
          display: grid;
          grid-template-columns: auto 1fr auto auto;
          gap: 12px;
          align-items: center;
        }
        .inst-readonly-num {
          font-size: 11px;
          font-weight: 700;
          color: #a07030;
          letter-spacing: 0.5px;
          font-family: Georgia, serif;
          background: #fff;
          padding: 4px 10px;
          border-radius: 12px;
          border: 1px solid #f0d9a0;
        }
        .inst-readonly-info {
          display: flex;
          gap: 14px;
          align-items: center;
        }
        .inst-readonly-date {
          font-size: 12px;
          color: #8a6030;
          font-family: Arial, sans-serif;
          font-weight: 600;
        }
        .inst-readonly-amount {
          font-size: 15px;
          color: #1a7040;
          font-weight: 800;
          font-family: Arial, sans-serif;
        }
        .inst-lock-mini {
          font-size: 11px;
          color: #a07030;
          opacity: 0.6;
        }
        .inst-remove-btn {
          width: 30px; height: 30px;
          background: #fff;
          color: #c0392b;
          border: 1.5px solid #f0d0c8;
          border-radius: 7px;
          cursor: pointer;
          font-size: 13px;
          display: flex; align-items: center; justify-content: center;
        }
        .inst-remove-btn:hover {
          background: #c0392b; color: #fff;
        }

        /* New Installment Form */
        .new-inst-form {
          background: linear-gradient(135deg, #fff8ee, #fff3d6);
          border: 2px solid #e07b00;
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 10px;
        }
        .new-inst-title {
          font-size: 12px;
          font-weight: 700;
          color: #e07b00;
          letter-spacing: 0.5px;
          margin-bottom: 10px;
          font-family: Georgia, serif;
        }
        .new-inst-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-bottom: 10px;
        }
        .new-inst-input {
          padding: 9px 12px;
          border: 1.5px solid #e8dcc8;
          border-radius: 7px;
          font-size: 13px;
          color: #3a2000;
          background: #fff;
          outline: none;
          font-family: Arial, sans-serif;
          width: 100%;
          font-weight: 600;
        }
        .new-inst-input:focus {
          border-color: #e07b00;
          box-shadow: 0 0 0 2px rgba(224,123,0,0.15);
        }
        .new-inst-actions {
          display: flex;
          gap: 8px;
        }
        .btn-confirm-inst {
          flex: 1;
          padding: 9px;
          background: linear-gradient(135deg, #27ae60, #2ecc71);
          color: #fff;
          border: none;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
        }
        .btn-confirm-inst:hover {
          background: linear-gradient(135deg, #1e8e4a, #27ae60);
        }
        .btn-cancel-inst {
          flex: 1;
          padding: 9px;
          background: #fff;
          color: #c0392b;
          border: 1.5px solid #f0d0c8;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
        }
        .btn-cancel-inst:hover {
          background: #fee2e2;
        }

        /* Live summary */
        .live-summary {
          margin-top: 16px;
          padding: 14px;
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border-radius: 10px;
          border: 1.5px solid #f0d9a0;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
          text-align: center;
        }
        .live-item-label {
          font-size: 9px;
          font-weight: 700;
          color: #a07030;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 4px;
        }
        .live-item-value {
          font-size: 14px;
          font-weight: 700;
          font-family: Arial, sans-serif;
        }

        /* Delete confirm */
        .delete-modal {
          background: #fff;
          border-radius: 16px;
          width: 100%; max-width: 400px;
          padding: 28px 24px;
          text-align: center;
          box-shadow: 0 24px 64px rgba(180,100,0,0.2);
          animation: slideUp 0.25s ease-out;
        }
        .delete-icon-big {
          width: 60px; height: 60px;
          margin: 0 auto 14px;
          background: #fde8e4;
          color: #c0392b;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 28px;
        }
        .delete-title { font-size: 18px; font-weight: 700; color: #3a2000; margin: 0 0 8px; }
        .delete-msg { font-size: 13px; color: #8a6030; margin: 0 0 22px; line-height: 1.5; }
        .delete-msg strong { color: #3a2000; }
        .delete-actions { display: flex; gap: 10px; }
        .btn-delete-confirm {
          flex: 1; padding: 12px;
          background: #c0392b;
          color: #fff; border: none; border-radius: 10px;
          font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: Georgia, serif;
        }
        .btn-delete-confirm:hover:not(:disabled) { background: #a02818; }
        .btn-delete-confirm:disabled { opacity: 0.6; cursor: not-allowed; }

        .mobile-cards { display: none; }
        @media (max-width: 760px) {
          .page-wrap { padding: 18px 12px; }
          .page-title { font-size: 22px; }
          .table-wrapper { display: none; }
          .mobile-cards { display: flex; flex-direction: column; gap: 12px; }

          .m-card {
            background: #fff;
            border: 1.5px solid #f0d9a0;
            border-radius: 12px;
            padding: 14px;
            box-shadow: 0 2px 10px rgba(180,100,0,0.06);
            display: flex; flex-direction: column; gap: 12px;
          }
          .m-card-top { display: flex; align-items: flex-start; gap: 10px; }
          .m-serial-num { font-size: 14px; font-weight: 700; color: #6a5030; min-width: 22px; padding-top: 2px; }
          .m-name-wrap { flex: 1; min-width: 0; }
          .m-name { font-size: 15px; font-weight: 700; color: #3a2000; margin: 0; }
          .m-name-phone { font-size: 12px; color: #8A5F41; font-weight: 500; margin-left: 6px; font-family: Arial, sans-serif; }
          .m-occasion-line { font-size: 12px; color: #8A5F41; font-weight: 600; margin-top: 4px; }
          .m-info {
            display: grid; grid-template-columns: 1fr 1fr;
            gap: 10px 12px; padding: 10px 0;
            border-top: 1px dashed #f0d9a0;
            border-bottom: 1px dashed #f0d9a0;
          }
          .m-info-item { display: flex; flex-direction: column; gap: 3px; }
          .m-info-label { font-size: 9px; color: #c8a060; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
          .m-info-value { font-size: 13px; color: #3a2000; font-weight: 600; font-family: Arial, sans-serif; }
          .m-bottom { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
          .m-update-btn {
            padding: 9px 24px;
            background: linear-gradient(135deg, #e07b00, #f5a623);
            color: #fff; border: none; border-radius: 8px;
            font-size: 12px; font-weight: 700;
            cursor: pointer; font-family: Georgia, serif;
            box-shadow: 0 2px 8px rgba(224,123,0,0.3);
          }
          .summary-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
          .project-values-grid { grid-template-columns: 1fr; }
          .new-inst-grid { grid-template-columns: 1fr; }
          .inst-row-readonly { grid-template-columns: 1fr auto; }
          .inst-readonly-num { grid-column: 1 / -1; margin-bottom: 4px; width: fit-content; }
          .inst-readonly-info { grid-column: 1; flex-direction: column; align-items: flex-start; gap: 4px; }
        }
      `}</style>

      <div className="page-wrap">

        <div className="page-header">
          <h1 className="page-title">Payments</h1>
          <p className="page-subtitle">Track all customer payments</p>
        </div>

        <div className="summary-grid">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="summary-card"
              style={{ borderTop: `3px solid ${card.color}` }}
            >
              <div className="summary-value" style={{ color: card.color }}>{card.value}</div>
              <div className="summary-label">{card.label}</div>
            </div>
          ))}
        </div>

        <div className="filter-bar">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by customer name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="table-wrapper">
            <div className="empty-state"><p className="empty-text">Loading payments...</p></div>
          </div>
        ) : payments.length === 0 ? (
          <div className="table-wrapper">
            <div className="empty-state"><p className="empty-text">No payments found</p></div>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <div className="table-scroll">
                <table className="events-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Customer Name</th>
                      <th>Occasion</th>
                      <th>Total</th>
                      <th>Received</th>
                      <th>Remaining</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment, index) => (
                      <tr key={payment._id}>
                        <td className="td-serial">{index + 1}</td>
                        <td>
                          <span className="td-name">{payment.customerName}</span>
                          {payment.phoneNumber && (
                            <span className="td-phone">- {payment.phoneNumber}</span>
                          )}
                        </td>
                        <td className="td-occasion">{payment.occasion}</td>
                        <td className="td-amount">{formatCurrency(payment.totalAmount)}</td>
                        <td className="td-amount td-received">{formatCurrency(payment.advancePaid)}</td>
                        <td className="td-amount td-remaining">{formatCurrency(payment.remainingAmount)}</td>
                        <td>
                          <button
                            type="button"
                            className={`status-clickable ${updatingId === payment._id ? 'updating' : ''}`}
                            style={{ color: statusColors[payment.paymentStatus] || '#888' }}
                            onClick={(e) => openStatusPopup(e, payment._id)}
                          >
                            {payment.paymentStatus}
                          </button>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button className="btn-update" onClick={() => handleEdit(payment)}>
                              Update
                            </button>
                            <button
                              className="btn-delete-icon"
                              onClick={() => setDeleteConfirm(payment)}
                              title="Delete payment"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mobile-cards">
              {payments.map((payment, index) => (
                <div key={payment._id} className="m-card">
                  <div className="m-card-top">
                    <span className="m-serial-num">{index + 1}.</span>
                    <div className="m-name-wrap">
                      <h3 className="m-name">
                        {payment.customerName}
                        {payment.phoneNumber && (
                          <span className="m-name-phone">- {payment.phoneNumber}</span>
                        )}
                      </h3>
                      <div className="m-occasion-line">{payment.occasion}</div>
                    </div>
                  </div>
                  <div className="m-info">
                    <div className="m-info-item">
                      <span className="m-info-label">Total</span>
                      <span className="m-info-value">{formatCurrency(payment.totalAmount)}</span>
                    </div>
                    <div className="m-info-item">
                      <span className="m-info-label">Received</span>
                      <span className="m-info-value" style={{ color: '#27ae60' }}>
                        {formatCurrency(payment.advancePaid)}
                      </span>
                    </div>
                    <div className="m-info-item">
                      <span className="m-info-label">Remaining</span>
                      <span className="m-info-value" style={{ color: '#e67e22' }}>
                        {formatCurrency(payment.remainingAmount)}
                      </span>
                    </div>
                    <div className="m-info-item">
                      <span className="m-info-label">Status</span>
                      <button
                        type="button"
                        className={`status-clickable ${updatingId === payment._id ? 'updating' : ''}`}
                        style={{ color: statusColors[payment.paymentStatus], padding: '4px 8px', alignSelf: 'flex-start' }}
                        onClick={(e) => openStatusPopup(e, payment._id)}
                      >
                        {payment.paymentStatus}
                      </button>
                    </div>
                  </div>
                  <div className="m-bottom">
                    <button className="m-update-btn" onClick={() => handleEdit(payment)}>Update</button>
                    <button
                      className="btn-delete-icon"
                      onClick={() => setDeleteConfirm(payment)}
                      title="Delete payment"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

      </div>

      {/* STATUS POPUP */}
      {statusPopup && (
        <div
          ref={popupRef}
          className="status-popup"
          style={{
            top: `${statusPopup.y}px`,
            left: `${Math.min(statusPopup.x, (typeof window !== 'undefined' ? window.innerWidth : 320) - 180)}px`,
          }}
        >
          <div className="status-popup-title">Change Status</div>
          {STATUSES.map(opt => {
            const payment = payments.find(p => p._id === statusPopup.id);
            const isCurrent = (payment?.paymentStatus || 'Pending') === opt;
            return (
              <button
                key={opt}
                className={`status-option ${isCurrent ? 'active-current' : ''}`}
                onClick={() => handleStatusChange(statusPopup.id, opt)}
                style={{ color: statusColors[opt] }}
              >
                <span className="status-option-dot" style={{ background: statusColors[opt] }} />
                {opt}
                {isCurrent && <span style={{ marginLeft: 'auto', fontSize: 12 }}>✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* ════════ EDIT MODAL ════════ */}
      {editPayment && (
        <div className="form-overlay" onClick={handleClose}>
          <div className="form-modal" onClick={e => e.stopPropagation()}>

            <div className="form-top-bar" />

            <div className="form-header">
              <div>
                <h2 className="form-title">Edit Payment</h2>
                <p className="form-subtitle">
                  {editPayment.customerName}
                  {editPayment.phoneNumber && ` - ${editPayment.phoneNumber}`}
                  {' — '}{editPayment.occasion}
                </p>
              </div>
              <button className="close-btn" onClick={handleClose} type="button">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-body">

                <div className="info-banner">
                  🔒 Amount, Allowance & Advance are locked. Edit them from the Projects page.
                </div>

                {/* ✅ READ-ONLY: AMOUNT + ALLOWANCE + ADVANCE */}
                <label style={labelStyle}>💰 Project Payment Details</label>
                <div className="project-values-grid">
                  <div>
                    <label style={{ ...labelStyle, fontSize: '10px', marginBottom: '4px' }}>
                      Amount
                    </label>
                    <div className="readonly-money-box amt">
                      <span className="readonly-money-prefix">₹</span>
                      {Number(form.amount).toLocaleString('en-IN')}
                      <span className="lock-icon">🔒</span>
                    </div>
                  </div>
                  <div>
                    <label style={{ ...labelStyle, fontSize: '10px', marginBottom: '4px' }}>
                      ➕ Allowance
                    </label>
                    <div className="readonly-money-box allow">
                      <span className="readonly-money-prefix">₹</span>
                      {Number(form.allowance).toLocaleString('en-IN')}
                      <span className="lock-icon">🔒</span>
                    </div>
                  </div>
                  <div>
                    <label style={{ ...labelStyle, fontSize: '10px', marginBottom: '4px' }}>
                      💵 Advance
                    </label>
                    <div className="readonly-money-box adv">
                      <span className="readonly-money-prefix">₹</span>
                      {Number(form.advance).toLocaleString('en-IN')}
                      <span className="lock-icon">🔒</span>
                    </div>
                  </div>
                </div>

                <div className="total-breakdown">
                  <span>
                    Amount ({formatCurrency(amountNum)}) + Allowance ({formatCurrency(allowanceNum)})
                  </span>
                  <strong>Total: {formatCurrency(totalNum)}</strong>
                </div>

                <div style={{ marginTop: 14 }}>
                  <label style={labelStyle}>Payment Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={handleStatusFormChange}
                    className="editable-status"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {/* ── INSTALLMENTS SECTION ── */}
                <div className="installments-section">
                  <div className="inst-head">
                    <span className="inst-title">
                      💵 Additional Installments ({form.installments.length})
                    </span>
                    {!form.showNewInstallmentForm && (
                      <button type="button" className="btn-add-inst" onClick={showAddInstallmentForm}>
                        + Add Payment
                      </button>
                    )}
                  </div>

                  {/* Initial Advance */}
                  {advanceNum > 0 && (
                    <div className="inst-advance-row">
                      <span className="inst-advance-label">
                        💵 Initial Advance (already paid) 🔒
                      </span>
                      <span className="inst-advance-amount">
                        {formatCurrency(advanceNum)}
                      </span>
                    </div>
                  )}

                  {/* Existing Installments (READ-ONLY, only Delete allowed) */}
                  {form.installments.map((inst, idx) => (
                    <div key={idx} className="inst-row-readonly">
                      <span className="inst-readonly-num">
                        #{idx + 1}
                      </span>
                      <div className="inst-readonly-info">
                        <span className="inst-readonly-date">
                          📅 {formatDate(inst.date)}
                        </span>
                        <span className="inst-readonly-amount">
                          {formatCurrency(Number(inst.amount))}
                        </span>
                      </div>
                      <span className="inst-lock-mini" title="Locked">🔒</span>
                      <button
                        type="button"
                        className="inst-remove-btn"
                        onClick={() => removeInstallment(idx)}
                        title="Delete this installment"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {/* NEW INSTALLMENT FORM (only when "+ Add Payment" clicked) */}
                  {form.showNewInstallmentForm && (
                    <div className="new-inst-form">
                      <div className="new-inst-title">
                        ➕ Add New Installment
                      </div>
                      <div className="new-inst-grid">
                        <input
                          type="date"
                          className="new-inst-input"
                          value={form.newInstallment.date}
                          onChange={e => handleNewInstChange('date', e.target.value)}
                          required
                        />
                        <input
                          type="number"
                          className="new-inst-input"
                          value={form.newInstallment.amount}
                          onChange={e => handleNewInstChange('amount', e.target.value)}
                          placeholder="Amount ₹"
                          min="1"
                          required
                          autoFocus
                        />
                      </div>
                      <div className="new-inst-actions">
                        <button
                          type="button"
                          className="btn-confirm-inst"
                          onClick={confirmAddInstallment}
                        >
                          ✓ Confirm Add
                        </button>
                        <button
                          type="button"
                          className="btn-cancel-inst"
                          onClick={cancelNewInstallment}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Empty state */}
                  {form.installments.length === 0 && advanceNum === 0 && !form.showNewInstallmentForm && (
                    <div style={{
                      textAlign: 'center',
                      padding: '20px',
                      color: '#c8a060',
                      fontSize: '13px',
                      fontStyle: 'italic',
                      background: '#fffaf0',
                      borderRadius: '10px',
                      border: '1.5px dashed #f0d9a0',
                    }}>
                      No payments yet. Click <strong>+ Add Payment</strong> to record one.
                    </div>
                  )}

                  {/* Live summary */}
                  <div className="live-summary">
                    <div>
                      <div className="live-item-label">Total</div>
                      <div className="live-item-value" style={{ color: '#3a2000' }}>
                        {formatCurrency(totalNum)}
                      </div>
                    </div>
                    <div>
                      <div className="live-item-label">Received</div>
                      <div className="live-item-value" style={{ color: '#27ae60' }}>
                        {formatCurrency(receivedNum)}
                      </div>
                    </div>
                    <div>
                      <div className="live-item-label">Remaining</div>
                      <div className="live-item-value" style={{ color: remainNum > 0 ? '#e67e22' : '#27ae60' }}>
                        {formatCurrency(remainNum)}
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={handleClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Update Payment'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteConfirm && (
        <div className="form-overlay" onClick={() => !deleting && setDeleteConfirm(null)}>
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-icon-big">🗑️</div>
            <h3 className="delete-title">Delete Payment?</h3>
            <p className="delete-msg">
              Are you sure you want to delete the payment record for{' '}
              <strong>{deleteConfirm.customerName}</strong>?
              <br />
              This action cannot be undone.
            </p>
            <div className="delete-actions">
              <button className="btn-cancel" onClick={() => setDeleteConfirm(null)} disabled={deleting}>
                Cancel
              </button>
              <button className="btn-delete-confirm" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
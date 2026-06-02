'use client';

import { useState, useEffect, useCallback } from 'react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const OCCASIONS = [
  'Wedding', 'Haldi', 'Engagement', 'Reception',
  'Birthday', 'Pre-Wedding', 'Other Functions'
];

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateLong(date) {
  if (!date) return '';
  return date.toLocaleDateString('en-IN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
  });
}

function toDateString(date) {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function isSameDay(d1, d2) {
  return d1.getFullYear() === d2.getFullYear()
      && d1.getMonth() === d2.getMonth()
      && d1.getDate() === d2.getDate();
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// Split date into parts for big display
function dateparts(dateStr) {
  const d = new Date(dateStr);
  return {
    day:   d.getDate(),
    month: d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
    year:  d.getFullYear(),
    weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase(),
  };
}

export default function CalendarPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  const [selectedDate, setSelectedDate] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    clientName: '',
    phoneNumber: '',
    occasion: 'Wedding',
    location: '',
    categoryType: 'Photo',
    amount: '',
    note: '',
  });
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState('');

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/calendar');
      const data = await res.json();
      if (Array.isArray(data)) setEntries(data);
    } catch (err) {
      console.error('Failed to fetch calendar entries:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(new Date(year, month, d));

  const entriesByDate = {};
  entries.forEach(en => {
    if (!en.eventDate) return;
    if (!entriesByDate[en.eventDate]) entriesByDate[en.eventDate] = [];
    entriesByDate[en.eventDate].push(en);
  });

  const getEntriesForDate = (date) => {
    if (!date) return [];
    const key = toDateString(date);
    return entriesByDate[key] || [];
  };

  const handleDateClick = (date) => {
    if (!date) return;
    setSelectedDate(date);
    setShowForm(false);
    setEditingEntry(null);
  };

  const goPrevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const goNextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday    = () => setCurrentDate(new Date());

  const openAddForm = () => {
    setEditingEntry(null);
    setForm({
      clientName: '',
      phoneNumber: '',
      occasion: 'Wedding',
      location: '',
      categoryType: 'Photo',
      amount: '',
      note: '',
    });
    setShowForm(true);
  };

  const openEditForm = (entry) => {
    setEditingEntry(entry);
    setForm({
      clientName:   entry.clientName   || '',
      phoneNumber:  entry.phoneNumber  || '',
      occasion:     entry.occasion     || 'Wedding',
      location:     entry.location     || '',
      categoryType: entry.categoryType || 'Photo',
      amount:       entry.amount       || '',
      note:         entry.note         || '',
    });
    setShowForm(true);
  };

  const closeModal = () => {
    setSelectedDate(null);
    setShowForm(false);
    setEditingEntry(null);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCategoryChange = (type) => {
    setForm(prev => ({ ...prev, categoryType: type }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDate) return;

    setSaving(true);
    try {
      const payload = {
        clientName:   form.clientName,
        phoneNumber:  form.phoneNumber,
        occasion:     form.occasion,
        location:     form.location,
        categoryType: form.categoryType,
        amount:       Number(form.amount) || 0,
        eventDate:    toDateString(selectedDate),
        note:         form.note,
      };

      const url = editingEntry
        ? `/api/calendar/${editingEntry._id}`
        : '/api/calendar';
      const method = editingEntry ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await fetchEntries();
        setShowForm(false);
        setEditingEntry(null);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to save');
      }
    } catch {
      alert('Failed to save entry');
    }
    setSaving(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/calendar/${deleteConfirm._id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchEntries();
        setDeleteConfirm(null);
      } else {
        alert('Failed to delete');
      }
    } catch {
      alert('Failed to delete entry');
    }
    setDeleting(false);
  };

  const upcomingEntries = entries
    .filter(en => {
      const d = new Date(en.eventDate);
      const diff = (d - today) / (1000 * 60 * 60 * 24);
      return diff >= -1 && diff <= 90;
    })
    .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

  const selectedDateEntries = selectedDate ? getEntriesForDate(selectedDate) : [];

  // Occasion → color theme
  const occasionTheme = {
    'Wedding':         { color: '#e74c3c', bg: '#fde8e4', emoji: '💍' },
    'Haldi':           { color: '#f39c12', bg: '#fff3d6', emoji: '🌼' },
    'Engagement':      { color: '#9b59b6', bg: '#f3e8f9', emoji: '💎' },
    'Reception':       { color: '#16a085', bg: '#e8f8f0', emoji: '🎉' },
    'Birthday':        { color: '#3498db', bg: '#e8f4fd', emoji: '🎂' },
    'Pre-Wedding':     { color: '#e91e63', bg: '#fde4ec', emoji: '📸' },
    'Other Functions': { color: '#7f8c8d', bg: '#ecf0f1', emoji: '✨' },
  };

  const inputStyle = (name) => ({
    width: '100%',
    padding: '10px 14px',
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
    fontSize: '10px',
    fontWeight: '700',
    color: '#a07030',
    textTransform: 'uppercase',
    letterSpacing: '1.2px',
    marginBottom: '6px',
    fontFamily: 'Georgia, serif',
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }

        .page-wrap {
          padding: 28px 28px;
          font-family: Georgia, serif;
          background: #fdf8f0;
          min-height: 100vh;
        }
        .page-header {
          margin-bottom: 24px;
        }
        .page-title {
          font-size: 26px; font-weight: 700;
          color: #3a2000; margin: 0 0 4px;
          letter-spacing: 0.8px;
        }
        .page-subtitle {
          font-size: 13px; color: #b08040; margin: 0;
        }

        /* ── MAIN LAYOUT ── */
        .calendar-layout {
          display: grid;
          grid-template-columns: 380px 1fr;
          gap: 24px;
          align-items: start;
        }

        /* ── LEFT: CALENDAR (FIXED SIZE) ── */
        .calendar-card {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 16px;
          padding: 18px;
          box-shadow: 0 4px 16px rgba(180,100,0,0.06);
          position: sticky;
          top: 20px;
        }
        .cal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }
        .cal-month-title {
          font-size: 18px;
          font-weight: 700;
          color: #3a2000;
        }
        .cal-nav {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .cal-nav-btn {
          width: 30px; height: 30px;
          border-radius: 8px;
          border: 1.5px solid #f0d9a0;
          background: #fff8ee;
          color: #a07030;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.18s;
        }
        .cal-nav-btn:hover {
          background: #e07b00; color: #fff; border-color: #e07b00;
        }
        .cal-today-btn {
          padding: 6px 14px;
          border-radius: 8px;
          border: 1.5px solid #e07b00;
          background: #fff8ee;
          color: #e07b00;
          font-size: 12px;
          font-weight: 700;
          font-family: Georgia, serif;
          cursor: pointer;
          letter-spacing: 0.4px;
        }
        .cal-today-btn:hover {
          background: #e07b00; color: #fff;
        }

        .cal-weekdays {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
          margin-bottom: 6px;
        }
        .cal-weekday {
          text-align: center;
          font-size: 10px;
          font-weight: 700;
          color: #a07030;
          letter-spacing: 1px;
          text-transform: uppercase;
          padding: 6px 0;
        }

        .cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }
        .cal-day {
          aspect-ratio: 1 / 1;
          border-radius: 8px;
          padding: 6px;
          background: #fffaf0;
          border: 1.5px solid transparent;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: space-between;
          transition: all 0.15s;
          position: relative;
          min-height: 44px;
        }
        .cal-day:hover {
          background: #fff3d6;
          border-color: #f0d9a0;
        }
        .cal-day.empty {
          background: transparent;
          cursor: default;
        }
        .cal-day.empty:hover {
          background: transparent;
        }
        .cal-day.today {
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border-color: #e07b00;
        }
        .cal-day.has-event {
          background: linear-gradient(135deg, #e8f8f0, #d4f0e0);
          border-color: #27ae60;
        }
        .cal-day.has-event.today {
          background: linear-gradient(135deg, #fff3d6, #d4f0e0);
          border-color: #e07b00;
        }
        .cal-day-num {
          font-size: 13px;
          font-weight: 700;
          color: #3a2000;
          font-family: Arial, sans-serif;
        }
        .cal-day-count {
          font-size: 9px;
          background: #27ae60;
          color: #fff;
          padding: 1px 6px;
          border-radius: 8px;
          font-weight: 700;
          font-family: Arial, sans-serif;
          align-self: flex-end;
        }

        /* ── RIGHT: UPCOMING CARDS GRID ── */
        .upcoming-section {
          min-width: 0;
        }
        .upcoming-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 18px;
          padding-bottom: 14px;
          border-bottom: 2px solid #f0d9a0;
        }
        .upcoming-heading {
          font-size: 17px;
          font-weight: 700;
          color: #3a2000;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .upcoming-count-badge {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          font-family: Arial, sans-serif;
        }

        /* ── CARDS GRID ── */
        .cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 16px;
        }

        /* ── BEAUTIFUL EVENT CARD ── */
        .event-card {
          background: #fff;
          border-radius: 14px;
          overflow: hidden;
          cursor: pointer;
          transition: all 0.25s;
          border: 1.5px solid #f0d9a0;
          box-shadow: 0 3px 12px rgba(180,100,0,0.06);
          display: flex;
          flex-direction: column;
        }
        .event-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(180,100,0,0.15);
          border-color: #e07b00;
        }

        /* Card top: colored date strip */
        .card-date-strip {
          padding: 14px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #fff;
          position: relative;
        }
        .card-date-big {
          display: flex;
          align-items: baseline;
          gap: 6px;
        }
        .card-date-num {
          font-size: 28px;
          font-weight: 800;
          line-height: 1;
          font-family: Arial, sans-serif;
        }
        .card-date-mon {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 1.5px;
        }
        .card-date-weekday {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.5px;
          opacity: 0.9;
        }
        .card-occasion-emoji {
          font-size: 26px;
        }

        /* Card body */
        .card-body {
          padding: 16px 18px;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .card-name {
          font-size: 17px;
          font-weight: 700;
          color: #3a2000;
          letter-spacing: 0.3px;
          line-height: 1.3;
          word-break: break-word;
        }

        .card-occasion-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 11px;
          border-radius: 14px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.5px;
          width: fit-content;
        }

        /* Amount section - the highlight */
        .card-amount {
          margin-top: auto;
          padding: 12px 14px;
          background: linear-gradient(135deg, #fff8ee, #fff3d6);
          border: 1.5px solid #f0d9a0;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .card-amount-label {
          font-size: 10px;
          color: #a07030;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .card-amount-value {
          font-size: 18px;
          font-weight: 800;
          color: #1a7040;
          font-family: Arial, sans-serif;
        }
        .card-amount.no-amount .card-amount-value {
          color: #c8a060;
          font-size: 13px;
          font-style: italic;
          font-weight: 600;
        }

        /* Empty state */
        .empty-state {
          grid-column: 1 / -1;
          text-align: center;
          padding: 60px 20px;
          background: #fff;
          border: 2px dashed #f0d9a0;
          border-radius: 16px;
        }
        .empty-state-icon {
          font-size: 56px;
          margin-bottom: 14px;
          opacity: 0.5;
        }
        .empty-state-text {
          color: #a07030;
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 6px;
        }
        .empty-state-sub {
          color: #c8a060;
          font-size: 13px;
        }

        /* ── MODAL ── */
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.4);
          display: flex; align-items: center; justify-content: center;
          z-index: 2000; padding: 16px;
          animation: fadeIn 0.2s ease;
          backdrop-filter: blur(3px);
        }
        .modal-content {
          background: #fff;
          border-radius: 18px;
          width: 100%; max-width: 540px;
          max-height: 92vh; overflow-y: auto;
          box-shadow: 0 24px 64px rgba(180,100,0,0.25);
          animation: slideUp 0.25s ease-out;
        }
        .modal-top-bar {
          height: 5px;
          background: linear-gradient(90deg, #e07b00, #f5a623, #e07b00);
        }
        .modal-header {
          padding: 18px 22px 14px;
          border-bottom: 1.5px solid #f0d9a0;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }
        .modal-title {
          font-size: 17px;
          font-weight: 700;
          color: #3a2000;
          margin: 0;
        }
        .modal-date {
          font-size: 12px;
          color: #b08040;
          margin-top: 4px;
          font-weight: 600;
        }
        .modal-close {
          width: 32px; height: 32px;
          border-radius: 50%;
          border: 1.5px solid #e8dcc8;
          background: #fff8ee; color: #b08040;
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .modal-close:hover {
          background: #e07b00; color: #fff;
        }
        .modal-body { padding: 18px 22px; }

        .events-section-title {
          font-size: 11px;
          font-weight: 700;
          color: #a07030;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .btn-add-new {
          padding: 8px 16px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          letter-spacing: 0.5px;
          box-shadow: 0 3px 10px rgba(224,123,0,0.3);
        }
        .btn-add-new:hover {
          transform: translateY(-1px);
        }

        /* Inside modal entry card */
        .entry-card {
          background: #fffaf0;
          border: 1.5px solid #f0d9a0;
          border-radius: 12px;
          padding: 14px;
          margin-bottom: 10px;
        }
        .entry-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          gap: 8px;
        }
        .entry-name {
          font-size: 15px;
          font-weight: 700;
          color: #3a2000;
        }
        .entry-occasion {
          font-size: 10px;
          padding: 3px 10px;
          background: #fff3d6;
          color: #a05a00;
          border-radius: 12px;
          font-weight: 700;
        }
        .entry-amount-row {
          background: linear-gradient(135deg, #e8f8f0, #d4f0e0);
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .entry-amount-label {
          font-size: 10px;
          font-weight: 700;
          color: #1a7040;
          letter-spacing: 1px;
          text-transform: uppercase;
        }
        .entry-amount-value {
          font-size: 17px;
          font-weight: 800;
          color: #1a7040;
          font-family: Arial, sans-serif;
        }
        .entry-amount-value.zero {
          color: #c8a060;
          font-size: 12px;
          font-weight: 600;
          font-style: italic;
        }

        .entry-info-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 7px 0;
          font-size: 12px;
          color: #6a3a00;
          border-bottom: 1px dashed #f5e0b8;
        }
        .entry-info-row:last-of-type {
          border-bottom: none;
        }
        .entry-info-icon {
          font-size: 14px;
          width: 22px;
          flex-shrink: 0;
        }
        .entry-info-label {
          font-size: 10px;
          color: #a07030;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          min-width: 70px;
        }
        .entry-info-value {
          font-size: 13px;
          color: #3a2000;
          font-weight: 600;
          font-family: Arial, sans-serif;
          flex: 1;
        }

        .category-pill {
          display: inline-block;
          padding: 3px 10px;
          font-size: 10px;
          font-weight: 700;
          border-radius: 6px;
          letter-spacing: 0.3px;
        }
        .cat-photo { background: #fff3e0; color: #e07b00; }
        .cat-video { background: #e8f4fd; color: #2980b9; }
        .cat-both  { background: #e8f8f0; color: #16a085; }

        .entry-actions {
          display: flex;
          gap: 8px;
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1.5px solid #f5e0b8;
        }
        .btn-mini {
          flex: 1;
          padding: 9px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          border: 1.5px solid;
          letter-spacing: 0.4px;
        }
        .btn-mini-edit {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border-color: transparent;
          box-shadow: 0 2px 8px rgba(224,123,0,0.3);
        }
        .btn-mini-edit:hover { transform: translateY(-1px); }
        .btn-mini-del {
          background: #fff;
          color: #c0392b;
          border-color: #f0d0c8;
        }
        .btn-mini-del:hover {
          background: #c0392b;
          color: #fff;
          border-color: #c0392b;
        }

        .no-events-msg {
          text-align: center;
          padding: 30px 16px;
          color: #c8a060;
          font-size: 13px;
          background: #fffaf0;
          border-radius: 10px;
          border: 1.5px dashed #f0d9a0;
        }

        /* Form */
        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .field { margin-bottom: 12px; }

        .amount-input-wrap {
          position: relative;
        }
        .amount-input-prefix {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 14px;
          font-weight: 700;
          color: #a07030;
          font-family: Arial, sans-serif;
          pointer-events: none;
        }
        .amount-input {
          padding-left: 30px !important;
          font-weight: 700 !important;
          font-family: Arial, sans-serif !important;
          font-size: 14px !important;
          color: #1a7040 !important;
        }

        .category-toggle {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
        }
        .cat-btn {
          padding: 10px 6px;
          border-radius: 8px;
          border: 1.5px solid #e8dcc8;
          background: #fff8ee;
          color: #a07030;
          font-size: 11px;
          font-weight: 700;
          font-family: Georgia, serif;
          cursor: pointer;
          transition: all 0.2s;
        }
        .cat-btn:hover { border-color: #e07b00; }
        .cat-btn.active-photo {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border-color: transparent;
        }
        .cat-btn.active-video {
          background: linear-gradient(135deg, #2980b9, #3498db);
          color: #fff;
          border-color: transparent;
        }
        .cat-btn.active-both {
          background: linear-gradient(135deg, #16a085, #1abc9c);
          color: #fff;
          border-color: transparent;
        }

        .form-actions-row {
          display: flex; gap: 8px;
          padding: 14px 22px 20px;
          border-top: 1.5px solid #f0d9a0;
        }
        .btn-cancel {
          flex: 1; padding: 11px;
          background: #fff8ee; color: #a07030;
          border: 1.5px solid #e8dcc8; border-radius: 9px;
          font-size: 13px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 600;
        }
        .btn-cancel:hover { background: #f0e0c0; }
        .btn-submit {
          flex: 2; padding: 11px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff; border: none; border-radius: 9px;
          font-size: 13px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 700;
          letter-spacing: 0.6px;
          box-shadow: 0 3px 10px rgba(224,123,0,0.3);
        }
        .btn-submit:disabled { background: #d0c0a0; cursor: not-allowed; }

        .delete-modal {
          background: #fff;
          border-radius: 16px;
          width: 100%; max-width: 400px;
          padding: 28px 24px;
          text-align: center;
          box-shadow: 0 24px 64px rgba(180,100,0,0.25);
          animation: slideUp 0.25s ease-out;
        }
        .delete-icon-circle {
          width: 60px; height: 60px;
          margin: 0 auto 14px;
          background: #fde8e4;
          color: #c0392b;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 28px;
        }
        .delete-modal-title {
          font-size: 18px; font-weight: 700;
          color: #3a2000; margin: 0 0 8px;
        }
        .delete-modal-msg {
          font-size: 13px; color: #8a6030;
          margin: 0 0 20px; line-height: 1.5;
        }
        .delete-modal-msg strong { color: #3a2000; }
        .delete-modal-actions { display: flex; gap: 10px; }
        .btn-confirm-delete {
          flex: 1; padding: 12px;
          background: #c0392b;
          color: #fff;
          border: none;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          letter-spacing: 0.5px;
        }
        .btn-confirm-delete:hover:not(:disabled) {
          background: #a02818;
          transform: translateY(-1px);
        }
        .btn-confirm-delete:disabled {
          opacity: 0.6; cursor: not-allowed;
        }

        @media (max-width: 1000px) {
          .calendar-layout {
            grid-template-columns: 1fr;
          }
          .calendar-card {
            position: static;
            max-width: 400px;
          }
        }
        @media (max-width: 600px) {
          .page-wrap { padding: 16px 14px; }
          .calendar-card { padding: 12px; }
          .cal-day { min-height: 36px; padding: 4px; }
          .cal-day-num { font-size: 12px; }
          .cards-grid { grid-template-columns: 1fr; }
          .form-grid-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-wrap">

        <div className="page-header">
          <h1 className="page-title">📅 Calendar</h1>
          <p className="page-subtitle">Click any date to add or view events</p>
        </div>

        <div className="calendar-layout">

          {/* ── LEFT: CALENDAR ── */}
          <div className="calendar-card">
            <div className="cal-header">
              <div className="cal-month-title">{MONTHS[month]} {year}</div>
              <div className="cal-nav">
                <button className="cal-today-btn" onClick={goToday}>Today</button>
                <button className="cal-nav-btn" onClick={goPrevMonth}>‹</button>
                <button className="cal-nav-btn" onClick={goNextMonth}>›</button>
              </div>
            </div>

            <div className="cal-weekdays">
              {WEEKDAYS.map(d => (
                <div key={d} className="cal-weekday">{d}</div>
              ))}
            </div>

            <div className="cal-grid">
              {calendarDays.map((date, idx) => {
                if (!date) return <div key={idx} className="cal-day empty" />;
                const dayEntries = getEntriesForDate(date);
                const isToday = isSameDay(date, today);
                const hasEvents = dayEntries.length > 0;

                let className = 'cal-day';
                if (isToday) className += ' today';
                if (hasEvents) className += ' has-event';

                return (
                  <div
                    key={idx}
                    className={className}
                    onClick={() => handleDateClick(date)}
                  >
                    <span className="cal-day-num">{date.getDate()}</span>
                    {hasEvents && (
                      <span className="cal-day-count">{dayEntries.length}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── RIGHT: UPCOMING CARDS ── */}
          <div className="upcoming-section">

            <div className="upcoming-header">
              <div className="upcoming-heading">
                🔔 Upcoming Events
              </div>
              {upcomingEntries.length > 0 && (
                <span className="upcoming-count-badge">
                  {upcomingEntries.length} {upcomingEntries.length === 1 ? 'event' : 'events'}
                </span>
              )}
            </div>

            {loading ? (
              <div className="empty-state">
                <div className="empty-state-icon">⏳</div>
                <div className="empty-state-text">Loading...</div>
              </div>
            ) : upcomingEntries.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📭</div>
                <div className="empty-state-text">No upcoming events</div>
                <div className="empty-state-sub">Click a date on the calendar to add one</div>
              </div>
            ) : (
              <div className="cards-grid">
                {upcomingEntries.map(en => {
                  const dp = dateparts(en.eventDate);
                  const theme = occasionTheme[en.occasion] || occasionTheme['Other Functions'];
                  return (
                    <div
                      key={en._id}
                      className="event-card"
                      onClick={() => {
                        const d = new Date(en.eventDate);
                        setCurrentDate(d);
                        handleDateClick(d);
                      }}
                    >
                      {/* Colored top strip */}
                      <div
                        className="card-date-strip"
                        style={{ background: `linear-gradient(135deg, ${theme.color}, ${theme.color}dd)` }}
                      >
                        <div>
                          <div className="card-date-big">
                            <span className="card-date-num">{dp.day}</span>
                            <span className="card-date-mon">{dp.month}</span>
                          </div>
                          <div className="card-date-weekday">{dp.weekday}</div>
                        </div>
                        <div className="card-occasion-emoji">{theme.emoji}</div>
                      </div>

                      {/* Body */}
                      <div className="card-body">
                        <div className="card-name">{en.clientName}</div>

                        <span
                          className="card-occasion-tag"
                          style={{ background: theme.bg, color: theme.color }}
                        >
                          {theme.emoji} {en.occasion}
                        </span>

                        {/* Amount - the highlight */}
                        <div className={`card-amount ${!en.amount ? 'no-amount' : ''}`}>
                          <span className="card-amount-label">Amount</span>
                          <span className="card-amount-value">
                            {en.amount > 0 ? formatCurrency(en.amount) : 'Not set'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>

        </div>
      </div>

      {/* ── DATE MODAL ── */}
      {selectedDate && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>

            <div className="modal-top-bar" />

            <div className="modal-header">
              <div>
                <h2 className="modal-title">
                  {showForm
                    ? (editingEntry ? '✏️ Update Entry' : '➕ Add New Entry')
                    : '📅 Entries This Day'}
                </h2>
                <p className="modal-date">{formatDateLong(selectedDate)}</p>
              </div>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            {!showForm ? (
              <div className="modal-body">

                <div className="events-section-title">
                  <span>📋 {selectedDateEntries.length} Entr{selectedDateEntries.length !== 1 ? 'ies' : 'y'}</span>
                  <button className="btn-add-new" onClick={openAddForm}>
                    + Add Entry
                  </button>
                </div>

                {selectedDateEntries.length === 0 ? (
                  <div className="no-events-msg">
                    No entries on this date.<br/>
                    Click <strong>+ Add Entry</strong> to create one.
                  </div>
                ) : (
                  selectedDateEntries.map(entry => {
                    const catClass =
                      entry.categoryType === 'Photo' ? 'cat-photo' :
                      entry.categoryType === 'Video' ? 'cat-video' : 'cat-both';
                    return (
                      <div key={entry._id} className="entry-card">
                        <div className="entry-header">
                          <div className="entry-name">{entry.clientName}</div>
                          <span className="entry-occasion">{entry.occasion}</span>
                        </div>

                        <div className="entry-amount-row">
                          <span className="entry-amount-label">💰 Amount</span>
                          {entry.amount > 0 ? (
                            <span className="entry-amount-value">
                              {formatCurrency(entry.amount)}
                            </span>
                          ) : (
                            <span className="entry-amount-value zero">Not set</span>
                          )}
                        </div>

                        <div className="entry-info-row">
                          <span className="entry-info-icon">📞</span>
                          <span className="entry-info-label">Phone</span>
                          <span className="entry-info-value">{entry.phoneNumber || '—'}</span>
                        </div>

                        <div className="entry-info-row">
                          <span className="entry-info-icon">📍</span>
                          <span className="entry-info-label">Location</span>
                          <span className="entry-info-value">{entry.location || '—'}</span>
                        </div>

                        <div className="entry-info-row">
                          <span className="entry-info-icon">🎯</span>
                          <span className="entry-info-label">Type</span>
                          <span className="entry-info-value">
                            <span className={`category-pill ${catClass}`}>
                              {entry.categoryType}
                            </span>
                          </span>
                        </div>

                        {entry.note && (
                          <div className="entry-info-row">
                            <span className="entry-info-icon">📝</span>
                            <span className="entry-info-label">Note</span>
                            <span className="entry-info-value">{entry.note}</span>
                          </div>
                        )}

                        <div className="entry-actions">
                          <button
                            className="btn-mini btn-mini-edit"
                            onClick={() => openEditForm(entry)}
                          >
                            ✏️ Update
                          </button>
                          <button
                            className="btn-mini btn-mini-del"
                            onClick={() => setDeleteConfirm(entry)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="modal-body">

                  <div className="field">
                    <label style={labelStyle}>Client Name *</label>
                    <input
                      type="text"
                      name="clientName"
                      value={form.clientName}
                      onChange={handleFormChange}
                      onFocus={() => setFocused('clientName')}
                      onBlur={() => setFocused('')}
                      placeholder="Enter client name"
                      required
                      style={inputStyle('clientName')}
                    />
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label style={labelStyle}>Phone Number</label>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={form.phoneNumber}
                        onChange={handleFormChange}
                        onFocus={() => setFocused('phoneNumber')}
                        onBlur={() => setFocused('')}
                        placeholder="10-digit"
                        style={inputStyle('phoneNumber')}
                      />
                    </div>
                    <div className="field">
                      <label style={labelStyle}>Occasion *</label>
                      <select
                        name="occasion"
                        value={form.occasion}
                        onChange={handleFormChange}
                        onFocus={() => setFocused('occasion')}
                        onBlur={() => setFocused('')}
                        required
                        style={inputStyle('occasion')}
                      >
                        {OCCASIONS.map(o => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label style={labelStyle}>📍 Location / Place</label>
                    <input
                      type="text"
                      name="location"
                      value={form.location}
                      onChange={handleFormChange}
                      onFocus={() => setFocused('location')}
                      onBlur={() => setFocused('')}
                      placeholder="Venue / address"
                      style={inputStyle('location')}
                    />
                  </div>

                  <div className="field">
                    <label style={labelStyle}>🎯 Category Type *</label>
                    <div className="category-toggle">
                      <button
                        type="button"
                        className={`cat-btn ${form.categoryType === 'Photo' ? 'active-photo' : ''}`}
                        onClick={() => handleCategoryChange('Photo')}
                      >
                        📷 Photo
                      </button>
                      <button
                        type="button"
                        className={`cat-btn ${form.categoryType === 'Video' ? 'active-video' : ''}`}
                        onClick={() => handleCategoryChange('Video')}
                      >
                        🎥 Video
                      </button>
                      <button
                        type="button"
                        className={`cat-btn ${form.categoryType === 'Both' ? 'active-both' : ''}`}
                        onClick={() => handleCategoryChange('Both')}
                      >
                        ✨ Both
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label style={labelStyle}>💰 Amount (₹)</label>
                    <div className="amount-input-wrap">
                      <span className="amount-input-prefix">₹</span>
                      <input
                        type="number"
                        name="amount"
                        value={form.amount}
                        onChange={handleFormChange}
                        onFocus={() => setFocused('amount')}
                        onBlur={() => setFocused('')}
                        placeholder="0"
                        min="0"
                        step="100"
                        style={inputStyle('amount')}
                        className="amount-input"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label style={labelStyle}>📝 Note (Optional)</label>
                    <input
                      type="text"
                      name="note"
                      value={form.note}
                      onChange={handleFormChange}
                      onFocus={() => setFocused('note')}
                      onBlur={() => setFocused('')}
                      placeholder="Any extra info..."
                      style={inputStyle('note')}
                    />
                  </div>

                </div>

                <div className="form-actions-row">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => { setShowForm(false); setEditingEntry(null); }}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn-submit" disabled={saving}>
                    {saving
                      ? 'Saving...'
                      : editingEntry
                        ? '💾 Update Entry'
                        : '✨ Save Entry'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {deleteConfirm && (
        <div
          className="modal-overlay"
          onClick={() => !deleting && setDeleteConfirm(null)}
          style={{ zIndex: 3000 }}
        >
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-icon-circle">🗑️</div>
            <h3 className="delete-modal-title">Delete Entry?</h3>
            <p className="delete-modal-msg">
              Are you sure you want to delete the entry for{' '}
              <strong>{deleteConfirm.clientName}</strong>?
              <br /><br />
              This action cannot be undone.
            </p>
            <div className="delete-modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                className="btn-confirm-delete"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
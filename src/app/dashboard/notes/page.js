'use client';

import { useState, useEffect, useCallback } from 'react';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function dateParts(dateStr) {
  if (!dateStr) return { day: '', month: '', weekday: '', year: '' };
  const d = new Date(dateStr);
  if (isNaN(d)) return { day: '', month: '', weekday: '', year: '' };
  return {
    day:     d.getDate(),
    month:   d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
    weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase(),
    year:    d.getFullYear(),
    isToday: dateStr === todayStr(),
  };
}

export default function NotesPage() {
  const [view, setView] = useState('home');
  const [allNotes, setAllNotes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [form, setForm] = useState({
    date: todayStr(),
    text: '',
  });
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notes');
      const data = await res.json();
      if (Array.isArray(data)) setAllNotes(data);
      else setAllNotes([]);
    } catch (err) {
      console.error('Failed to fetch notes:', err);
      setAllNotes([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchAllNotes(); }, [fetchAllNotes]);

  const personalNotes = allNotes.filter(n => n.type === 'personal');
  const professionalNotes = allNotes.filter(n => n.type === 'professional');
  const currentNotes =
    view === 'personal' ? personalNotes :
    view === 'professional' ? professionalNotes : [];

  const openSection = (section) => {
    setView(section);
    setShowForm(false);
    setEditingNote(null);
    setErrorMsg('');
  };

  const backToHome = () => {
    setView('home');
    setShowForm(false);
    setEditingNote(null);
    setErrorMsg('');
  };

  const openAddForm = () => {
    setEditingNote(null);
    setForm({ date: todayStr(), text: '' });
    setErrorMsg('');
    setShowForm(true);
  };

  const openEditForm = (note) => {
    setEditingNote(note);
    setForm({ date: note.date || todayStr(), text: note.text || '' });
    setErrorMsg('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingNote(null);
    setErrorMsg('');
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.text || !form.text.trim()) {
      setErrorMsg('Please write something in the note');
      return;
    }
    if (!form.date) {
      setErrorMsg('Please select a date');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: view,
        date: form.date,
        text: form.text.trim(),
      };

      const url = editingNote ? `/api/notes/${editingNote._id}` : '/api/notes';
      const method = editingNote ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        await fetchAllNotes();
        closeForm();
      } else {
        setErrorMsg(data.error || 'Failed to save note');
      }
    } catch (err) {
      console.error('Save error:', err);
      setErrorMsg('Network error. Please try again.');
    }
    setSaving(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/notes/${deleteConfirm._id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchAllNotes();
        setDeleteConfirm(null);
      } else {
        alert('Failed to delete');
      }
    } catch {
      alert('Failed to delete note');
    }
    setDeleting(false);
  };

  const personalCount = personalNotes.length;
  const professionalCount = professionalNotes.length;
  const latestPersonal = personalNotes[0];
  const latestProfessional = professionalNotes[0];

  const isPersonal = view === 'personal';
  const themeColor = isPersonal ? '#e07b00' : '#2980b9';
  const themeColorDark = isPersonal ? '#c86d00' : '#1f6391';
  const themeGradient = isPersonal
    ? 'linear-gradient(135deg, #e07b00, #f5a623)'
    : 'linear-gradient(135deg, #2980b9, #3498db)';
  const themeBg = isPersonal ? '#fff8e8' : '#e8f4fd';
  const themeShadow = isPersonal
    ? 'rgba(224,123,0,0.35)'
    : 'rgba(41,128,185,0.35)';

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
          font-size: 13px; color: #b08040; margin: 0;
        }

        /* HOME CARDS */
        .home-cards {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px;
          max-width: 900px;
          margin-top: 10px;
        }
        .home-card {
          border-radius: 20px;
          padding: 32px 28px;
          cursor: pointer;
          border: 2.5px solid;
          transition: all 0.28s;
          min-height: 280px;
          display: flex;
          flex-direction: column;
        }
        .home-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 16px 40px rgba(0,0,0,0.12);
        }
        .home-card.personal {
          background: linear-gradient(135deg, #fff8e8, #fff3d6);
          border-color: #e07b00;
        }
        .home-card.professional {
          background: linear-gradient(135deg, #e8f4fd, #d4e6f9);
          border-color: #2980b9;
        }
        .home-card-icon {
          width: 70px; height: 70px;
          border-radius: 18px;
          display: flex; align-items: center; justify-content: center;
          font-size: 34px; color: #fff;
          margin-bottom: 18px;
          box-shadow: 0 6px 18px rgba(0,0,0,0.15);
        }
        .home-card.personal .home-card-icon {
          background: linear-gradient(135deg, #e07b00, #f5a623);
        }
        .home-card.professional .home-card-icon {
          background: linear-gradient(135deg, #2980b9, #3498db);
        }
        .home-card-title {
          font-size: 24px; font-weight: 700;
          margin-bottom: 6px;
        }
        .home-card.personal .home-card-title { color: #5a2800; }
        .home-card.professional .home-card-title { color: #1a4060; }
        .home-card-sub {
          font-size: 13px; color: #777;
          margin-bottom: 22px;
        }
        .home-card-preview {
          font-size: 12px; color: #6a5030;
          background: rgba(255,255,255,0.6);
          padding: 10px 12px; border-radius: 9px;
          font-style: italic; line-height: 1.5;
          margin-bottom: 14px;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
        .home-card-empty-preview {
          font-size: 12px; color: #aaa;
          font-style: italic; margin-bottom: 14px;
        }
        .home-card-stats {
          display: flex; align-items: center; gap: 18px;
          margin-top: auto; padding-top: 18px;
          border-top: 1.5px dashed rgba(0,0,0,0.12);
        }
        .home-stat-num {
          font-size: 22px; font-weight: 800;
          font-family: Arial, sans-serif;
        }
        .home-card.personal .home-stat-num { color: #e07b00; }
        .home-card.professional .home-stat-num { color: #2980b9; }
        .home-stat-label {
          font-size: 10px; color: #888;
          letter-spacing: 1.5px; text-transform: uppercase;
          font-weight: 700; margin-top: 2px; display: block;
        }
        .home-card-arrow {
          margin-left: auto;
          width: 40px; height: 40px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px; color: #fff; font-weight: 700;
        }
        .home-card.personal .home-card-arrow {
          background: linear-gradient(135deg, #e07b00, #f5a623);
        }
        .home-card.professional .home-card-arrow {
          background: linear-gradient(135deg, #2980b9, #3498db);
        }

        .back-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px;
          background: #fff8ee;
          border: 1.5px solid #f0d9a0;
          color: #a07030;
          font-size: 13px; font-weight: 600;
          font-family: Georgia, serif;
          border-radius: 8px; cursor: pointer;
          margin-bottom: 18px;
        }
        .back-btn:hover { background: #fff3d6; color: #3a2000; }

        .detail-header-row {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 22px; flex-wrap: wrap; gap: 12px;
        }
        .btn-add-note {
          padding: 12px 26px;
          color: #fff; border: none;
          border-radius: 10px;
          font-size: 14px; font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          letter-spacing: 0.6px;
          transition: all 0.2s;
        }
        .btn-add-note:hover { transform: translateY(-2px); }

        /* ════════ SMALLER ATTRACTIVE NOTE CARDS ════════ */
        .notes-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          gap: 16px;
        }

        @keyframes cardFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .note-card {
          background: #fff;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 3px 12px rgba(180,100,0,0.08);
          border: 1.5px solid #f0d9a0;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
          position: relative;
          animation: cardFadeIn 0.4s ease;
        }
        .note-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: ${themeGradient};
          z-index: 2;
        }
        .note-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 14px 32px rgba(180,100,0,0.18);
          border-color: ${themeColor};
        }

        /* Compact date header */
        .note-date-header {
          padding: 14px 16px 12px;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          background: ${themeGradient};
        }
        .note-date-header::after {
          content: '';
          position: absolute;
          bottom: -10px; left: 50%;
          transform: translateX(-50%);
          width: 0; height: 0;
          border-left: 10px solid transparent;
          border-right: 10px solid transparent;
          border-top: 10px solid ${themeColor};
          opacity: 0.4;
        }
        .note-date-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .note-date-row {
          display: flex;
          align-items: baseline;
          gap: 5px;
        }
        .note-date-day {
          font-size: 26px;
          font-weight: 800;
          line-height: 1;
          font-family: Arial, sans-serif;
          letter-spacing: -1px;
        }
        .note-date-month {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }
        .note-date-weekday {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.8px;
          opacity: 0.92;
          margin-top: 1px;
        }
        .note-icon-corner {
          font-size: 26px;
          opacity: 0.95;
          background: rgba(255,255,255,0.18);
          width: 42px; height: 42px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(8px);
        }
        .today-pill {
          position: absolute;
          top: -8px; right: 12px;
          background: #fff;
          color: ${themeColor};
          font-size: 8px;
          font-weight: 800;
          padding: 3px 8px;
          border-radius: 10px;
          letter-spacing: 1px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15);
          border: 1.5px solid ${themeColor};
        }

        /* Note body */
        .note-card-body {
          padding: 16px;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .note-card-text {
          font-size: 13px;
          color: #3a2000;
          line-height: 1.55;
          white-space: pre-wrap;
          word-break: break-word;
          flex: 1;
          background: linear-gradient(135deg, #fffdf7, #fffaf0);
          padding: 12px 14px;
          border-radius: 9px;
          border-left: 3px solid ${themeColor};
          min-height: 50px;
          max-height: 130px;
          overflow: hidden;
          position: relative;
        }
        .note-card-text::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 28px;
          background: linear-gradient(transparent, #fffaf0);
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .note-card:hover .note-card-text::after {
          opacity: 0;
        }
        .note-card-actions {
          display: flex;
          gap: 6px;
        }
        .note-card-btn {
          flex: 1;
          padding: 7px 4px;
          border-radius: 7px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
          border: 1.5px solid;
          letter-spacing: 0.3px;
          transition: all 0.18s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
        }
        .note-card-btn-edit {
          background: ${themeBg};
          color: ${themeColorDark};
          border-color: ${themeColor};
        }
        .note-card-btn-edit:hover {
          background: ${themeColor};
          color: #fff;
        }
        .note-card-btn-del {
          background: #fff;
          color: #c0392b;
          border-color: #f0d0c8;
        }
        .note-card-btn-del:hover {
          background: #c0392b;
          color: #fff;
          border-color: #c0392b;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          background: #fff;
          border: 1.5px dashed #f0d9a0;
          border-radius: 14px;
          grid-column: 1 / -1;
        }
        .empty-icon { font-size: 48px; margin-bottom: 12px; }
        .empty-text {
          color: #a07030; font-size: 15px;
          font-weight: 600; margin-bottom: 8px;
        }
        .empty-sub { color: #c8a060; font-size: 12px; }

        /* MODAL */
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.35);
          display: flex; align-items: center; justify-content: center;
          z-index: 2000; padding: 14px;
          animation: fadeIn 0.2s ease;
          backdrop-filter: blur(2px);
        }
        .modal-content {
          background: linear-gradient(135deg, #fffdf5, #fef6e4);
          border-radius: 16px;
          width: 100%; max-width: 480px;
          max-height: 90vh; overflow-y: auto;
          box-shadow: 0 20px 56px rgba(180,100,0,0.2);
          animation: slideUp 0.25s ease-out;
          border: 1.5px solid #f0d9a0;
        }
        .modal-top-bar { height: 5px; }
        .modal-header {
          padding: 18px 22px 14px;
          border-bottom: 1.5px solid #f0d9a0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .modal-title {
          font-size: 17px; font-weight: 700;
          color: #3a2000; margin: 0;
        }
        .modal-close {
          width: 32px; height: 32px;
          border-radius: 50%;
          border: 1.5px solid #e8dcc8;
          background: #fff8ee; color: #b08040;
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .modal-close:hover { background: #e07b00; color: #fff; }
        .modal-body { padding: 20px 22px; }

        .error-banner {
          background: #fde8e4;
          color: #c0392b;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 14px;
          border-left: 3px solid #c0392b;
        }

        .field { margin-bottom: 14px; }
        .field-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: #a07030;
          text-transform: uppercase;
          letter-spacing: 1.2px;
          margin-bottom: 6px;
          font-family: Georgia, serif;
        }
        .field-input {
          width: 100%;
          padding: 10px 14px;
          border: 1.5px solid #e8dcc8;
          border-radius: 9px;
          font-size: 14px;
          color: #3a2000;
          background: #fffdf7;
          outline: none;
          font-family: Georgia, serif;
        }
        .field-input:focus {
          border-color: ${themeColor};
          box-shadow: 0 0 0 3px ${isPersonal ? 'rgba(224,123,0,0.12)' : 'rgba(41,128,185,0.12)'};
        }
        .field-textarea {
          min-height: 160px;
          line-height: 1.6;
          resize: vertical;
        }

        .form-actions {
          display: flex; gap: 10px;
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
        .btn-submit {
          flex: 2; padding: 11px;
          color: #fff; border: none; border-radius: 9px;
          font-size: 13px; cursor: pointer;
          font-family: Georgia, serif; font-weight: 700;
          letter-spacing: 0.6px;
        }
        .btn-submit:disabled {
          background: #d0c0a0 !important;
          cursor: not-allowed;
        }

        .delete-modal {
          background: #fff;
          border-radius: 16px;
          width: 100%; max-width: 380px;
          padding: 26px 22px;
          text-align: center;
          box-shadow: 0 20px 56px rgba(180,100,0,0.25);
        }
        .delete-icon-circle {
          width: 56px; height: 56px;
          margin: 0 auto 14px;
          background: #fde8e4; color: #c0392b;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 26px;
        }
        .delete-modal-title {
          font-size: 17px; font-weight: 700;
          color: #3a2000; margin: 0 0 8px;
        }
        .delete-modal-msg {
          font-size: 13px; color: #8a6030;
          margin: 0 0 18px; line-height: 1.5;
        }
        .delete-preview {
          background: #fffaf0;
          border: 1px solid #f0d9a0;
          border-radius: 8px;
          padding: 8px 10px;
          font-size: 12px;
          color: #6a5030;
          font-style: italic;
          margin-bottom: 16px;
          max-height: 60px;
          overflow: hidden;
        }
        .delete-modal-actions { display: flex; gap: 10px; }
        .btn-confirm-delete {
          flex: 1; padding: 11px;
          background: #c0392b;
          color: #fff;
          border: none;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
        }
        .btn-confirm-delete:disabled {
          opacity: 0.6; cursor: not-allowed;
        }

        @media (max-width: 900px) {
          .home-cards { grid-template-columns: 1fr; }
        }
        @media (max-width: 600px) {
          .page-wrap { padding: 16px 12px; }
          .home-card { padding: 24px 20px; min-height: 240px; }
          .notes-grid {
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 12px;
          }
        }
        @media (max-width: 400px) {
          .notes-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="page-wrap">

        {view === 'home' && (
          <>
            <div className="page-header">
              <h1 className="page-title">📝 Today's Work</h1>
              <p className="page-subtitle">Choose a section to add your notes</p>
            </div>

            <div className="home-cards">

              <div className="home-card personal" onClick={() => openSection('personal')}>
                <div className="home-card-icon">💭</div>
                <div className="home-card-title">Personal Note</div>
                <div className="home-card-sub">Your thoughts, ideas & reminders</div>

                {latestPersonal ? (
                  <div className="home-card-preview">
                    "{latestPersonal.text.substring(0, 100)}{latestPersonal.text.length > 100 ? '...' : ''}"
                  </div>
                ) : (
                  <div className="home-card-empty-preview">
                    No personal notes yet. Click to add!
                  </div>
                )}

                <div className="home-card-stats">
                  <div>
                    <span className="home-stat-num">{personalCount}</span>
                    <span className="home-stat-label">Notes</span>
                  </div>
                  <div className="home-card-arrow">›</div>
                </div>
              </div>

              <div className="home-card professional" onClick={() => openSection('professional')}>
                <div className="home-card-icon">💼</div>
                <div className="home-card-title">Professional Note</div>
                <div className="home-card-sub">Work tasks, meetings & deadlines</div>

                {latestProfessional ? (
                  <div className="home-card-preview">
                    "{latestProfessional.text.substring(0, 100)}{latestProfessional.text.length > 100 ? '...' : ''}"
                  </div>
                ) : (
                  <div className="home-card-empty-preview">
                    No professional notes yet. Click to add!
                  </div>
                )}

                <div className="home-card-stats">
                  <div>
                    <span className="home-stat-num">{professionalCount}</span>
                    <span className="home-stat-label">Notes</span>
                  </div>
                  <div className="home-card-arrow">›</div>
                </div>
              </div>

            </div>
          </>
        )}

        {view !== 'home' && (
          <>
            <button className="back-btn" onClick={backToHome}>
              ← Back to Overview
            </button>

            <div className="detail-header-row">
              <div>
                <h1 className="page-title">
                  {isPersonal ? '💭 Personal Notes' : '💼 Professional Notes'}
                </h1>
                <p className="page-subtitle">
                  {currentNotes.length} note{currentNotes.length !== 1 ? 's' : ''} total
                </p>
              </div>

              <button
                className="btn-add-note"
                onClick={openAddForm}
                style={{
                  background: themeGradient,
                  boxShadow: `0 4px 14px ${themeShadow}`,
                }}
              >
                + Add Note
              </button>
            </div>

            {loading ? (
              <div className="empty-state">
                <div className="empty-icon">⏳</div>
                <div className="empty-text">Loading...</div>
              </div>
            ) : currentNotes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">{isPersonal ? '💭' : '💼'}</div>
                <div className="empty-text">No notes yet</div>
                <div className="empty-sub">Click <strong>+ Add Note</strong> to create your first one</div>
              </div>
            ) : (
              <div className="notes-grid">
                {currentNotes.map(note => {
                  const dp = dateParts(note.date);
                  return (
                    <div key={note._id} className="note-card">

                      {/* Compact Date Header */}
                      <div className="note-date-header">
                        {dp.isToday && (
                          <span className="today-pill"></span>
                        )}
                        <div className="note-date-info">
                          <div className="note-date-row">
                            <span className="note-date-day">{dp.day}</span>
                            <span className="note-date-month">{dp.month}</span>
                          </div>
                          <div className="note-date-weekday">{dp.weekday}</div>
                        </div>
                        <div className="note-icon-corner">
                          {isPersonal ? '💭' : '💼'}
                        </div>
                      </div>

                      {/* Body */}
                      <div className="note-card-body">
                        <div className="note-card-text">{note.text}</div>

                        <div className="note-card-actions">
                          <button
                            className="note-card-btn note-card-btn-edit"
                            onClick={() => openEditForm(note)}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            className="note-card-btn note-card-btn-del"
                            onClick={() => setDeleteConfirm(note)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

      </div>

      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>

            <div className="modal-top-bar" style={{ background: themeGradient }} />

            <div className="modal-header">
              <h2 className="modal-title">
                {editingNote ? '✏️ Edit Note' : '➕ Add New Note'}
                {' '}
                <span style={{ fontSize: 12, color: themeColor, marginLeft: 6 }}>
                  ({isPersonal ? 'Personal' : 'Professional'})
                </span>
              </h2>
              <button className="modal-close" onClick={closeForm} type="button">✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">

                {errorMsg && (
                  <div className="error-banner">⚠️ {errorMsg}</div>
                )}

                <div className="field">
                  <label className="field-label">📅 Date *</label>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleFormChange}
                    required
                    className="field-input"
                  />
                </div>

                <div className="field">
                  <label className="field-label">📝 Your Note *</label>
                  <textarea
                    name="text"
                    value={form.text}
                    onChange={handleFormChange}
                    required
                    placeholder={
                      isPersonal
                        ? 'Write your personal note here...'
                        : 'Write your professional note here...'
                    }
                    className="field-input field-textarea"
                  />
                </div>

              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={closeForm}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={saving}
                  style={{
                    background: themeGradient,
                    boxShadow: `0 4px 14px ${themeShadow}`,
                  }}
                >
                  {saving ? 'Saving...' : (editingNote ? '💾 Update' : '✨ Save Note')}
                </button>
              </div>
            </form>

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
            <h3 className="delete-modal-title">Delete this Note?</h3>
            <p className="delete-modal-msg">
              This note will be permanently removed.
            </p>
            <div className="delete-preview">
              "{deleteConfirm.text.substring(0, 100)}{deleteConfirm.text.length > 100 ? '...' : ''}"
            </div>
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
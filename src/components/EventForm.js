'use client';

import { useState, useEffect } from 'react';

const OCCASIONS = [
  'Wedding', 'Haldi', 'Engagement', 'Reception',
  'Birthday', 'Pre-Wedding', 'Other Functions'
];

const ALBUM_TYPES = ['Photo Sheet', 'Video Sheet', 'Both'];

function toInputDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  return d.toISOString().split('T')[0];
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export default function EventForm({ event, onClose, onSave }) {
  const [form, setForm] = useState({
    clientName:    '',
    mobileNumber:  '',
    occasionType:  'Wedding',
    eventDate:     '',
    eventLocation: '',
    albumType:     'Photo Sheet',
    albumSheets:   '',
    videoHours:    '',
    videoMinutes:  '',
    amount:        '',
    allowance:     '',
    advance:       '',
    note:          '',
    isUrgent:      false,
  });
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState('');

  useEffect(() => {
    if (event) {
      // Convert decimal hours back to hours + minutes
      const totalHours = Number(event.videoCoverageHours) || 0;
      const hrs = Math.floor(totalHours);
      const mins = Math.round((totalHours - hrs) * 60);

      setForm({
        clientName:    event.clientName    || '',
        mobileNumber:  event.mobileNumber  || '',
        occasionType:  event.occasionType  || 'Wedding',
        eventDate:     toInputDate(event.eventDate),
        eventLocation: event.eventLocation || '',
        albumType:     event.albumType     || 'Photo Sheet',
        albumSheets:   event.albumSheets   || '',
        videoHours:    hrs > 0 ? hrs : '',
        videoMinutes:  mins > 0 ? mins : '',
        amount:        event.amount        || '',
        allowance:     event.allowance     || '',
        advance:       event.advance       || '',
        note:          event.note          || '',
        isUrgent:      event.isUrgent      || false,
      });
    }
  }, [event]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAlbumTypeChange = (type) => {
    setForm(prev => ({ ...prev, albumType: type }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.clientName || !form.eventDate) {
      alert('Client name and event date are required');
      return;
    }

    setSaving(true);
    try {
      // Combine hours + minutes into decimal hours
      const totalVideoHours =
        (Number(form.videoHours) || 0) +
        ((Number(form.videoMinutes) || 0) / 60);

      const payload = {
        ...form,
        albumSheets:        Number(form.albumSheets) || 0,
        videoCoverageHours: totalVideoHours,
        amount:             Number(form.amount) || 0,
        allowance:          Number(form.allowance) || 0,
        advance:            Number(form.advance) || 0,
      };

      const url = event ? `/api/events/${event._id}` : '/api/events';
      const method = event ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSave();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to save');
      }
    } catch {
      alert('Failed to save event');
    }
    setSaving(false);
  };

  const totalAmount = (Number(form.amount) || 0) + (Number(form.allowance) || 0);
  const advancePaid = Number(form.advance) || 0;
  const remaining   = totalAmount - advancePaid;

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
    fontSize: '11px',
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
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .ef-overlay {
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.4);
          display: flex; align-items: center; justify-content: center;
          z-index: 2000; padding: 16px;
          animation: fadeIn 0.2s ease;
          backdrop-filter: blur(3px);
        }
        .ef-modal {
          background: linear-gradient(135deg, #fffdf5, #fef6e4);
          border-radius: 18px;
          width: 100%; max-width: 600px;
          max-height: 92vh; overflow-y: auto;
          box-shadow: 0 24px 64px rgba(180,100,0,0.25);
          animation: slideUp 0.25s ease-out;
          border: 1.5px solid #f0d9a0;
        }
        .ef-top-bar {
          height: 5px;
          background: linear-gradient(90deg, #e07b00, #f5a623, #e07b00);
        }
        .ef-header {
          padding: 20px 24px 16px;
          border-bottom: 1.5px solid #f0d9a0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ef-title {
          font-size: 18px;
          font-weight: 700;
          color: #3a2000;
          margin: 0;
        }
        .ef-close {
          width: 34px; height: 34px;
          border-radius: 50%;
          border: 1.5px solid #e8dcc8;
          background: #fff8ee; color: #b08040;
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .ef-close:hover { background: #e07b00; color: #fff; }
        .ef-body { padding: 20px 24px; }

        .ef-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .ef-grid-3 {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 10px;
        }
        .ef-field { margin-bottom: 14px; }

        .ef-section-title {
          font-size: 11px;
          font-weight: 700;
          color: #a05a00;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin: 8px 0 12px;
          padding-bottom: 6px;
          border-bottom: 1.5px dashed #f0d9a0;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .album-toggle {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .album-btn {
          padding: 10px 6px;
          border-radius: 9px;
          border: 1.5px solid #e8dcc8;
          background: #fff8ee;
          color: #a07030;
          font-size: 12px;
          font-weight: 700;
          font-family: Georgia, serif;
          cursor: pointer;
          transition: all 0.2s;
        }
        .album-btn:hover { border-color: #e07b00; }
        .album-btn.active-photo {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          border-color: transparent;
        }
        .album-btn.active-video {
          background: linear-gradient(135deg, #2980b9, #3498db);
          color: #fff;
          border-color: transparent;
        }
        .album-btn.active-both {
          background: linear-gradient(135deg, #16a085, #1abc9c);
          color: #fff;
          border-color: transparent;
        }

        /* ── TIME SPLIT (Hours + Minutes) ── */
        .time-split-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .time-split-box {
          position: relative;
          background: #fffdf7;
          border: 1.5px solid #e8dcc8;
          border-radius: 10px;
          padding: 10px 14px;
          transition: all 0.2s;
        }
        .time-split-box:focus-within {
          border-color: #2980b9;
          box-shadow: 0 0 0 3px rgba(41,128,185,0.12);
        }
        .time-split-input {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          font-size: 22px;
          font-weight: 800;
          color: #2980b9;
          font-family: Arial, sans-serif;
          padding: 4px 0;
          text-align: left;
        }
        .time-split-input::-webkit-outer-spin-button,
        .time-split-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .time-split-label {
          display: block;
          font-size: 9px;
          font-weight: 700;
          color: #a07030;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin-top: 2px;
          font-family: Georgia, serif;
        }

        .money-wrap { position: relative; }
        .money-prefix {
          position: absolute;
          left: 12px; top: 50%;
          transform: translateY(-50%);
          font-size: 13px;
          font-weight: 700;
          color: #a07030;
          font-family: Arial, sans-serif;
          pointer-events: none;
        }
        .money-input {
          padding-left: 28px !important;
          font-weight: 700 !important;
          font-family: Arial, sans-serif !important;
          color: #1a7040 !important;
        }

        .money-summary {
          margin-top: 14px;
          padding: 12px 14px;
          background: linear-gradient(135deg, #e8f8f0, #d4f0e0);
          border: 1.5px solid #27ae60;
          border-radius: 10px;
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 8px;
          text-align: center;
        }
        .ms-label {
          font-size: 9px;
          font-weight: 700;
          color: #1a7040;
          letter-spacing: 1px;
          text-transform: uppercase;
        }
        .ms-value {
          font-size: 14px;
          font-weight: 800;
          font-family: Arial, sans-serif;
          margin-top: 3px;
        }
        .ms-total { color: #3a2000; }
        .ms-paid  { color: #1a7040; }
        .ms-due   { color: #c0392b; }

        .urgent-checkbox {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          background: #fff5f0;
          border: 1.5px dashed #f0a890;
          border-radius: 9px;
          cursor: pointer;
        }
        .urgent-checkbox input { cursor: pointer; width: 18px; height: 18px; }
        .urgent-checkbox label {
          font-size: 13px;
          color: #c0392b;
          font-weight: 700;
          letter-spacing: 0.5px;
          cursor: pointer;
        }

        .ef-actions {
          display: flex; gap: 10px;
          padding: 14px 24px 20px;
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
          letter-spacing: 0.7px;
          box-shadow: 0 4px 14px rgba(224,123,0,0.3);
        }
        .btn-submit:disabled { background: #d0c0a0; cursor: not-allowed; }

        @media (max-width: 600px) {
          .ef-grid-2, .ef-grid-3 { grid-template-columns: 1fr; }
          .money-summary { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="ef-overlay" onClick={onClose}>
        <div className="ef-modal" onClick={e => e.stopPropagation()}>

          <div className="ef-top-bar" />

          <div className="ef-header">
            <h2 className="ef-title">
              {event ? '✏️ Update Project' : '➕ Add New Project'}
            </h2>
            <button className="ef-close" onClick={onClose} type="button">✕</button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="ef-body">

              <div className="ef-section-title">👤 Client Information</div>

              <div className="ef-field">
                <label style={labelStyle}>Client Name *</label>
                <input
                  type="text"
                  name="clientName"
                  value={form.clientName}
                  onChange={handleChange}
                  onFocus={() => setFocused('clientName')}
                  onBlur={() => setFocused('')}
                  placeholder="Enter client name"
                  required
                  style={inputStyle('clientName')}
                />
              </div>

              <div className="ef-grid-2">
                <div className="ef-field">
                  <label style={labelStyle}>📞 Phone Number</label>
                  <input
                    type="tel"
                    name="mobileNumber"
                    value={form.mobileNumber}
                    onChange={handleChange}
                    onFocus={() => setFocused('mobileNumber')}
                    onBlur={() => setFocused('')}
                    placeholder="10-digit"
                    style={inputStyle('mobileNumber')}
                  />
                </div>
                <div className="ef-field">
                  <label style={labelStyle}>📅 Event Date *</label>
                  <input
                    type="date"
                    name="eventDate"
                    value={form.eventDate}
                    onChange={handleChange}
                    onFocus={() => setFocused('eventDate')}
                    onBlur={() => setFocused('')}
                    required
                    style={inputStyle('eventDate')}
                  />
                </div>
              </div>

              <div className="ef-grid-2">
                <div className="ef-field">
                  <label style={labelStyle}>Occasion *</label>
                  <select
                    name="occasionType"
                    value={form.occasionType}
                    onChange={handleChange}
                    onFocus={() => setFocused('occasionType')}
                    onBlur={() => setFocused('')}
                    required
                    style={inputStyle('occasionType')}
                  >
                    {OCCASIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="ef-field">
                  <label style={labelStyle}>📍 Location</label>
                  <input
                    type="text"
                    name="eventLocation"
                    value={form.eventLocation}
                    onChange={handleChange}
                    onFocus={() => setFocused('eventLocation')}
                    onBlur={() => setFocused('')}
                    placeholder="Venue"
                    style={inputStyle('eventLocation')}
                  />
                </div>
              </div>

              <div className="ef-section-title">🎥 Coverage Details</div>

              <div className="ef-field">
                <label style={labelStyle}>Coverage Type</label>
                <div className="album-toggle">
                  {ALBUM_TYPES.map(t => {
                    const cls =
                      t === 'Photo Sheet' ? 'active-photo' :
                      t === 'Video Sheet' ? 'active-video' : 'active-both';
                    const label =
                      t === 'Photo Sheet' ? '📷 Photo' :
                      t === 'Video Sheet' ? '🎥 Video' : '✨ Both';
                    return (
                      <button
                        key={t}
                        type="button"
                        className={`album-btn ${form.albumType === t ? cls : ''}`}
                        onClick={() => handleAlbumTypeChange(t)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(form.albumType === 'Photo Sheet' || form.albumType === 'Both') && (
                <div className="ef-field">
                  <label style={labelStyle}>📷 Album Sheets</label>
                  <input
                    type="number"
                    name="albumSheets"
                    value={form.albumSheets}
                    onChange={handleChange}
                    onFocus={() => setFocused('albumSheets')}
                    onBlur={() => setFocused('')}
                    placeholder="0"
                    min="0"
                    style={inputStyle('albumSheets')}
                  />
                </div>
              )}

              {/* ✅ TWO BOXES — HOURS + MINUTES */}
              {(form.albumType === 'Video Sheet' || form.albumType === 'Both') && (
                <div className="ef-field">
                  <label style={labelStyle}>🎥 Video Coverage</label>
                  <div className="time-split-row">
                    <div className="time-split-box">
                      <input
                        type="number"
                        name="videoHours"
                        value={form.videoHours}
                        onChange={handleChange}
                        placeholder="0"
                        min="0"
                        max="999"
                        className="time-split-input"
                      />
                      <span className="time-split-label">Hours</span>
                    </div>
                    <div className="time-split-box">
                      <input
                        type="number"
                        name="videoMinutes"
                        value={form.videoMinutes}
                        onChange={handleChange}
                        placeholder="0"
                        min="0"
                        max="59"
                        className="time-split-input"
                      />
                      <span className="time-split-label">Minutes</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="ef-section-title">💰 Payment Details</div>

              <div className="ef-grid-3">
                <div className="ef-field">
                  <label style={labelStyle}>Amount (₹)</label>
                  <div className="money-wrap">
                    <span className="money-prefix">₹</span>
                    <input
                      type="number"
                      name="amount"
                      value={form.amount}
                      onChange={handleChange}
                      onFocus={() => setFocused('amount')}
                      onBlur={() => setFocused('')}
                      placeholder="0"
                      min="0"
                      step="100"
                      style={inputStyle('amount')}
                      className="money-input"
                    />
                  </div>
                </div>
                <div className="ef-field">
                  <label style={labelStyle}>Allowance (₹)</label>
                  <div className="money-wrap">
                    <span className="money-prefix">₹</span>
                    <input
                      type="number"
                      name="allowance"
                      value={form.allowance}
                      onChange={handleChange}
                      onFocus={() => setFocused('allowance')}
                      onBlur={() => setFocused('')}
                      placeholder="0"
                      min="0"
                      step="100"
                      style={inputStyle('allowance')}
                      className="money-input"
                    />
                  </div>
                </div>
                <div className="ef-field">
                  <label style={labelStyle}>Advance (₹)</label>
                  <div className="money-wrap">
                    <span className="money-prefix">₹</span>
                    <input
                      type="number"
                      name="advance"
                      value={form.advance}
                      onChange={handleChange}
                      onFocus={() => setFocused('advance')}
                      onBlur={() => setFocused('')}
                      placeholder="0"
                      min="0"
                      step="100"
                      style={inputStyle('advance')}
                      className="money-input"
                    />
                  </div>
                </div>
              </div>

              <div className="money-summary">
                <div>
                  <div className="ms-label">Total</div>
                  <div className="ms-value ms-total">{formatCurrency(totalAmount)}</div>
                </div>
                <div>
                  <div className="ms-label">Advance</div>
                  <div className="ms-value ms-paid">{formatCurrency(advancePaid)}</div>
                </div>
                <div>
                  <div className="ms-label">Remaining</div>
                  <div className="ms-value ms-due">{formatCurrency(remaining)}</div>
                </div>
              </div>

              <div className="ef-section-title" style={{ marginTop: 18 }}>📝 Additional</div>

              <div className="ef-field">
                <label style={labelStyle}>Note (Optional)</label>
                <input
                  type="text"
                  name="note"
                  value={form.note}
                  onChange={handleChange}
                  onFocus={() => setFocused('note')}
                  onBlur={() => setFocused('')}
                  placeholder="Any special instructions..."
                  style={inputStyle('note')}
                />
              </div>

              <div className="urgent-checkbox">
                <input
                  type="checkbox"
                  name="isUrgent"
                  checked={form.isUrgent}
                  onChange={handleChange}
                  id="urgent-check"
                />
                <label htmlFor="urgent-check">🔥 Mark as URGENT</label>
              </div>

            </div>

            <div className="ef-actions">
              <button type="button" className="btn-cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-submit" disabled={saving}>
                {saving ? 'Saving...' : (event ? '💾 Update Project' : '✨ Add Project')}
              </button>
            </div>

          </form>

        </div>
      </div>
    </>
  );
}
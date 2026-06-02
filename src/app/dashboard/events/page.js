'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import EventForm from '@/components/EventForm';

const OCCASIONS = [
  'Wedding', 'Haldi', 'Engagement', 'Reception',
  'Birthday', 'Pre-Wedding', 'Other Functions'
];

const STATUS_OPTIONS = ['Pending', 'Active', 'Processing', 'Completed'];

const statusColors = {
  'Active':     '#27ae60',
  'Pending':    '#e67e22',
  'Processing': '#2980b9',
  'Completed':  '#16a085',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function formatHours(hrs) {
  if (!hrs || hrs === 0) return '—';
  const h = Math.floor(hrs);
  const m = Math.round((hrs - h) * 60);
  if (h === 0 && m === 0) return '—';
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}hr`;
  return `${h}hr ${m}min`;
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [search, setSearch] = useState('');
  const [occasionFilter, setOccasionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [statusPopup, setStatusPopup] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const popupRef = useRef(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (occasionFilter) params.append('occasion', occasionFilter);
      if (dateFilter) params.append('date', dateFilter);
      const res = await fetch(`/api/events?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        const sorted = [...data].sort((a, b) => {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          if (bTime !== aTime) return bTime - aTime;
          return (b._id || '').localeCompare(a._id || '');
        });
        setEvents(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch events:', error);
    }
    setLoading(false);
  }, [search, occasionFilter, dateFilter]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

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

  const handleEdit = (event) => {
    setEditEvent(event);
    setShowForm(true);
  };

  const handleSave = () => {
    setShowForm(false);
    setEditEvent(null);
    fetchEvents();
  };

  const handleClose = () => {
    setShowForm(false);
    setEditEvent(null);
  };

  const openStatusPopup = (e, eventId, field) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setStatusPopup({
      id: eventId,
      x: rect.left,
      y: rect.bottom + window.scrollY + 6,
      field,
    });
  };

  const handleStatusChange = async (eventId, newStatus, field) => {
    setUpdatingId(eventId + field);
    setStatusPopup(null);

    setEvents(prev =>
      prev.map(ev => ev._id === eventId ? { ...ev, [field]: newStatus } : ev)
    );

    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: newStatus }),
      });
      if (!res.ok) {
        fetchEvents();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      fetchEvents();
    }
    setUpdatingId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${deleteConfirm._id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchEvents();
        setDeleteConfirm(null);
      } else {
        alert('Failed to delete');
      }
    } catch {
      alert('Failed to delete project');
    }
    setDeleting(false);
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

        .page-header {
          display: flex; align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
          flex-wrap: wrap; gap: 12px;
        }
        .page-title {
          font-size: 26px; font-weight: 700;
          color: #3a2000; margin: 0 0 4px;
          letter-spacing: 1px;
        }
        .page-subtitle {
          font-size: 13px; color: #b08040;
          margin: 0;
        }
        .btn-new {
          padding: 11px 22px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff; border: none; border-radius: 10px;
          font-size: 14px; font-weight: 700;
          cursor: pointer; letter-spacing: 1px;
          font-family: Georgia, serif;
          box-shadow: 0 4px 14px rgba(224,123,0,0.35);
        }
        .btn-new:hover {
          background: linear-gradient(135deg, #c86d00, #e09010);
          transform: translateY(-1px);
        }

        .filter-bar {
          display: flex; gap: 10px;
          flex-wrap: wrap; margin-bottom: 18px;
          padding: 14px 16px;
          background: #fff8ee;
          border: 1.5px solid #f0d9a0;
          border-radius: 12px;
        }
        .filter-input, .filter-select, .filter-date {
          padding: 9px 13px;
          border: 1.5px solid #e8dcc8;
          border-radius: 8px;
          font-size: 13px; color: #3a2000;
          background: #fffdf7;
          outline: none;
          font-family: Georgia, serif;
          flex: 1; min-width: 140px;
        }
        .filter-input:focus, .filter-select:focus, .filter-date:focus {
          border-color: #e07b00;
          box-shadow: 0 0 0 3px rgba(224,123,0,0.1);
        }
        .filter-select { max-width: 180px; }
        .filter-date   { max-width: 160px; }

        .table-wrapper {
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(180,100,0,0.08);
        }
        .table-scroll {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        .events-table {
          width: 100%;
          border-collapse: collapse;
          font-family: Georgia, serif;
          font-size: 13px;
          min-width: 1300px;
        }
        .events-table thead tr {
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border-bottom: 2px solid #f0d9a0;
        }
        .events-table thead th {
          padding: 13px 12px;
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
        }
        .events-table tbody tr:last-child { border-bottom: none; }
        .events-table tbody tr:hover { background: #fffbf0; }
        .events-table tbody td {
          padding: 13px 12px;
          color: #3a2000;
          vertical-align: middle;
        }
        .events-table tbody td:first-child { padding-left: 20px; }
        .events-table tbody td:last-child  { padding-right: 20px; text-align: center; }

        .td-serial {
          color: #6a5030;
          font-size: 14px;
          font-weight: 600;
          width: 36px;
        }
        .td-name {
          font-size: 14px;
          font-weight: 700;
          color: #3a2000;
        }
        .urgent-tag {
          display: inline-block;
          margin-left: 6px;
          padding: 2px 7px;
          font-size: 9px;
          font-weight: 700;
          background: #c0392b;
          color: #fff;
          border-radius: 4px;
        }
        .td-phone, .td-date, .td-location {
          color: #6a5030;
          font-size: 13px;
          white-space: nowrap;
          font-family: 'Arial', sans-serif;
          font-weight: 500;
        }
        .td-location {
          max-width: 160px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .occasion-badge {
          font-size: 12px;
          font-weight: 600;
          color: #8A5F41;
        }
        .album-type-pill {
          display: inline-block;
          padding: 3px 9px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
        }
        .album-type-photo  { background: #fff3e0; color: #e07b00; }
        .album-type-video  { background: #e8f4fd; color: #2980b9; }
        .album-type-both   { background: #f0fdf4; color: #16a085; }

        .td-coverage {
          font-size: 13px;
          font-weight: 600;
          color: #3a2000;
          font-family: 'Arial', sans-serif;
          text-align: center;
        }
        .td-coverage-nil {
          color: #d0c0a0;
          font-weight: 400;
        }

        .status-clickable {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.3px;
          white-space: nowrap;
          cursor: pointer;
          padding: 5px 10px;
          border-radius: 6px;
          border: 1.5px dashed transparent;
          transition: all 0.18s;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: transparent;
        }
        .status-clickable:hover {
          background: #fff8ee;
          border-color: currentColor;
        }
        .status-clickable::after {
          content: '▾';
          font-size: 10px;
          opacity: 0.7;
        }
        .status-clickable.updating {
          opacity: 0.5;
          pointer-events: none;
        }
        .status-clickable.disabled {
          opacity: 0.4;
          cursor: not-allowed;
          color: #c8a060 !important;
          font-style: italic;
        }
        .status-clickable.disabled:hover {
          background: transparent;
          border-color: transparent;
        }
        .status-clickable.disabled::after {
          display: none;
        }

        .status-popup {
          position: absolute;
          z-index: 9999;
          background: #fff;
          border: 1.5px solid #f0d9a0;
          border-radius: 10px;
          box-shadow: 0 8px 28px rgba(180,100,0,0.25);
          padding: 6px;
          min-width: 180px;
          animation: popupFade 0.15s ease-out;
        }
        @keyframes popupFade {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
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
        }
        .status-option {
          display: flex;
          align-items: center;
          gap: 10px;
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
        .status-option-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .status-option.active-current {
          background: #fff3d6;
        }

        .action-buttons {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          justify-content: center;
        }
        .btn-update {
          padding: 7px 16px;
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
          width: 32px;
          height: 32px;
          background: #fff;
          color: #c0392b;
          border: 1.5px solid #f0d0c8;
          border-radius: 8px;
          font-size: 14px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .btn-delete-icon:hover {
          background: #c0392b;
          color: #fff;
          border-color: #c0392b;
          transform: translateY(-1px);
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
        }
        .empty-text {
          color: #c8a060;
          font-size: 15px;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.4);
          display: flex; align-items: center; justify-content: center;
          z-index: 3000; padding: 16px;
          animation: fadeIn 0.2s ease;
          backdrop-filter: blur(3px);
        }
        .delete-modal {
          background: #fff;
          border-radius: 16px;
          width: 100%; max-width: 400px;
          padding: 28px 24px;
          text-align: center;
          box-shadow: 0 20px 56px rgba(180,100,0,0.25);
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
          font-size: 18px;
          font-weight: 700;
          color: #3a2000;
          margin: 0 0 8px;
        }
        .delete-modal-msg {
          font-size: 13px;
          color: #8a6030;
          margin: 0 0 20px;
          line-height: 1.5;
        }
        .delete-modal-msg strong { color: #3a2000; }
        .delete-modal-actions {
          display: flex;
          gap: 10px;
        }
        .btn-cancel-del {
          flex: 1; padding: 12px;
          background: #fff8ee; color: #a07030;
          border: 1.5px solid #e8dcc8;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          font-family: Georgia, serif;
          cursor: pointer;
        }
        .btn-cancel-del:hover { background: #f0e0c0; }
        .btn-confirm-delete {
          flex: 1; padding: 12px;
          background: #c0392b;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: Georgia, serif;
        }
        .btn-confirm-delete:hover:not(:disabled) {
          background: #a02818;
          transform: translateY(-1px);
        }
        .btn-confirm-delete:disabled {
          opacity: 0.6; cursor: not-allowed;
        }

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
          .m-card-top {
            display: flex; align-items: flex-start; gap: 10px;
          }
          .m-serial-num {
            font-size: 14px; font-weight: 700;
            color: #6a5030;
            min-width: 22px;
          }
          .m-name-wrap { flex: 1; min-width: 0; }
          .m-name {
            font-size: 15px; font-weight: 700;
            color: #3a2000;
            margin: 0;
            word-break: break-word;
          }
          .m-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px 12px;
            padding: 10px 0;
            border-top: 1px dashed #f0d9a0;
            border-bottom: 1px dashed #f0d9a0;
          }
          .m-info-item { display: flex; flex-direction: column; gap: 3px; }
          .m-info-label {
            font-size: 9px;
            color: #c8a060;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 700;
          }
          .m-info-value {
            font-size: 13px;
            color: #3a2000;
            font-weight: 500;
            font-family: 'Arial', sans-serif;
          }
          .m-bottom {
            display: flex; align-items: center;
            justify-content: flex-end;
            gap: 8px;
          }
          .m-update-btn {
            padding: 9px 24px;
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
        }
      `}</style>

      <div className="page-wrap">

        <div className="page-header">
          <div>
            <h1 className="page-title">Projects</h1>
            <p className="page-subtitle">
              {events.length} project{events.length !== 1 ? 's' : ''} total
            </p>
          </div>
          <button
            className="btn-new"
            onClick={() => { setEditEvent(null); setShowForm(true); }}
          >
            + Add Project
          </button>
        </div>

        <div className="filter-bar">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name, phone, location..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={occasionFilter}
            onChange={e => setOccasionFilter(e.target.value)}
          >
            <option value="">All Occasions</option>
            {OCCASIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <input
            type="date"
            className="filter-date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="table-wrapper">
            <div className="empty-state">
              <p className="empty-text">Loading projects...</p>
            </div>
          </div>
        ) : events.length === 0 ? (
          <div className="table-wrapper">
            <div className="empty-state">
              <p className="empty-text">No projects found</p>
            </div>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <div className="table-scroll">
                <table className="events-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Client Name</th>
                      <th>Phone</th>
                      <th>Date</th>
                      <th>Location</th>
                      <th>Occasion</th>
                      <th>Album Type</th>
                      <th style={{ textAlign: 'center' }}>Sheets</th>
                      <th>Sheet Status</th>
                      <th style={{ textAlign: 'center' }}>Video</th>
                      <th>Video Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((event, index) => {
                      const sheetStatus = event.sheetStatus || event.status || 'Pending';
                      const videoStatus = event.videoStatus || event.status || 'Pending';
                      const sheetStatusColor = statusColors[sheetStatus] || '#888';
                      const videoStatusColor = statusColors[videoStatus] || '#888';
                      const albumType     = event.albumType || 'Photo Sheet';
                      const showSheets    = albumType === 'Photo Sheet' || albumType === 'Both';
                      const showVideo     = albumType === 'Video Sheet'  || albumType === 'Both';
                      const sheetsCount   = event.albumSheets || event.photoSheets || 0;

                      const albumPillClass =
                        albumType === 'Photo Sheet' ? 'album-type-photo' :
                        albumType === 'Video Sheet' ? 'album-type-video' :
                        'album-type-both';

                      return (
                        <tr key={event._id}>
                          <td className="td-serial">{index + 1}</td>
                          <td>
                            <span className="td-name">{event.clientName}</span>
                            {event.isUrgent && (
                              <span className="urgent-tag">🔥 URGENT</span>
                            )}
                          </td>
                          <td className="td-phone">{event.mobileNumber}</td>
                          <td className="td-date">{formatDate(event.eventDate)}</td>
                          <td className="td-location">
                            {event.eventLocation || <span style={{ color: '#ccc' }}>—</span>}
                          </td>
                          <td>
                            <span className="occasion-badge">{event.occasionType}</span>
                          </td>
                          <td>
                            <span className={`album-type-pill ${albumPillClass}`}>
                              {albumType}
                            </span>
                          </td>

                          {/* SHEETS COUNT */}
                          <td className="td-coverage" style={{ textAlign: 'center' }}>
                            {showSheets
                              ? sheetsCount
                              : <span className="td-coverage-nil">—</span>
                            }
                          </td>

                          {/* SHEET STATUS */}
                          <td>
                            {showSheets ? (
                              <button
                                type="button"
                                className={`status-clickable ${updatingId === event._id + 'sheetStatus' ? 'updating' : ''}`}
                                style={{ color: sheetStatusColor }}
                                onClick={(e) => openStatusPopup(e, event._id, 'sheetStatus')}
                              >
                                {sheetStatus}
                              </button>
                            ) : (
                              <span className="status-clickable disabled">—</span>
                            )}
                          </td>

                          {/* VIDEO HOURS */}
                          <td className="td-coverage" style={{ textAlign: 'center' }}>
                            {showVideo
                              ? formatHours(Number(event.videoCoverageHours))
                              : <span className="td-coverage-nil">—</span>
                            }
                          </td>

                          {/* VIDEO STATUS */}
                          <td>
                            {showVideo ? (
                              <button
                                type="button"
                                className={`status-clickable ${updatingId === event._id + 'videoStatus' ? 'updating' : ''}`}
                                style={{ color: videoStatusColor }}
                                onClick={(e) => openStatusPopup(e, event._id, 'videoStatus')}
                              >
                                {videoStatus}
                              </button>
                            ) : (
                              <span className="status-clickable disabled">—</span>
                            )}
                          </td>

                          {/* ACTION */}
                          <td>
                            <div className="action-buttons">
                              <button className="btn-update" onClick={() => handleEdit(event)}>
                                Update
                              </button>
                              <button
                                className="btn-delete-icon"
                                onClick={() => setDeleteConfirm(event)}
                                title="Delete project"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MOBILE CARDS */}
            <div className="mobile-cards">
              {events.map((event, index) => {
                const sheetStatus = event.sheetStatus || event.status || 'Pending';
                const videoStatus = event.videoStatus || event.status || 'Pending';
                const sheetStatusColor = statusColors[sheetStatus] || '#888';
                const videoStatusColor = statusColors[videoStatus] || '#888';
                const albumType     = event.albumType || 'Photo Sheet';
                const showSheets    = albumType === 'Photo Sheet' || albumType === 'Both';
                const showVideo     = albumType === 'Video Sheet'  || albumType === 'Both';

                return (
                  <div key={event._id} className="m-card">
                    <div className="m-card-top">
                      <span className="m-serial-num">{index + 1}.</span>
                      <div className="m-name-wrap">
                        <h3 className="m-name">
                          {event.clientName}
                          {event.isUrgent && (
                            <span className="urgent-tag">🔥 URGENT</span>
                          )}
                        </h3>
                      </div>
                    </div>

                    <div className="m-info">
                      <div className="m-info-item">
                        <span className="m-info-label">Phone</span>
                        <span className="m-info-value">{event.mobileNumber}</span>
                      </div>
                      <div className="m-info-item">
                        <span className="m-info-label">Date</span>
                        <span className="m-info-value">{formatDate(event.eventDate)}</span>
                      </div>
                      <div className="m-info-item">
                        <span className="m-info-label">Location</span>
                        <span className="m-info-value">{event.eventLocation || '—'}</span>
                      </div>
                      <div className="m-info-item">
                        <span className="m-info-label">Occasion</span>
                        <span className="occasion-badge">{event.occasionType}</span>
                      </div>
                      <div className="m-info-item">
                        <span className="m-info-label">Album Type</span>
                        <span className="m-info-value">{albumType}</span>
                      </div>
                      {showSheets && (
                        <>
                          <div className="m-info-item">
                            <span className="m-info-label">📷 Sheets</span>
                            <span className="m-info-value">{event.albumSheets ?? 0}</span>
                          </div>
                          <div className="m-info-item">
                            <span className="m-info-label">Sheet Status</span>
                            <button
                              type="button"
                              className={`status-clickable ${updatingId === event._id + 'sheetStatus' ? 'updating' : ''}`}
                              style={{ color: sheetStatusColor, padding: '4px 8px', alignSelf: 'flex-start' }}
                              onClick={(e) => openStatusPopup(e, event._id, 'sheetStatus')}
                            >
                              {sheetStatus}
                            </button>
                          </div>
                        </>
                      )}
                      {showVideo && (
                        <>
                          <div className="m-info-item">
                            <span className="m-info-label">🎥 Video</span>
                            <span className="m-info-value">
                              {formatHours(Number(event.videoCoverageHours))}
                            </span>
                          </div>
                          <div className="m-info-item">
                            <span className="m-info-label">Video Status</span>
                            <button
                              type="button"
                              className={`status-clickable ${updatingId === event._id + 'videoStatus' ? 'updating' : ''}`}
                              style={{ color: videoStatusColor, padding: '4px 8px', alignSelf: 'flex-start' }}
                              onClick={(e) => openStatusPopup(e, event._id, 'videoStatus')}
                            >
                              {videoStatus}
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="m-bottom">
                      <button className="m-update-btn" onClick={() => handleEdit(event)}>
                        Update
                      </button>
                      <button
                        className="btn-delete-icon"
                        onClick={() => setDeleteConfirm(event)}
                        title="Delete project"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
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
            left: `${Math.min(statusPopup.x, (typeof window !== 'undefined' ? window.innerWidth : 320) - 200)}px`,
          }}
        >
          <div className="status-popup-title">
            {statusPopup.field === 'sheetStatus' ? '📷 Change Sheet Status' : '🎥 Change Video Status'}
          </div>
          {STATUS_OPTIONS.map(opt => {
            const event = events.find(e => e._id === statusPopup.id);
            const currentVal = event?.[statusPopup.field] || 'Pending';
            const isCurrent = currentVal === opt;
            return (
              <button
                key={opt}
                className={`status-option ${isCurrent ? 'active-current' : ''}`}
                onClick={() => handleStatusChange(statusPopup.id, opt, statusPopup.field)}
                style={{ color: statusColors[opt] }}
              >
                <span
                  className="status-option-dot"
                  style={{ background: statusColors[opt] }}
                />
                {opt}
                {isCurrent && <span style={{ marginLeft: 'auto', fontSize: 12 }}>✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {showForm && (
        <EventForm
          event={editEvent}
          onClose={handleClose}
          onSave={handleSave}
        />
      )}

      {deleteConfirm && (
        <div
          className="modal-overlay"
          onClick={() => !deleting && setDeleteConfirm(null)}
        >
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-icon-circle">🗑️</div>
            <h3 className="delete-modal-title">Delete Project?</h3>
            <p className="delete-modal-msg">
              Are you sure you want to delete the project for{' '}
              <strong>{deleteConfirm.clientName}</strong>?
              <br />
              <span style={{ fontSize: 12, opacity: 0.85 }}>
                {deleteConfirm.occasionType} — {formatDate(deleteConfirm.eventDate)}
              </span>
              <br /><br />
              This action cannot be undone.
            </p>
            <div className="delete-modal-actions">
              <button
                className="btn-cancel-del"
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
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
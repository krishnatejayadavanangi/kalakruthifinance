'use client';

import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const [stats, setStats] = useState({ events: 0, payments: 0, pending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [eventsRes, paymentsRes] = await Promise.all([
          fetch('/api/events'),
          fetch('/api/payments'),
        ]);
        const events = await eventsRes.json();
        const payments = await paymentsRes.json();
        const pending = Array.isArray(payments)
          ? payments.filter(
              p => p.paymentStatus === 'Pending' || p.paymentStatus === 'Pending'
            ).length
          : 0;
        setStats({
          events: Array.isArray(events) ? events.length : 0,
          payments: Array.isArray(payments) ? payments.length : 0,
          pending,
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      }
      setLoading(false);
    };
    fetchStats();
  }, []);

  const statCards = [
    {
      icon: '📅',
      value: stats.events,
      label: 'Total Events',
      gradient: 'linear-gradient(135deg, #e07b00, #f5a623)',
      color: '#a05a00',
    },
    {
      icon: '💰',
      value: stats.payments,
      label: 'Total Payments',
      gradient: 'linear-gradient(135deg, #27ae60, #2ecc71)',
      color: '#1a7040',
    },
    {
      icon: '⏳',
      value: stats.pending,
      label: 'Pending Payments',
      gradient: 'linear-gradient(135deg, #c0392b, #e74c3c)',
      color: '#b02020',
    },
  ];

  const quickLinks = [
    {
      icon: '📸',
      label: 'Events',
      desc: 'Manage all projects',
      path: '/dashboard/events',
      color: '#e07b00',
    },
    {
      icon: '💰',
      label: 'Payments',
      desc: 'Track customer payments',
      path: '/dashboard/payments',
      color: '#27ae60',
    },
    {
      icon: '📒',
      label: 'Credits',
      desc: 'Credits & Debits tracker',
      path: '/dashboard/credits',
      color: '#8e44ad',
    },
  ];

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }

        .dash-wrap {
          /* NO maxWidth, NO margin auto — full width */
          width: 100%;
          padding: 32px 28px;
          font-family: Georgia, serif;
          background: #fdf8f0;
          min-height: 100vh;
        }

        /* Hero Section */
        .hero {
          background: linear-gradient(135deg, #fff8e8 0%, #ffeac0 100%);
          border: 2px solid #f0c060;
          border-radius: 22px;
          padding: 48px 40px;
          text-align: center;
          margin-bottom: 32px;
          box-shadow: 0 6px 24px rgba(180,100,0,0.12);
          position: relative;
          overflow: hidden;
          width: 100%;
        }
        .hero::before {
          content: '';
          position: absolute;
          top: -40px; right: -40px;
          width: 180px; height: 180px;
          background: radial-gradient(circle, rgba(224,123,0,0.18), transparent 70%);
          border-radius: 50%;
        }
        .hero::after {
          content: '';
          position: absolute;
          bottom: -50px; left: -50px;
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(245,166,35,0.15), transparent 70%);
          border-radius: 50%;
        }

        .hero-icon {
          width: 96px; height: 96px;
          border-radius: 50%;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          display: flex; align-items: center; justify-content: center;
          font-size: 44px;
          margin: 0 auto 24px;
          box-shadow: 0 8px 28px rgba(224,123,0,0.4);
          position: relative;
          z-index: 1;
        }
        .hero-title {
          font-size: 38px;
          font-weight: 800;
          color: #3a2000;
          letter-spacing: 4px;
          text-transform: uppercase;
          font-family: Georgia, serif;
          margin: 0 0 12px;
          position: relative;
          z-index: 1;
        }
        .hero-subtitle {
          font-size: 11px;
          color: #b08040;
          letter-spacing: 4px;
          text-transform: uppercase;
          font-weight: 700;
          margin: 0 0 10px;
          position: relative;
          z-index: 1;
        }
        .hero-tagline {
          font-size: 14px;
          color: #a07030;
          letter-spacing: 2px;
          font-style: italic;
          margin: 0;
          position: relative;
          z-index: 1;
        }

        /* Section Title */
        .section-title {
          font-size: 14px;
          font-weight: 800;
          color: #a05a00;
          letter-spacing: 2.5px;
          text-transform: uppercase;
          margin: 0 0 18px;
          display: flex; align-items: center; gap: 10px;
        }
        .section-title::after {
          content: '';
          flex: 1; height: 1.5px;
          background: linear-gradient(90deg, #f0c060, transparent);
        }

        /* Stat Cards — 3 equal columns */
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 36px;
          width: 100%;
        }
        .stat-card {
          background: #fff;
          border: 2px solid #f0d9a0;
          border-radius: 18px;
          padding: 32px 20px;
          text-align: center;
          box-shadow: 0 4px 16px rgba(180,100,0,0.08);
          transition: all 0.25s;
          cursor: default;
          position: relative;
          overflow: hidden;
          width: 100%;
        }
        .stat-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 32px rgba(180,100,0,0.18);
          border-color: #e07b00;
        }
        .stat-card-icon {
          width: 68px; height: 68px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 30px;
          margin: 0 auto 16px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.15);
        }
        .stat-card-value {
          font-size: 42px;
          font-weight: 800;
          color: #3a2000;
          font-family: Arial, sans-serif;
          margin-bottom: 8px;
          letter-spacing: 1px;
        }
        .stat-card-label {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        /* Quick Links — 3 equal columns */
        .quick-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          width: 100%;
        }
        .quick-card {
          background: #fff;
          border: 2px solid #f0d9a0;
          border-radius: 16px;
          padding: 24px 20px;
          cursor: pointer;
          display: flex; align-items: center; gap: 16px;
          transition: all 0.25s;
          box-shadow: 0 2px 12px rgba(180,100,0,0.06);
          text-decoration: none;
          width: 100%;
        }
        .quick-card:hover {
          transform: translateY(-4px);
          border-color: #e07b00;
          box-shadow: 0 10px 26px rgba(224,123,0,0.2);
        }
        .quick-icon {
          width: 58px; height: 58px;
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          font-size: 26px;
          flex-shrink: 0;
          background: linear-gradient(135deg, #fff3d6, #ffeab8);
          border: 1.5px solid #f0c060;
        }
        .quick-info { flex: 1; min-width: 0; }
        .quick-label {
          font-size: 16px;
          font-weight: 700;
          color: #3a2000;
          margin: 0 0 4px;
          letter-spacing: 0.5px;
        }
        .quick-desc {
          font-size: 12px;
          color: #a07030;
          margin: 0;
        }
        .quick-arrow {
          font-size: 24px;
          color: #e07b00;
          font-weight: 700;
          flex-shrink: 0;
        }

        /* Tablet */
        @media (max-width: 900px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .quick-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .hero-title { font-size: 28px; }
        }

        /* Mobile */
        @media (max-width: 600px) {
          .dash-wrap { padding: 16px 14px; }
          .hero { padding: 30px 20px; border-radius: 16px; }
          .hero-icon { width: 72px; height: 72px; font-size: 32px; }
          .hero-title { font-size: 22px; letter-spacing: 2px; }
          .stats-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
          .stat-card-value { font-size: 32px; }
          .quick-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="dash-wrap">

        {/* Hero */}
        <div className="hero">
          <div className="hero-icon">📸</div>
          <h1 className="hero-title">Kalakruthi CMR</h1>
          <p className="hero-subtitle">Premium Studio Dashboard</p>
          <p className="hero-tagline">Capturing Moments, Creating Memories</p>
        </div>

        {/* Stats */}
        <div className="section-title">📊 Overview</div>
        <div className="stats-grid">
          {statCards.map((card) => (
            <div key={card.label} className="stat-card">
              <div
                className="stat-card-icon"
                style={{ background: card.gradient, color: '#fff' }}
              >
                {card.icon}
              </div>
              <div className="stat-card-value">
                {loading ? '...' : card.value}
              </div>
              <div className="stat-card-label" style={{ color: card.color }}>
                {card.label}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Links */}
        <div className="section-title">⚡ Quick Access</div>
        <div className="quick-grid">
          {quickLinks.map((link) => (
            <a key={link.path} href={link.path} className="quick-card">
              <div className="quick-icon">{link.icon}</div>
              <div className="quick-info">
                <h3 className="quick-label">{link.label}</h3>
                <p className="quick-desc">{link.desc}</p>
              </div>
              <span className="quick-arrow">›</span>
            </a>
          ))}
        </div>

      </div>
    </>
  );
}
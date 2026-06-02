'use client';

import { useState } from 'react';
import Sidebar from '@/components/Sidebar';

export default function DashboardLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f7f7f7' }}>

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main area */}
      <main style={{
        flex: 1,
        marginLeft: collapsed ? '80px' : '260px',
        transition: 'margin-left 0.3s ease',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        width: collapsed ? 'calc(100% - 80px)' : 'calc(100% - 260px)',
        overflow: 'hidden',
      }}>

        {/* Mobile header */}
        <div className="mobile-header-bar" style={{
          display: 'none',
          position: 'sticky', top: 0, zIndex: 100,
          padding: '14px 20px',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #ececec',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <button
            onClick={() => setMobileOpen(true)}
            style={{
              background: '#f5f5f5',
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
              padding: '8px 12px',
              cursor: 'pointer',
              fontSize: '18px',
              color: '#333',
            }}
          >☰</button>
          <span style={{
            fontSize: '15px', fontWeight: '700',
            color: '#1a1a1a', letterSpacing: '2px',
            textTransform: 'uppercase', fontFamily: 'Georgia, serif',
          }}>Kalakruthi CMR</span>
          <div style={{ width: '40px' }} />
        </div>

        {/* Page content — NO padding, NO maxWidth, full width */}
        <div style={{
          width: '100%',
          flex: 1,
        }}>
          {children}
        </div>

      </main>

      <style>{`
        @media (max-width: 768px) {
          .mobile-header-bar { display: flex !important; }
          main {
            margin-left: 0 !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
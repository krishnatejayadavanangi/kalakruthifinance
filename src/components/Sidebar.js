'use client';

import { usePathname, useRouter } from 'next/navigation';

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const pathname = usePathname();
  const router = useRouter();

  const menuGroups = [
    {
      label: 'Main Menu',
      items: [
        { name: 'Dashboard', path: '/dashboard',           },
        { name: 'Events',    path: '/dashboard/events',    },
        { name: 'Payments',  path: '/dashboard/payments',  },
        { name: 'Credits',   path: '/dashboard/credits',   },
      ],
    },
    {
      label: '',
      items: [
        { name: 'Calendar',     path: '/dashboard/calendar',  },
        { name: "Today's Work", path: '/dashboard/notes',     },
      ],
    },
  ];

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleNavClick = (path) => {
    router.push(path);
    setMobileOpen(false);
  };

  return (
    <>
      <style>{`
        .sidebar-aside {
          position: fixed;
          top: 0; left: 0;
          height: 100vh;
          width: ${collapsed ? '78px' : '250px'};
          background: linear-gradient(180deg, #fff8e8 0%, #ffeac0 100%);
          border-right: 2px solid #f0c060;
          box-shadow: 4px 0 24px rgba(180,100,0,0.15);
          z-index: 1000;
          display: flex;
          flex-direction: column;
          transition: width 0.3s ease;
          overflow: hidden;
        }

        .brand-wrap {
          display: flex; align-items: center; gap: 12px;
          padding: 22px 18px;
          background: linear-gradient(135deg, #fff3c4, #ffdf80);
          border-bottom: 2px solid #f0c060;
          min-height: 78px;
          position: relative;
        }
        .brand-logo {
          width: 44px; height: 44px; min-width: 44px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          font-size: 20px; font-weight: 800;
          color: #fff; font-family: Georgia, serif;
          box-shadow: 0 4px 12px rgba(224,123,0,0.4);
          flex-shrink: 0;
        }
        .brand-name {
          font-size: 16px; font-weight: 800;
          color: #5a2800; letter-spacing: 1px;
          font-family: Georgia, serif;
          margin: 0;
        }
        .brand-sub {
          font-size: 10px; color: #a05a00;
          letter-spacing: 2px; text-transform: uppercase;
          font-weight: 700; margin-top: 2px;
        }

        .menu-section {
          flex: 1;
          padding: 18px 12px;
          display: flex; flex-direction: column;
          overflow-y: auto;
        }

        .menu-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .menu-group + .menu-group {
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1.5px solid #f0c060;
          position: relative;
        }
        .menu-group + .menu-group::before {
          content: '';
          position: absolute;
          top: -2px; left: 20%; right: 20%;
          height: 2.5px;
          background: linear-gradient(90deg, transparent, #e07b00, transparent);
          border-radius: 2px;
        }

        .menu-label {
          font-size: 10px; font-weight: 800;
          color: #c0832e;
          letter-spacing: 2.5px; text-transform: uppercase;
          padding: 4px 12px 8px;
          font-family: Georgia, serif;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .menu-label::after {
          content: '';
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, #f0c060, transparent);
          margin-left: 4px;
        }

        .sidebar-nav-item {
          display: flex; align-items: center;
          gap: 14px;
          padding: 12px 14px;
          border-radius: 11px;
          cursor: pointer;
          font-size: 14px;
          font-family: Georgia, serif;
          transition: all 0.2s;
          white-space: nowrap;
          color: #6a3a00;
          font-weight: 600;
          position: relative;
        }
        .sidebar-nav-item:hover {
          background: #fff3c4;
          color: #3a2000;
          transform: translateX(2px);
        }
        .sidebar-nav-item.active {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
          font-weight: 700;
          box-shadow: 0 4px 14px rgba(224,123,0,0.4);
          transform: translateX(2px);
        }
        .sidebar-nav-item .nav-icon {
          font-size: 19px;
          min-width: 24px;
          text-align: center;
          flex-shrink: 0;
        }
        .sidebar-nav-item .nav-text {
          flex: 1;
          letter-spacing: 0.3px;
        }
        .nav-badge {
          font-size: 9px;
          background: #fff;
          color: #e07b00;
          border-radius: 10px;
          padding: 2px 8px;
          font-weight: 800;
          letter-spacing: 0.8px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.12);
        }
        .sidebar-nav-item:not(.active) .nav-badge {
          background: linear-gradient(135deg, #e07b00, #f5a623);
          color: #fff;
        }

        .logout-wrap {
          padding: 14px 12px;
          border-top: 2px solid #f0c060;
          background: #fff3c4;
        }
        .sidebar-logout-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 11px;
          cursor: pointer;
          background: linear-gradient(135deg, #fff0f0, #ffe0e0);
          border: 2px solid #e74c3c;
          color: #c0392b;
          font-size: 14px;
          font-family: Georgia, serif;
          font-weight: 800;
          width: 100%;
          letter-spacing: 0.8px;
          transition: all 0.25s;
          text-transform: uppercase;
        }
        .sidebar-logout-btn:hover {
          background: linear-gradient(135deg, #c0392b, #e74c3c);
          color: #fff;
          border-color: #8d0404;
          box-shadow: 0 6px 16px rgba(179, 9, 3, 0.4);
          transform: translateY(-2px);
        }

        .sidebar-toggle-btn {
          position: absolute;
          top: 26px; right: -13px;
          width: 26px; height: 26px;
          background: linear-gradient(135deg, #e07b00, #f5a623);
          border: 2.5px solid #fff;
          border-radius: 50%;
          color: #fff; font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          z-index: 10;
          box-shadow: 0 4px 12px rgba(224,123,0,0.5);
          transition: all 0.2s;
        }
        .sidebar-toggle-btn:hover {
          background: linear-gradient(135deg, #c86d00, #e09010);
          transform: scale(1.15);
        }

        .sidebar-overlay {
          display: none;
          position: fixed; inset: 0;
          background: rgba(60,30,0,0.45);
          z-index: 999;
          backdrop-filter: blur(3px);
        }

        .menu-section::-webkit-scrollbar { width: 4px; }
        .menu-section::-webkit-scrollbar-thumb {
          background: #e07b00;
          border-radius: 4px;
        }

        @media (max-width: 768px) {
          .sidebar-aside {
            width: 270px !important;
            transform: ${mobileOpen ? 'translateX(0)' : 'translateX(-100%)'} !important;
            transition: transform 0.3s ease !important;
            box-shadow: 6px 0 32px rgba(180,100,0,0.3);
          }
          .sidebar-overlay {
            display: ${mobileOpen ? 'block' : 'none'};
          }
          .sidebar-toggle-btn { display: none; }
        }
      `}</style>

      <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />

      <aside className="sidebar-aside">

        <button
          className="sidebar-toggle-btn"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? '›' : '‹'}
        </button>

        <div className="brand-wrap">
          <div className="brand-logo">K</div>
          {!collapsed && (
            <div style={{ overflow: 'hidden' }}>
              <div className="brand-name">Kalakruthi</div>
              <div className="brand-sub">CMR Studio</div>
            </div>
          )}
        </div>

        <nav className="menu-section">
          {menuGroups.map((group) => (
            <div key={group.label} className="menu-group">

              {!collapsed && (
                <div className="menu-label">{group.label}</div>
              )}

              {group.items.map((item) => {
                const isActive = pathname === item.path ||
                  (item.path !== '/dashboard' && pathname.startsWith(item.path));
                return (
                  <div
                    key={item.path}
                    className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavClick(item.path)}
                    title={collapsed ? item.name : ''}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="nav-text">{item.name}</span>
                        {item.isNew && (
                          <span className="nav-badge">NEW</span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="logout-wrap">
          <button
            className="sidebar-logout-btn"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : ''}
          >
            <span>🚪</span>
            {!collapsed && <span>Logout</span>}
          </button>
        </div>

      </aside>
    </>
  );
}
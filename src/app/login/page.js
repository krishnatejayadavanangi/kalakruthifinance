'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');
  const router = useRouter();

  useEffect(() => {
    const savedUsername = localStorage.getItem('kalakruthi_username');
    const savedRemember = localStorage.getItem('kalakruthi_remember');
    if (savedUsername && savedRemember === 'true') {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, []);

  const handleDemoFill = () => {
    setUsername('admin');
    setPassword('admin123');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        if (rememberMe) {
          localStorage.setItem('kalakruthi_username', username);
          localStorage.setItem('kalakruthi_remember', 'true');
        } else {
          localStorage.removeItem('kalakruthi_username');
          localStorage.removeItem('kalakruthi_remember');
        }
        router.push('/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
  };

  const inputStyle = (name) => ({
    width: '100%',
    padding: '12px 14px',
    border: `1.5px solid ${focused === name ? '#F77F00' : '#2a2a2a'}`,
    borderRadius: '8px',
    fontSize: '15px',
    color: '#1a1a1a',
    backgroundColor: '#e8f5e9',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border 0.2s',
  });

  return (
    <div style={{
      minHeight: '100vh',
      // Soft pastel light version of your 3 colors
      background: 'linear-gradient(135deg, #FADADD 0%, #FFD9A8 50%, #FFFDE0 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Georgia, serif',
      padding: '20px',
    }}>
      <div style={{
        backgroundColor: '#FFFDF8',
        borderRadius: '16px',
        padding: '48px 40px',
        width: '100%',
        maxWidth: '420px',
        border: '2px solid #F77F00',
        position: 'relative',
        overflow: 'hidden',
      }}>

        {/* Top color bar */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          height: '5px',
          background: 'linear-gradient(90deg, #D62828, #F77F00, #FFEF91)',
        }} />

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #D62828, #F77F00)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
            fontSize: '28px',
            border: '3px solid #FFEF91',
          }}>📷</div>

          <h1 style={{
            fontSize: '26px',
            fontWeight: '700',
            color: '#1a1a1a',
            letterSpacing: '6px',
            textTransform: 'uppercase',
            margin: '0 0 4px',
            fontFamily: 'Georgia, serif',
          }}>Kalakruthi</h1>

          <p style={{
            fontSize: '10px',
            color: '#F77F00',
            letterSpacing: '5px',
            textTransform: 'uppercase',
            margin: 0,
            fontWeight: '600',
          }}>CMR Studio</p>
        </div>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <div style={{ flex: 1, height: '1.5px', background: 'linear-gradient(90deg, #FFEF91, #F77F00)' }} />
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#D62828' }} />
          <div style={{ flex: 1, height: '1.5px', background: 'linear-gradient(90deg, #F77F00, #FFEF91)' }} />
        </div>

        {/* Error */}
        {error && (
          <div style={{
            backgroundColor: '#fff0f0',
            border: '1px solid #D62828',
            color: '#D62828',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            textAlign: 'center',
            marginBottom: '20px',
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} autoComplete="on">

          {/* Username */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{
              display: 'block',
              fontSize: '10px',
              fontWeight: '700',
              letterSpacing: '2.5px',
              textTransform: 'uppercase',
              color: '#D62828',
              marginBottom: '7px',
            }}>Username</label>
            <input
              id="username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onFocus={() => setFocused('username')}
              onBlur={() => setFocused('')}
              placeholder="Enter your username"
              autoComplete="username"
              required
              style={inputStyle('username')}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{
              display: 'block',
              fontSize: '10px',
              fontWeight: '700',
              letterSpacing: '2.5px',
              textTransform: 'uppercase',
              color: '#D62828',
              marginBottom: '7px',
            }}>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused('')}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                style={{ ...inputStyle('password'), paddingRight: '42px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '16px',
                  color: '#F77F00',
                  padding: 0,
                }}
              >{showPassword ? '🙈' : '👁️'}</button>
            </div>
          </div>

          {/* Remember Me */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
            <input
              type="checkbox"
              id="remember"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: '15px', height: '15px', accentColor: '#D62828', cursor: 'pointer' }}
            />
            <label htmlFor="remember" style={{ fontSize: '13px', color: '#555', cursor: 'pointer' }}>
              Remember me
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: loading ? '#ccc' : 'linear-gradient(135deg, #D62828 0%, #F77F00 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              letterSpacing: '3.5px',
              textTransform: 'uppercase',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'Georgia, serif',
              marginBottom: '16px',
              transition: 'opacity 0.2s',
              boxShadow: loading ? 'none' : '0 4px 14px rgba(214,40,40,0.2)',
            }}
          >{loading ? 'Authenticating...' : 'Enter Studio'}</button>

          {/* Demo */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFBE6',
            border: '1.5px dashed #F77F00',
            borderRadius: '8px',
            padding: '10px 14px',
          }}>
            <span style={{ fontSize: '12px', color: '#D62828', fontFamily: 'monospace', fontWeight: '700' }}>
              admin / admin123
            </span>
            <button
              type="button"
              onClick={handleDemoFill}
              style={{
                padding: '5px 12px',
                backgroundColor: '#fff',
                color: '#F77F00',
                border: '1.5px solid #F77F00',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >Fill</button>
          </div>

        </form>
      </div>
    </div>
  );
}
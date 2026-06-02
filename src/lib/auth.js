import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'kalakruthi_cmr_super_secret_key_2024';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

export function getTokenFromRequest(request) {
  const cookieHeader = request.headers.get('cookie') || '';
  const cookies = Object.fromEntries(
    cookieHeader.split('; ').filter(Boolean).map(c => {
      const [key, ...val] = c.split('=');
      return [key, val.join('=')];
    })
  );
  return cookies.token || null;
}
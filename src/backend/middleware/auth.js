const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'lf_token';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET;
  }
  if (!globalThis.__layerforgeJwtSecret) {
    globalThis.__layerforgeJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__layerforgeJwtSecret;
}

function signAuthToken(customer) {
  return jwt.sign(
    {
      sub: String(customer._id),
      username: customer.username,
      email: customer.email,
    },
    getJwtSecret(),
    { expiresIn: TOKEN_TTL_SECONDS }
  );
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

function extractToken(req) {
  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  return null;
}

function setAuthCookie(res, customer, req) {
  const token = signAuthToken(customer);
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isHttps = forwardedProto === 'https' || req.secure;

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: Boolean(isHttps),
    path: '/',
    maxAge: TOKEN_TTL_SECONDS * 1000,
  });
  return token;
}

function clearAuthCookie(res, req) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isHttps = forwardedProto === 'https' || req.secure;

  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: Boolean(isHttps),
    path: '/',
  });
}

function verifyCsrfOrigin(req, res, next) {
  const method = req.method?.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return next();
  }
  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host) {
    return next();
  }
  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      return res.status(403).json({ message: 'Forbidden origin' });
    }
  } catch {
    return res.status(403).json({ message: 'Invalid origin' });
  }
  return next();
}

function sanitizeCustomer(customer) {
  if (!customer) return null;
  return {
    _id: String(customer._id),
    username: customer.username,
    email: customer.email,
    address: customer.address,
    createdAt: customer.createdAt,
  };
}

function createAuthMiddleware(repository) {
  async function requireAuth(req, res, next) {
    try {
      const token = extractToken(req);
      const payload = verifyAuthToken(token);
      if (!payload || !payload.sub) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      const customer = await repository.findCustomerById(payload.sub);
      if (!customer) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      req.customer = customer;
      return next();
    } catch (err) {
      return next(err);
    }
  }

  async function optionalAuth(req, _res, next) {
    try {
      const token = extractToken(req);
      const payload = verifyAuthToken(token);
      if (payload && payload.sub) {
        req.customer = await repository.findCustomerById(payload.sub);
      }
    } catch {
      req.customer = null;
    }
    return next();
  }

  return { requireAuth, optionalAuth };
}

module.exports = {
  COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
  verifyCsrfOrigin,
  sanitizeCustomer,
  createAuthMiddleware,
};

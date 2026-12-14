const express = require('express');
const { setAuthCookie, clearAuthCookie, sanitizeCustomer } = require('../middleware/auth');

function createCustomerRouter(repository, authMiddleware) {
  const router = express.Router();

  router.post('/register', async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';

      if (!username || !email || !password || password.length < 6) {
        return res.status(400).json({
          message: 'Username, valid email, and password (min 6 characters) are required.',
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: 'Invalid email address.' });
      }

      const existing = await repository.findCustomerByEmailOrUsername({ email, username });
      if (existing && existing.length > 0) {
        return res.status(409).json({
          message: 'An account with this email or username already exists.',
        });
      }

      const newCustomer = await repository.createCustomer({
        username: username.slice(0, 60),
        email,
        password,
        address: address.slice(0, 300),
      });

      setAuthCookie(res, newCustomer, req);
      return res.status(201).json({
        message: 'Registration successful',
        data: sanitizeCustomer(newCustomer),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if ((!email && !username) || !password) {
        return res.status(400).json({ message: 'Email/username and password are required.' });
      }

      const candidates = await repository.findCustomerByEmailOrUsername({ email, username });
      const customer = (candidates || []).find((c) => {
        if (email && c.email.toLowerCase() === email) {
          if (username && c.username.toLowerCase() !== username.toLowerCase()) return false;
          return true;
        }
        if (!email && username && c.username.toLowerCase() === username.toLowerCase()) {
          return true;
        }
        return false;
      });

      const valid = await repository.verifyCustomerPassword(customer, password);
      if (!customer || !valid) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }

      setAuthCookie(res, customer, req);
      return res.status(200).json({
        message: 'Login successful',
        data: sanitizeCustomer(customer),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (req, res) => {
    clearAuthCookie(res, req);
    return res.status(200).json({ message: 'Logged out successfully' });
  });

  router.get('/me', authMiddleware.requireAuth, (req, res) => {
    return res.status(200).json(sanitizeCustomer(req.customer));
  });

  router.get('/orderHistory', authMiddleware.requireAuth, async (req, res, next) => {
    try {
      const orderHistory = await repository.getOrdersByCustomer(req.customer._id);
      return res.status(200).json({ data: { orderHistory } });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCustomerRouter;

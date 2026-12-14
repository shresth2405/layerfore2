const express = require('express');
const { sendConsultationNotification } = require('../config/mailer');

function createMailRouter(repository, authMiddleware) {
  const router = express.Router();

  const handleSendMail = async (req, res, next) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

      if (!name || !email || !message) {
        return res.status(400).json({
          message: 'Name, email, and project details are required.',
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: 'Invalid email address.' });
      }

      const consultation = await repository.createConsultationRecord({
        customerId: req.customer?._id || null,
        name: name.slice(0, 100),
        email,
        message: message.slice(0, 4000),
      });

      let deliveryResult;
      try {
        deliveryResult = await sendConsultationNotification({
          name: consultation.name,
          email: consultation.email,
          message: consultation.message,
          consultationId: consultation._id,
        });
      } catch (mailErr) {
        console.warn('Nodemailer delivery error:', mailErr?.message || mailErr);
        return res.status(502).json({
          message: 'Unable to send email via SMTP. Please verify your SMTP settings.',
        });
      }

      return res.status(201).json({
        message: 'Consultation request submitted successfully.',
        deliveryMode: deliveryResult.deliveryMode,
        data: consultation,
      });
    } catch (err) {
      return next(err);
    }
  };

  router.post('/send', authMiddleware.optionalAuth, handleSendMail);
  router.post('/contact', authMiddleware.optionalAuth, handleSendMail);

  return router;
}

module.exports = createMailRouter;

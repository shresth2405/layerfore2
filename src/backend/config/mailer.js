const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || '';
  const service = process.env.SMTP_SERVICE?.trim() || '';
  const user = process.env.SMTP_USER?.trim() || process.env.EMAIL_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || process.env.EMAIL_PASS?.trim() || '';
  const port = Number(process.env.SMTP_PORT || 587);

  return { host, service, user, pass, port };
}

function isSmtpConfigured() {
  const { host, service, user, pass } = getSmtpConfig();
  if (!user || !pass) return false;
  return Boolean(host || service || user.toLowerCase().endsWith('@gmail.com'));
}

function getTransporter() {
  if (isSmtpConfigured()) {
    const { host, service, user, pass, port } = getSmtpConfig();
    if (host) {
      return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    }
    return nodemailer.createTransport({
      service: service || 'gmail',
      auth: { user, pass },
    });
  }

  return nodemailer.createTransport({ jsonTransport: true });
}

async function sendConsultationNotification({ name, email, message, consultationId }) {
  const transporter = getTransporter();
  const { user } = getSmtpConfig();
  const from = process.env.SMTP_FROM?.trim() || user || 'no-reply@layerforge.local';
  const to = process.env.SMTP_TO?.trim() || user || 'sales@layerforge.com';
  const refCode = String(consultationId || '').slice(-6) || 'NEW';

  const info = await transporter.sendMail({
    from,
    to,
    replyTo: email,
    subject: `LayerForge Contact & Consultation #${refCode} from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\nReference: #${refCode}\n\nMessage:\n${message}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
        <h2 style="margin-bottom: 12px;">New LayerForge Contact Request (#${escapeHtml(refCode)})</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Project Details:</strong></p>
        <pre style="white-space: pre-wrap; background: #f3f4f6; padding: 12px; border-radius: 8px;">${escapeHtml(message)}</pre>
      </div>
    `.trim(),
  });

  return {
    deliveryMode: isSmtpConfigured() ? 'smtp' : 'local',
    info,
  };
}

module.exports = {
  isSmtpConfigured,
  getTransporter,
  sendConsultationNotification,
};

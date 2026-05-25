// Vercel Serverless Function: POST /api/send-message
// Sends Gmail SMTP message using Nodemailer.

const nodemailer = require('nodemailer');

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function formatDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { name, email, message } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Invalid name.' });
    }

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email.' });
    }

    if (!message || typeof message !== 'string' || message.trim().length < 5) {
      return res.status(400).json({ error: 'Invalid message.' });
    }

    const EMAIL_USER = process.env.EMAIL_USER;
    const EMAIL_PASS = process.env.EMAIL_PASS;
    const CONTACT_TO = process.env.CONTACT_TO;

    if (!EMAIL_USER || !EMAIL_PASS || !CONTACT_TO) {
      console.warn('[WARN] Missing EMAIL_USER/EMAIL_PASS/CONTACT_TO in environment. Email sending will fail.');
      return res.status(500).json({ error: 'Email service not configured.' });
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS
      }
    });

    const senderName = name.trim();
    const senderEmail = email.trim();
    const userMessage = message.trim();
    const sentAt = formatDateTime(new Date());

    const mailOptions = {
      from: `"Portfolio Contact" <${EMAIL_USER}>`,
      to: CONTACT_TO,
      subject: `Portfolio contact message from ${senderName}`,
      text:
        `Sender Name: ${senderName}\n` +
        `Sender Email: ${senderEmail}\n` +
        `User Message: ${userMessage}\n\n` +
        `Date & Time: ${sentAt}`
    };

    const info = await transporter.sendMail(mailOptions);

    return res.status(200).json({ ok: true, messageId: info?.messageId || null });
  } catch (err) {
    console.error('[ERROR] /api/send-message failed:', {
      message: err?.message || String(err),
      name: err?.name,
      code: err?.code,
      response: err?.response,
      stack: err?.stack
    });

    return res.status(500).json({ error: 'Failed to send message.' });
  }
};


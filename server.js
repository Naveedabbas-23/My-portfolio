/*
  Portfolio Contact Backend
  - POST /send-message
  - Uses Nodemailer + Gmail SMTP

  Security notes:
  - Store EMAIL_PASS in .env (App Password recommended).
  - Do not log credentials.
*/

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');

dotenv.config();

const app = express();

const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const CONTACT_TO = process.env.CONTACT_TO;

if (!EMAIL_USER || !EMAIL_PASS || !CONTACT_TO) {
  console.warn('[WARN] Missing EMAIL_USER/EMAIL_PASS/CONTACT_TO in environment. Email sending will fail.');
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true }));
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname)));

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

app.post('/send-message', async (req, res) => {
  try {
    const { name, email, message } = req.body || {};

    // Basic anti-abuse / sanity checks
    if (!req.get('content-type')?.includes('application/json')) {
      return res.status(415).json({ error: 'Expected application/json.' });
    }


    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Invalid name.' });
    }

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email.' });
    }

    if (!message || typeof message !== 'string' || message.trim().length < 5) {
      return res.status(400).json({ error: 'Invalid message.' });
    }

    const senderName = name.trim();
    const senderEmail = email.trim();
    const userMessage = message.trim();
    const sentAt = formatDateTime(new Date());

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS
      }
    });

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

    // Only respond success after nodemailer confirms sendMail completed
    // (Gmail may still delay delivery, but this guarantees SMTP acceptance.)
    return res.status(200).json({ ok: true, messageId: info?.messageId || null });
  } catch (err) {
    // Print full error details for debugging (without leaking credentials)
    console.error('[ERROR] send-message failed:', {
      message: err?.message || String(err),
      name: err?.name,
      code: err?.code,
      response: err?.response,
      stack: err?.stack
    });

    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Portfolio contact backend listening on port ${PORT}`);
});



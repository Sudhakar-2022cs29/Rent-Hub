const nodemailer = require('nodemailer');

// Sends an email via SMTP if configured; otherwise logs it to the console so
// the password-reset flow still works end-to-end in local development.
const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.SMTP_HOST) {
    console.log(`\n[sendEmail] SMTP not configured — logging email instead:\nTo: ${to}\nSubject: ${subject}\n${html}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
};

module.exports = sendEmail;

const nodemailer = require('nodemailer');
const path = require('path');
const { log } = require('./db');

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD // App Password, never the real Gmail password
    }
  });
}

function fillTemplate(str, lead) {
  return str
    .replace(/{{name}}/g, lead.name || 'there')
    .replace(/{{company}}/g, lead.company || 'your business')
    .replace(/{{sector}}/g, lead.sector || 'your industry');
}

async function sendEmail(lead, templates, quoteFilePath) {
  const transporter = getTransporter();
  const subject = fillTemplate(templates.email_subject, lead);
  const body = fillTemplate(templates.email_body, lead);

  const mailOptions = {
    from: `"${process.env.EMAIL_FROM_NAME || 'VisionScale'}" <${process.env.EMAIL_USER}>`,
    to: lead.email,
    subject,
    text: body
  };

  if (quoteFilePath) {
    mailOptions.attachments = [{ filename: path.basename(quoteFilePath), path: quoteFilePath }];
  }

  try {
    await transporter.sendMail(mailOptions);
    log(`📧 Email sent to ${lead.email} (${lead.company || ''})`);
    return { success: true };
  } catch (err) {
    log(`❌ Email FAILED to ${lead.email}: ${err.message}`);
    return { success: false, error: err.message };
  }
}

module.exports = { sendEmail, fillTemplate };

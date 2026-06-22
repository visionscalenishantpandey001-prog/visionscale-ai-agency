const { db, log } = require('../db');
const { sendEmail } = require('../email');
const { sendWhatsApp } = require('../whatsapp');
const { updateLeadStatus } = require('./leadgen');
const path = require('path');

async function runFollowUps() {
  const settings = db.get('settings').value();
  const followupDays = settings.followup_days || 3;
  const cutoff = Date.now() - followupDays * 24 * 60 * 60 * 1000;

  const candidates = db.get('leads').value().filter(l =>
    l.status === 'contacted' &&
    l.lastContactedAt &&
    new Date(l.lastContactedAt).getTime() < cutoff
  );

  const templates = {
    email_subject: 'Following up — ' + (db.get('templates.email_subject').value() || ''),
    email_body: db.get('templates.followup_body').value(),
    whatsapp_body: db.get('templates.followup_body').value()
  };

  const quoteFilePath = settings.quote_file
    ? path.join(__dirname, '..', '..', 'uploads', settings.quote_file)
    : null;

  let count = 0;
  for (const lead of candidates) {
    if (lead.email) await sendEmail(lead, templates, null);
    if (lead.whatsapp) {
      await sendWhatsApp(lead, templates, null);
      await new Promise(r => setTimeout(r, 4000));
    }
    updateLeadStatus(lead.id, 'followed_up', 'Auto follow-up sent');
    count++;
  }

  log(`🔁 Follow-up agent: nudged ${count} lead(s)`);
  return { followedUp: count };
}

module.exports = { runFollowUps };

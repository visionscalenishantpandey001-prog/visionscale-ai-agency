const { db, log } = require('../db');
const { sendEmail } = require('../email');
const { sendWhatsApp } = require('../whatsapp');
const { updateLeadStatus } = require('./leadgen');
const path = require('path');

async function runOutreachBatch() {
  const settings = db.get('settings').value();
  const templates = db.get('templates').value();
  const leads = db.get('leads').value().filter(l => l.status === 'new');
  const limit = settings.daily_send_limit || 30;
  const batch = leads.slice(0, limit);

  const quoteFilePath = settings.quote_file
    ? path.join(__dirname, '..', '..', 'uploads', settings.quote_file)
    : null;

  let sentCount = 0;
  for (const lead of batch) {
    let emailResult = { success: false };
    let waResult = { success: false };

    if (lead.email) {
      emailResult = await sendEmail(lead, templates, quoteFilePath);
    }
    if (lead.whatsapp) {
      waResult = await sendWhatsApp(lead, templates, quoteFilePath);
      // small delay to avoid WhatsApp rate-flagging
      await new Promise(r => setTimeout(r, 4000));
    }

    if (emailResult.success || waResult.success) {
      updateLeadStatus(lead.id, 'contacted', `Outreach sent — email:${emailResult.success}, whatsapp:${waResult.success}`);
      sentCount++;
    }
  }

  log(`🚀 Outreach batch complete: ${sentCount}/${batch.length} leads contacted`);
  return { sent: sentCount, total: batch.length };
}

module.exports = { runOutreachBatch };

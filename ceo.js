const { db, log } = require('../db');

function getDailySummary() {
  const leads = db.get('leads').value();
  const summary = {
    totalLeads: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    followedUp: leads.filter(l => l.status === 'followed_up').length,
    replied: leads.filter(l => l.status === 'replied').length,
    won: leads.filter(l => l.status === 'won').length,
    activeSector: db.get('settings.active_sector').value(),
    recentActivity: db.get('activity_log').value().slice(-15).reverse()
  };
  return summary;
}

module.exports = { getDailySummary };

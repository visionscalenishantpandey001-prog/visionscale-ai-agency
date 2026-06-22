const { db, log } = require('../db');
const { v4: uuidv4 } = require('uuid');

function addLead({ name, company, email, whatsapp, sector }) {
  const lead = {
    id: uuidv4(),
    name, company, email, whatsapp,
    sector: sector || db.get('settings.active_sector').value(),
    status: 'new', // new -> contacted -> followed_up -> replied -> won/lost
    createdAt: new Date().toISOString(),
    lastContactedAt: null,
    history: []
  };
  db.get('leads').push(lead).write();
  log(`➕ New lead added: ${company || name} (${lead.sector})`);
  return lead;
}

function bulkAddLeads(leadsArray) {
  return leadsArray.map(addLead);
}

function getLeads(filterSector) {
  const leads = db.get('leads').value();
  return filterSector ? leads.filter(l => l.sector === filterSector) : leads;
}

function updateLeadStatus(id, status, note) {
  db.get('leads').find({ id }).assign({
    status,
    lastContactedAt: new Date().toISOString()
  }).write();
  if (note) {
    db.get('leads').find({ id }).get('history').push({ time: new Date().toISOString(), note }).write();
  }
}

function deleteLead(id) {
  db.get('leads').remove({ id }).write();
}

function setActiveSector(sector) {
  db.set('settings.active_sector', sector).write();
  log(`🎯 Active sector switched to: ${sector}`);
}

function addSector(sector) {
  const sectors = db.get('sectors').value();
  if (!sectors.includes(sector)) {
    db.get('sectors').push(sector).write();
    log(`📂 New sector added: ${sector}`);
  }
}

function removeSector(sector) {
  db.set('sectors', db.get('sectors').value().filter(s => s !== sector)).write();
}

module.exports = { addLead, bulkAddLeads, getLeads, updateLeadStatus, deleteLead, setActiveSector, addSector, removeSector };

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const multer = require('multer');
const cron = require('node-cron');
const path = require('path');

const { db, log } = require('./src/db');
const { initWhatsApp, getStatus } = require('./src/whatsapp');
const { getCompanyOfferings } = require('./src/siteScraper');
const leadgen = require('./src/agents/leadgen');
const { runOutreachBatch } = require('./src/agents/outreach');
const { runFollowUps } = require('./src/agents/followup');
const { getDailySummary } = require('./src/agents/ceo');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const upload = multer({ dest: path.join(__dirname, 'uploads') });

// ---------- WhatsApp init (QR shown on dashboard) ----------
initWhatsApp(io);

// ---------- Routes: CEO summary ----------
app.get('/api/summary', (req, res) => res.json(getDailySummary()));
app.get('/api/whatsapp-status', (req, res) => res.json(getStatus()));

// ---------- Routes: Sectors ----------
app.get('/api/sectors', (req, res) => res.json(db.get('sectors').value()));
app.post('/api/sectors', (req, res) => {
  leadgen.addSector(req.body.sector);
  res.json(db.get('sectors').value());
});
app.delete('/api/sectors/:sector', (req, res) => {
  leadgen.removeSector(req.params.sector);
  res.json(db.get('sectors').value());
});
app.post('/api/active-sector', (req, res) => {
  leadgen.setActiveSector(req.body.sector);
  res.json({ activeSector: req.body.sector });
});

// ---------- Routes: Leads ----------
app.get('/api/leads', (req, res) => res.json(leadgen.getLeads(req.query.sector)));
app.post('/api/leads', (req, res) => res.json(leadgen.addLead(req.body)));
app.post('/api/leads/bulk', (req, res) => res.json(leadgen.bulkAddLeads(req.body.leads)));
app.patch('/api/leads/:id', (req, res) => {
  leadgen.updateLeadStatus(req.params.id, req.body.status, req.body.note);
  res.json({ ok: true });
});
app.delete('/api/leads/:id', (req, res) => {
  leadgen.deleteLead(req.params.id);
  res.json({ ok: true });
});

// ---------- Routes: Templates ----------
app.get('/api/templates', (req, res) => res.json(db.get('templates').value()));
app.post('/api/templates', (req, res) => {
  db.set('templates', { ...db.get('templates').value(), ...req.body }).write();
  res.json(db.get('templates').value());
});

// ---------- Routes: Quote file upload (PDF/PPT) ----------
app.post('/api/upload-quote', upload.single('quote'), (req, res) => {
  db.set('settings.quote_file', req.file.filename).write();
  log(`📎 Quote file uploaded: ${req.file.originalname}`);
  res.json({ ok: true, file: req.file.filename });
});

// ---------- Routes: Settings ----------
app.get('/api/settings', (req, res) => res.json(db.get('settings').value()));
app.post('/api/settings', (req, res) => {
  db.set('settings', { ...db.get('settings').value(), ...req.body }).write();
  res.json(db.get('settings').value());
});

// ---------- Routes: Website offerings scrape ----------
app.get('/api/offerings', async (req, res) => {
  const url = req.query.url || process.env.WEBSITE_URL;
  const data = await getCompanyOfferings(url);
  res.json(data);
});

// ---------- Routes: Trigger agents manually ----------
app.post('/api/run-outreach', async (req, res) => {
  const result = await runOutreachBatch();
  res.json(result);
});
app.post('/api/run-followups', async (req, res) => {
  const result = await runFollowUps();
  res.json(result);
});

// ---------- Cron: auto follow-ups every day at 10am ----------
cron.schedule('0 10 * * *', async () => {
  log('⏰ Scheduled follow-up run triggered');
  await runFollowUps();
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`VisionScale AI Agency running on port ${PORT}`));

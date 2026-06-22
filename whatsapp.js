const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const { log } = require('./db');

let client = null;
let latestQR = null;
let isReady = false;
let ioRef = null;

function fillTemplate(str, lead) {
  return str
    .replace(/{{name}}/g, lead.name || 'there')
    .replace(/{{company}}/g, lead.company || 'your business')
    .replace(/{{sector}}/g, lead.sector || 'your industry');
}

function initWhatsApp(io) {
  ioRef = io;
  client = new Client({
    authStrategy: new LocalAuth({ dataPath: './data/wwebjs_auth' }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    }
  });

  client.on('qr', async (qr) => {
    latestQR = await qrcode.toDataURL(qr);
    isReady = false;
    if (ioRef) ioRef.emit('whatsapp_qr', latestQR);
    log('📱 WhatsApp QR code generated — waiting for scan');
  });

  client.on('ready', () => {
    isReady = true;
    latestQR = null;
    if (ioRef) ioRef.emit('whatsapp_status', { ready: true });
    log('✅ WhatsApp connected and ready');
  });

  client.on('disconnected', () => {
    isReady = false;
    if (ioRef) ioRef.emit('whatsapp_status', { ready: false });
    log('⚠️ WhatsApp disconnected');
  });

  client.initialize();
}

function getStatus() {
  return { ready: isReady, qr: latestQR };
}

async function sendWhatsApp(lead, templates, quoteFilePath) {
  if (!isReady) return { success: false, error: 'WhatsApp not connected. Scan QR code first.' };
  if (!lead.whatsapp) return { success: false, error: 'No WhatsApp number for this lead.' };

  try {
    // Normalize number: digits only + country code, e.g. 91XXXXXXXXXX
    const number = lead.whatsapp.replace(/[^0-9]/g, '');
    const chatId = `${number}@c.us`;
    const message = fillTemplate(templates.whatsapp_body, lead);

    await client.sendMessage(chatId, message);

    if (quoteFilePath) {
      const media = MessageMedia.fromFilePath(quoteFilePath);
      await client.sendMessage(chatId, media);
    }

    log(`💬 WhatsApp sent to ${lead.whatsapp} (${lead.company || ''})`);
    return { success: true };
  } catch (err) {
    log(`❌ WhatsApp FAILED to ${lead.whatsapp}: ${err.message}`);
    return { success: false, error: err.message };
  }
}

module.exports = { initWhatsApp, getStatus, sendWhatsApp };

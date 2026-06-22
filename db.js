const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');

const adapter = new FileSync(path.join(__dirname, '..', 'data', 'db.json'));
const db = low(adapter);

db.defaults({
  sectors: ['Restaurants', 'Real Estate', 'E-commerce', 'Healthcare Clinics', 'Education/Coaching'],
  leads: [],
  templates: {
    email_subject: 'Grow {{company}}\'s revenue with Digital Marketing — VisionScale',
    email_body: `Hi {{name}},

I came across {{company}} and noticed an opportunity to grow your online presence and bring in more customers through targeted digital marketing.

At VisionScale, we help businesses in the {{sector}} space with:
- Performance-driven Meta & Google Ads
- SEO & content strategy
- Social media management
- Conversion-focused websites/landing pages

I've attached our quote/proposal for your review. Happy to hop on a quick call this week if you're open to it.

Best Regards,
Nishant Pandey
Co-founder, VisionScale
www.visionscale.in`,
    whatsapp_body: `Hi {{name}}, this is Nishant from VisionScale 👋

We help {{sector}} businesses like {{company}} get more customers through digital marketing (Ads, SEO, Social Media).

I'd love to share a quick proposal — would you be open to a short call this week?

- Nishant Pandey, Co-founder, VisionScale (www.visionscale.in)`,
    followup_body: `Hi {{name}}, just following up on my earlier message about helping {{company}} grow through digital marketing. Would love to know your thoughts — happy to answer any questions!

Best Regards,
Nishant Pandey
Co-founder, VisionScale`
  },
  settings: {
    quote_file: null, // filename of uploaded PDF/PPT in /uploads
    followup_days: 3,  // auto follow-up after N days of no reply
    daily_send_limit: 30, // safety cap to avoid spam flags
    active_sector: 'Restaurants'
  },
  activity_log: []
}).write();

function log(message) {
  db.get('activity_log').push({ time: new Date().toISOString(), message }).write();
  // keep last 200 only
  const logs = db.get('activity_log').value();
  if (logs.length > 200) db.set('activity_log', logs.slice(-200)).write();
}

module.exports = { db, log };

# VisionScale AI Agency — Multi-Agent Lead Gen & Outreach System

A self-hosted (free) AI agent team for VisionScale:
- **CEO Agent** — dashboard overview, orchestration
- **Lead-Gen Agent** — manage leads by sector (editable anytime)
- **Outreach Agent** — sends personalized Email + WhatsApp with your quote/proposal attached
- **Follow-up Agent** — auto-nudges leads who haven't replied after N days (daily cron at 10am)

---

## 1. What you need (no real passwords, ever)

| Channel | What's needed | How to get it |
|---|---|---|
| Email | Gmail **App Password** | Google Account → Security → 2-Step Verification → App Passwords → generate for "Mail" |
| WhatsApp | QR scan (like WhatsApp Web) | Done inside the app's dashboard — just scan with your phone |

Your real Gmail password and WhatsApp password are **never** entered anywhere.

---

## 2. Local setup

```bash
npm install
cp .env.example .env
# edit .env: add your Gmail address + App Password
npm start
```

Open `http://localhost:3000` → go to **WhatsApp Connect** tab → scan the QR code with your phone (WhatsApp → Linked Devices → Link a Device).

---

## 3. Deploy free (Render.com)

1. Push this folder to a GitHub repo.
2. Go to [render.com](https://render.com) → New → **Web Service** → connect your repo.
3. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. Add Environment Variables (same as your `.env` file) in Render's dashboard.
5. Deploy. Open the live URL → go to WhatsApp Connect tab → scan QR again (sessions don't transfer from local to server).

**Note:** Render's free tier sleeps after 15 min of inactivity, which will disconnect WhatsApp's live session. For an agency that needs 24/7 WhatsApp, consider Render's paid "Starter" tier (~$7/mo) or Railway's free trial credits. Email sending works fine on the free tier regardless (it's not a persistent connection).

---

## 4. Using the dashboard

- **CEO Overview** — live stats + manual "Run Outreach Now" / "Run Follow-ups Now" buttons
- **Leads** — add leads manually (one by one or via `/api/leads/bulk`), filter by sector
- **Sectors** — add/remove/switch target sector anytime (e.g. Restaurants → Real Estate)
- **Message Templates** — edit Email/WhatsApp/Follow-up text, using `{{name}}`, `{{company}}`, `{{sector}}`
- **Quote File** — upload your PDF/PPT proposal; it's auto-attached to every outreach message
- **WhatsApp Connect** — QR scan and live connection status
- **Settings** — follow-up delay (days), daily send limit (safety cap against spam flags)

---

## 5. Important safety notes

- **WhatsApp**: this uses the unofficial WhatsApp Web protocol (`whatsapp-web.js`). It works well at moderate volume, but Meta can ban numbers that send many unsolicited messages quickly. The daily send limit + 4-second delay between sends are built in to reduce risk — don't disable them. Consider using a secondary/business number rather than your primary personal number.
- **Email**: stays well within Gmail's sending limits (~500/day) for the volumes described here.
- This is a tool **you control** — it doesn't send anything unless you click "Run Outreach" or the daily cron fires. You can pause it anytime by stopping the server.

---

## 6. Adding leads in bulk (example)

```bash
curl -X POST http://localhost:3000/api/leads/bulk \
  -H "Content-Type: application/json" \
  -d '{"leads":[
    {"name":"Raj","company":"Spice Garden","email":"raj@spicegarden.com","whatsapp":"919876543210","sector":"Restaurants"},
    {"name":"Priya","company":"Urban Realty","email":"priya@urbanrealty.com","whatsapp":"919812345678","sector":"Real Estate"}
  ]}'
```

---

## File structure
```
visionscale-agent/
├── server.js              # Express app + routes + cron
├── src/
│   ├── db.js               # JSON-file storage (leads, sectors, templates, settings)
│   ├── email.js             # Gmail App Password sender
│   ├── whatsapp.js          # QR-login WhatsApp sender
│   ├── siteScraper.js       # Pulls offerings from visionscale.in
│   └── agents/
│       ├── ceo.js           # Dashboard summary
│       ├── leadgen.js       # Lead + sector management
│       ├── outreach.js      # Initial outreach batch
│       └── followup.js      # Auto follow-up logic
├── public/index.html        # Dashboard UI
├── data/db.json              # Auto-created data store
└── uploads/                 # Quote PDF/PPT + WhatsApp session data
```

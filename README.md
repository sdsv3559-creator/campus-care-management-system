
# Campus Care Demo + Email Notifications

Two parts:
1) **Frontend** (Vite + React + Tailwind) in `campus-care-demo/`
2) **Email server** (Node + Express + Nodemailer) in `server/`

## 1) Start Email Server (Mailtrap recommended)
Create a Mailtrap inbox (free) and copy SMTP creds, then:

```bash
cd server
cp .env.example .env
# edit .env with SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
npm install
npm run dev
```

The server runs at `http://localhost:4000`. Test: GET /health

## 2) Start Frontend
```bash
cd campus-care-demo
npm install
npm run dev
```

Frontend expects the email server at `http://localhost:4000`.
You can change the base via env: `VITE_EMAIL_BASE`.

## Demo Accounts
- Student: aisha@campus.edu / student
- HOD: hod@campus.edu / hod
- Admin: admin@campus.edu / admin

## How Email Works
When Admin clicks **Resolve**, the app:
1. Updates the complaint status & timeline locally.
2. POSTs to `POST /api/notify` with `{ to, subject, html }`.
3. The Node server sends mail via your SMTP (Mailtrap).

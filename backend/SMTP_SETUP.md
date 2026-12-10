# SMTP Email Setup Guide

## Why You're Not Getting Emails

The backend terminal shows:
```
⚠️  SMTP not configured — email not sent.
```

This means your `backend/.env` file is missing SMTP credentials.

---

## Step 1: Add SMTP Variables to `.env`

Open `backend/.env` and add these lines at the bottom:

```env
# SMTP Configuration (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_16_char_app_password
SMTP_FROM=Eventify <your_gmail@gmail.com>
FRONTEND_URL=http://localhost:3000
```

**Important:** Use your REAL Gmail address. Replace `your_gmail@gmail.com` with your actual email.

---

## Step 2: Generate a Gmail App Password

You CANNOT use your regular Gmail password. You must generate an **App Password**:

1. Go to https://myaccount.google.com/
2. Click **Security** in the left sidebar
3. Under **"How you sign in to Google"**, make sure **2-Step Verification is ON**
   - If it's OFF, turn it ON first (required for App Passwords)
4. Search for **"App passwords"** at the top of the Security page
5. Click **App passwords**
6. At the bottom, click **Select app** → choose **Mail**
7. Click **Select device** → choose **Other (Custom name)**
8. Type: `Eventify` and click **Generate**
9. Google will show a **16-character password** like `abcd efgh ijkl mnop`
10. **Copy it immediately** — you can't see it again!

---

## Step 3: Paste the App Password

In your `backend/.env`, replace:
```env
SMTP_PASS=your_16_char_app_password
```

With the 16-character password Google gave you (remove spaces):
```env
SMTP_PASS=abcdefghijklmnop
```

---

## Step 4: Restart the Backend

1. Stop the backend server (Ctrl+C in the backend terminal)
2. Run:
   ```bash
   cd backend
   node server.js
   ```
3. Try registering again — you should receive a real email!

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Invalid login" error | Make sure you used an App Password, not your regular Gmail password |
| "Less secure app access" | Enable 2-Step Verification, then use App Passwords |
| Email goes to spam | Check your spam/junk folder |
| Using non-Gmail provider | Change `SMTP_HOST` (e.g., `smtp.outlook.com`, `smtp.mail.yahoo.com`) |

---

## Alternative: Skip Email for Local Testing

If you just want to test locally without real emails, use the **clickable verification link** that appears in the frontend after signing up. It says:

> "Development mode — click below to verify instantly"

Click that link and your account will be verified without needing any email.

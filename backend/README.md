# gastro-enquiry-backend

Small Express API that receives the enquiry form from **gastroenterologynow.online**. It saves each enquiry to MySQL (in the `leads` table), emails you a notification, and lets you list or export enquiries with an admin key.

| Endpoint | What it does |
|---|---|
| `POST /api/enquiry` | Validates and saves an enquiry (to the `leads` table), then emails `ALERT_EMAIL_TO`. Limited to 10 requests per 15 minutes per IP. A filled-in hidden `website` field (honeypot) is silently discarded. |
| `GET /api/enquiries?key=ADMIN_KEY` | All enquiries as JSON, newest first. Returns 401 without the right key. |
| `GET /api/enquiries/export?key=ADMIN_KEY` | Same data as a downloadable CSV, which opens in Excel. |
| `GET /api/health` | Returns `{ "ok": true }` when the API can reach the database. |

`POST /api/enquiry` expects this JSON body:

```json
{
  "doctor_name": "Dr. Rajesh Kumar",
  "email": "rajesh@example.com",
  "mobile_number": "+91 98765 43210",
  "country": "India",
  "course_programme": "Fellowship in Gastroenterology",
  "highest_qualification": "MBBS",
  "website": ""
}
```

### Promo codes (optional `campaign` field)

Add `"campaign": "christmas_offer_2026"` (up to 64 characters) to the same body, and the API also:

- creates a unique code such as `NEURO-XMAS-7F3K2` and saves it with the campaign on the lead's row,
- returns it: `{ "success": true, "promoCode": "NEURO-XMAS-7F3K2" }`,
- emails the code to the lead. If that email fails, the error is logged and the code is still returned.

Without `campaign` (or if it is blank), nothing changes: no code and no second email.

An existing database needs `db/migrations/001_add_promo_code_and_campaign.sql` **before** this version of `server.js` is deployed:

```bash
mysql -h 127.0.0.1 -u gastro_leads -p gastro_leads < db/migrations/001_add_promo_code_and_campaign.sql
pm2 restart gastro-enquiry-api
```

### Responses

It responds with `{ "success": true }`. If validation fails, it responds with `400 { "success": false, "error": "...", "errors": [...] }`.

---

## 1. Install MySQL on the VPS (Ubuntu/Debian, one time)

Skip this section if MySQL is already installed. Check with `mysql --version`.

```bash
sudo apt update
sudo apt install -y mysql-server
sudo systemctl enable --now mysql
sudo systemctl status mysql --no-pager     # should say "active (running)"
```

Next, run MySQL's security script:

```bash
sudo mysql_secure_installation
```

Suggested answers:

- **VALIDATE PASSWORD component:** `y`, then level `1` (MEDIUM).
- **Remove anonymous users:** `y`.
- **Disallow root login remotely:** `y`.
- **Remove test database:** `y`.
- **Reload privilege tables:** `y`.

On Ubuntu, MySQL's `root` user logs in through `sudo mysql` (socket authentication), so you don't need a root password.

MySQL only listens on `127.0.0.1` by default. Keep it that way; the API runs on the same server, and port 3306 should not be open to the internet.

## 2. Create the database and user

On the VPS:

```bash
sudo mysql
```

Then, in the `mysql>` prompt (use your own strong password):

```sql
CREATE DATABASE gastro_leads CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'gastro_leads'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
CREATE USER 'gastro_leads'@'127.0.0.1' IDENTIFIED BY 'choose-a-strong-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, ALTER ON gastro_leads.* TO 'gastro_leads'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, ALTER ON gastro_leads.* TO 'gastro_leads'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

Create the `leads` table, which stores every enquiry. Run this from the project folder:

```bash
mysql -h 127.0.0.1 -u gastro_leads -p gastro_leads < db/schema.sql
mysql -h 127.0.0.1 -u gastro_leads -p gastro_leads -e "DESCRIBE leads;"
```

You can run `schema.sql` again safely, because it only creates the table if it doesn't already exist.

## 3. Fill in `.env`

All credentials (database, SMTP, admin key) live in `backend/.env`, which `server.js` loads with dotenv. Never put them in `notes.txt`, this README or any other file.

`.env` is in `.gitignore`, so `git pull` does not bring it. **Create it by hand on every machine that runs this project** (your laptop and the VPS), each with its own values. Without it the server stops at startup and lists the missing variables. Run the commands below in the `backend` folder:

```bash
cp .env.example .env
nano .env
```

- **DB_*** are the database name, user and password from step 2. Use `DB_HOST=127.0.0.1` and `DB_PORT=3306`.
- **EMAIL_MODE** is `test` or `live`. With `test`, alerts go to a throwaway [Ethereal](https://ethereal.email) inbox: nothing is delivered, and the log prints a preview link for each email. Use `live` on the server.
- **SMTP_*** are the mailbox that sends the alerts when `EMAIL_MODE=live`. For Hostinger email, use `smtp.hostinger.com`, port `465`, the full mailbox address and its password.
- **ALERT_EMAIL_TO** is where alerts go. Separate several addresses with commas.
- **ALLOWED_ORIGIN** is `https://gastroenterologynow.online`. If your site also loads on `www.`, add that address too, separated by a comma.
- **ADMIN_KEY** is a long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- **PORT** is `4000`, unless something else already uses that port. It must match the Nginx `proxy_pass` port.

## 4. Run locally

```bash
npm install
npm run dev        # restarts automatically when you edit files
```

Test it:

```bash
curl -X POST http://127.0.0.1:4000/api/enquiry -H "Content-Type: application/json" \
  -d '{"doctor_name":"Dr Test","email":"test@example.com","mobile_number":"+91 9876543210","country":"India","course_programme":"Test","highest_qualification":"MBBS"}'
```

Note that CORS only allows browser requests from `ALLOWED_ORIGIN`. To test from a local Vite site, temporarily add `http://localhost:5173` to `ALLOWED_ORIGIN`.

## 5. Run in production with PM2

```bash
npm install --omit=dev
pm2 start server.js --name gastro-enquiry-api
pm2 save                 # remember it across reboots
pm2 startup              # run once; follow the command it prints
```

Useful commands:

```bash
pm2 logs gastro-enquiry-api       # live logs (save/email errors show here)
pm2 restart gastro-enquiry-api    # after changing code or .env
pm2 status
```

The API listens on `127.0.0.1` only. Nginx exposes it publicly over HTTPS (see `deploy/`).

## Viewing enquiries

- JSON: `https://api.gastroenterologynow.online/api/enquiries?key=YOUR_ADMIN_KEY`
- CSV download: `https://api.gastroenterologynow.online/api/enquiries/export?key=YOUR_ADMIN_KEY`

URLs with `?key=` end up in browser history and server logs. Don't share these links. You can also send the key as a header: `curl -H "x-admin-key: YOUR_ADMIN_KEY" .../api/enquiries/export -o enquiries.csv`.

## Reusing for other specialty sites

Each row has a `site` column. In this version, `SITE` in `server.js` is fixed to `gastroenterologynow`. To serve another site, you can make it a per-request or per-deployment value and add that site's address to `ALLOWED_ORIGIN`.

# Eventverse

Eventverse is a cross-platform event services marketplace for Pakistan — a final-year project (BS Information Technology, Emerson University) by Ahad Farhan Pasha.

Customers can browse event services, request quotes and book vendors. Vendors manage services, booking requests and earnings. Admins manage the platform. The web app is the part in this repository.

## Stack

- **Frontend:** React 18 + TypeScript + Vite, Tailwind CSS, Radix UI
- **Backend:** Node.js + Express (`backend/server.js`), JWT auth, Multer uploads, Nodemailer
- **Database:** MySQL — schema and migrations in `database/` (`schema.sql` first, then the `migration_*.sql` files in date order)

## Project layout

```
frontend/   React + Vite + TypeScript web app
backend/    Express REST API (server.js)
database/   MySQL schema, migrations and seeds
```

## Run it locally

### 1. Database

Create a MySQL database and load the schema, then the migrations:

```bash
mysql -u root -p eventify < database/schema.sql
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in your MySQL, JWT and SMTP values
node server.js
```

See `backend/SMTP_SETUP.md` for email setup.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # leave VITE_API_URL empty in development to use the Vite proxy
npm run dev
```

## Notes

- `.env` files are never committed — copy the `.env.example` files and fill in your own values.
- `node_modules/`, `frontend/dist/` and `backend/uploads/` are not in this repo; install dependencies and rebuild / re-upload as needed.

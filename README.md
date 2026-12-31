# e-Pharmacy

- [Product requirements](Pharmacy%20E-commerce%20Platform%20%E2%80%94%20Updated%20Product%20Requirements%20Document.md)
- [Development plan](Development%20Plan.md): the working tracker

## Requirements

Node 22 or later, npm, and Docker Desktop.

## First-time setup

Run from the project root, in PowerShell.

```powershell
docker compose up -d --wait
```

```powershell
Copy-Item backend/.env.example backend/.env
```

```powershell
Copy-Item frontend/.env.example frontend/.env
```

```powershell
npm --prefix backend install
```

```powershell
npm --prefix frontend install
```

Before going on, set two values in `backend/.env`: `JWT_SECRET` (32 or more random characters; `.env.example` shows how to make one) and `ADMIN_PASSWORD` (12 or more characters). Then create the tables and the admin account:

```powershell
npm --prefix backend run db:migrate
```

```powershell
npm --prefix backend run db:seed
```

The `Copy-Item` commands overwrite an existing `.env`, so run them only once.

## Run

Use one terminal for each.

```powershell
npm --prefix backend run start:dev
```

```powershell
npm --prefix frontend run dev
```

- App: http://localhost:5173
- API health: http://localhost:3000/api/v1/health

## Check

```powershell
npm --prefix backend test
```

```powershell
npm --prefix backend run test:e2e
```

The end-to-end tests need the databases running.

## Databases

| Database | Address | Login |
| --- | --- | --- |
| PostgreSQL | 127.0.0.1:5440, database `epharmacy` | `epharmacy` / `epharmacy_dev` |
| MongoDB | 127.0.0.1:27027, database `epharmacy` | none |

The ports differ from the defaults to avoid clashing with other projects. These logins are for local development only, and both databases accept connections from this computer only.

```powershell
docker compose exec postgres psql -U epharmacy -d epharmacy
```

```powershell
mongosh mongodb://127.0.0.1:27027/epharmacy
```

`docker compose stop` stops the databases and keeps the data.

## API

- Documentation: http://localhost:3000/api-doc (not served in production)
- Every JSON response is `{ status, message, data }`. For errors, `data` is a list of `{ field?, message }`.
- Routes need a login unless marked `@Public()`. The login token is an `httpOnly` cookie.
- Conventions: see "API conventions" in the development plan.

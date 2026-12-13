# IT Support Ticket Management System

A full-stack IT support request portal built with React, Node.js/Express, MySQL and Docker Compose.

## Features

- JWT login and role-based access (`Employee`, `IT Support`, `Admin`).
- Employees can create tickets and view only their own tickets.
- IT Support can view and manage tickets and view users.
- Admin-only user and ticket deletion.
- Ticket status/category/priority filters, keyword search and client-side pagination.
- Ticket activity history (creation, field changes and status changes).
- Dashboard metrics for status, priority and selected categories.
- Parameterized MySQL queries, bcrypt password hashing, Helmet security headers, login rate limiting, JSON body limits and configurable CORS.
- Docker Compose services for frontend, backend and MySQL.

## Stack

React 18, Vite, JavaScript, Node.js 22, Express 4, MySQL 8.4, mysql2, JWT, bcryptjs, Docker Compose, Postman, Node.js built-in test runner.

## Requirements

- Docker Desktop
- Git
- A modern browser

## Setup

1. Copy `.env.example` to `.env`.
2. Replace all sample passwords and `JWT_SECRET` with strong unique values. Keep `.env` private and never commit it.
3. For a **new database**, `database/init.sql` creates the tables.
4. For an **existing database with saved tickets**, apply the additive migration once:

   ```bash
   docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot it_support' < database/migration_activity_log.sql
   ```

   Enter the MySQL root password from your local `.env` when prompted. This migration only adds `ticket_activity`; it does not delete users or tickets.
5. Build and start:

   ```bash
   docker compose up --build -d
   docker compose ps
   ```

6. Open:
   - Frontend: http://localhost:5173
   - Backend health: http://localhost:5001/api/health

## Tests

Backend integration smoke tests use Node's built-in test runner:

```bash
cd backend
npm install
API_BASE_URL=http://localhost:5001/api \
TEST_EMPLOYEE_EMAIL='employee@example.com' \
TEST_EMPLOYEE_PASSWORD='your-test-password' \
TEST_STAFF_EMAIL='staff@example.com' \
TEST_STAFF_PASSWORD='your-test-password' \
npm test
```

Use dedicated test accounts, not production credentials. The role test is skipped if the four `TEST_*` variables are not supplied. Do not paste passwords or JWTs into source files or commit them.

## Postman test checklist

1. `GET /api/health` -> `200`, database connected.
2. `POST /api/auth/login` -> `200`, token returned.
3. `GET /api/auth/me` with `Authorization: Bearer <token>` -> `200`.
4. Employee `GET /api/users` -> `403`.
5. Employee `GET /api/tickets` -> only their own tickets.
6. Staff `GET /api/tickets?page=1&pageSize=5` -> paginated response.
7. `GET /api/tickets/:id/history` -> activity list, subject to ticket ownership.

## Security notes

- Passwords are stored as bcrypt hashes; plain-text passwords are never returned.
- JWT secret must be at least 32 characters.
- Login attempts are rate-limited.
- Helmet adds common HTTP security headers.
- CORS is restricted to `CORS_ORIGIN`.
- All SQL values are parameterized.
- Use HTTPS, a managed database, backups, secure secret storage, monitoring and a production-grade rate-limit store before public production deployment.
- This repository is a portfolio/demo project. Do not store real confidential company data.

## Deployment

The repository is Docker Compose-ready for local demonstration. Public deployment still requires the owner's hosting/database accounts, production environment secrets, HTTPS domain and a managed MySQL service. Do not publish the local `.env` file. Configure the hosting provider's start/build commands and environment variables using the provider's current documentation.

## Stop

```bash
docker compose down
```

This preserves the named MySQL volume. **Do not use `docker compose down -v` unless you intentionally want to delete the local database volume and all its data.**

## GitHub

```bash
git status
git add .
git commit -m "Add ticket activity history, pagination and security"
git push origin main
```

Check `.gitignore` before pushing; `.env`, tokens, passwords and database dumps must remain untracked.

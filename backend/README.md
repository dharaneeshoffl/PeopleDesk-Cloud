# PeopleDesk Backend — Express + MySQL / AWS RDS

## Local setup (Windows PowerShell)
1. Install Node.js LTS and MySQL 8.
2. Extract ZIP and open this backend folder in VS Code.
3. Run `npm install`.
4. Run `Copy-Item .env.example .env`.
5. Edit `.env` with your DB connection details and a strong JWT secret.
6. Import `database/schema.sql` into MySQL.
7. Run `npm run dev`.
8. Test `http://localhost:5000/api/health`.

Frontend `.env`: `VITE_API_URL=http://localhost:5000/api`
Backend `.env`: `FRONTEND_URL=http://localhost:5173`

## API routes
POST `/api/auth/register` `{name,email,password}`
POST `/api/auth/login` `{email,password}` returns `{token,user}`
GET/POST `/api/employees`; PUT/DELETE `/api/employees/:id`
GET/POST `/api/departments`
GET/POST `/api/attendance`
GET/POST `/api/leaves`; PATCH `/api/leaves/:id/status` with `{status:"Approved"|"Rejected"}`.
All routes except auth and health require `Authorization: Bearer <token>`.

## AWS RDS Console steps (MySQL)
1. AWS Console → select region → RDS → Databases → Create database.
2. Choose Standard create, MySQL 8.x. Select a suitable development instance; verify Free Tier eligibility/pricing for your account/region before creation.
3. Enter instance identifier (e.g. `peopledesk-db`), strong master username/password; save securely.
4. Choose VPC and DB subnet group. RDS subnet group should cover at least two AZs. Recommended: private subnets.
5. Set **Public access: No** for a secure design.
6. Create/choose RDS security group. Add inbound MySQL TCP 3306 with source set to your backend EC2 security group—not `0.0.0.0/0`.
7. Create DB and wait until Available. Copy its endpoint and port from Connectivity & security.
8. Launch backend EC2 in same VPC (or use a secure private connectivity path). Install Node.js LTS and MySQL client.
9. Put RDS endpoint, DB user/password, database name, JWT secret in backend `.env` on EC2. Do not store DB credentials in React `.env`.
10. Execute schema SQL from EC2 using MySQL client: `mysql -h RDS_ENDPOINT -P 3306 -u DB_USER -p < schema.sql`.
11. Run backend on EC2 with a process manager (PM2/systemd). Put HTTPS reverse proxy/ALB in front. Do not expose port 5000 to everyone.
12. Set frontend API URL to your deployed HTTPS backend URL, rebuild React (`npm run build`), deploy `dist`.

### Security group design
- Backend EC2 SG: SSH 22 only from your trusted IP (or prefer AWS Systems Manager Session Manager); HTTP/HTTPS as required.
- RDS SG: MySQL 3306 source = backend EC2 SG.
- RDS public access disabled. Never allow MySQL 3306 from `0.0.0.0/0`.

## Application DB user (use a separate app user, not master)
Run as database admin after DB creation (replace password safely):
```sql
CREATE USER 'peopledesk_app'@'%' IDENTIFIED BY 'STRONG_PASSWORD_HERE';
GRANT SELECT, INSERT, UPDATE, DELETE ON peopledesk.* TO 'peopledesk_app'@'%';
FLUSH PRIVILEGES;
```
Security group is the network access control; avoid using master DB credentials in app.

## Important before production
This is a starter project. It still needs production hardening: prevent open public registration (register currently creates admin), add role-based authorization, validation/rate limits, password reset, audit logging, pagination, exact CORS origin, TLS, backups/monitoring, and secret management. Keep RDS private and DB credentials server-side.

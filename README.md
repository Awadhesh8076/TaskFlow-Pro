# 🚀 TaskFlow Pro — Full-Stack Developer Portfolio Project

TaskFlow Pro is a production-quality, full-stack **Authentication & Task Management System** designed for a software developer portfolio. It demonstrates modern full-stack web engineering practices utilizing a robust TypeScript NestJS backend, structured RESTful APIs, a dual-driver TypeORM database architecture (supporting SQLite and PostgreSQL), role-based access control, and a glassmorphic dark-theme SPA SaaS dashboard in pure Vanilla HTML, CSS, and modern JS.

---

## 🌟 Key Features

### 🔒 Core Authentication Flow
- **User Signup & Account Creation**: Form validation with real-time feedback. First registered user automatically becomes the system `Admin` for seamless local testing.
- **JWT Session Authorization**: Cryptographically signed JSON Web Tokens for state validation, with local-storage session tokens and bearer token authorization headers.
- **Email Verification Flow**: Integrates a custom Nodemailer helper. If no SMTP is configured, it falls back to printing the token in the NestJS terminal console **AND** registers a mock Ethereal SMTP account in the background, outputting a clickable link to preview the actual HTML verification email.
- **Forgot & Reset Password**: Complete recovery loop via secure token verification.
- **Role-Based Access Control (RBAC)**: Distinct User and Admin authorization scopes via NestJS guards.

### 📋 Interactive Task Management (CRUD)
- **Create, Read, Update, Delete (CRUD)**: Create tasks with due dates, description fields, priorities, and statuses.
- **Dynamic Checkbox Status Toggle**: In-place checkmarks to immediately mark tasks complete or incomplete from the table list.
- **Complex API Query Filtering**: Backend-side queries supporting search keywords, status filters (`todo`, `in_progress`, `completed`), priority filters (`low`, `medium`, `high`), and sorting dropdowns.
- **API Pagination**: Integrated "Showing X-Y of Z" calculations with clean page controls.

### 📊 SaaS Analytics & Dashboards
- **Visual Performance Charts**: Renders modern responsive graphs via **Chart.js**:
  - **Task Completion Trend**: Multi-axis line chart illustrating rolling 7-day task creations and completions.
  - **Tasks by Priority**: Interactive doughnut chart breaking down workload priorities (Low, Medium, High).
- **KPI Metrics Cards**: Interactive panels highlighting Total Tasks, Completed, Pending, and Completion Percentage.

### 🛡️ Admin Portal (RBAC Protected)
- **System Metrics Overview**: Global statistics monitoring total user accounts, aggregated system tasks, and the global task completion success rate.
- **User Directory Management**: Comprehensive grid showcasing registration dates, verification statuses, names, emails, and active role scopes.
- **Administrative Inspect Capability**: Admins can inspect and audit any selected user's individual tasks in an interactive, isolated sub-panel.
- **User Cascade Deletions**: Deleting a user safely triggers a database cascade, purging all nested tasks and clean-up.

---

## 🛠️ Technology Stack & Architecture

### Backend Module Design
The backend is crafted around NestJS's clean modular dependency structure, encouraging modular scaling:
```
backend/src/
├── app.module.ts              # Unified entry point; registers static serve routing
├── main.ts                    # Application bootstrap, CORS activation, and Pipes
├── auth/                      # Authentication (JWT strategies, guards, roles metadata)
├── database/                  # TypeORM SQLite/PostgreSQL dynamic setup
├── mail/                      # MailService Nodemailer mail system
├── tasks/                     # Task Entities, Services, and REST Controllers
└── users/                     # User Entities, Services, Profile and Admin Controllers
```

### Database Schema

#### `Users` Table
- `id` (UUID, Primary Key)
- `name` (varchar)
- `email` (varchar, unique)
- `password` (varchar, hashed)
- `role` (varchar, default `'user'`)
- `isVerified` (boolean, default `false`)
- `verificationToken` (varchar, nullable)
- `passwordResetToken` (varchar, nullable)
- `passwordResetExpires` (datetime, nullable)
- `created_at` (datetime)

#### `Tasks` Table
- `id` (UUID, Primary Key)
- `title` (varchar)
- `description` (text, nullable)
- `priority` (varchar, default `'medium'`)
- `status` (varchar, default `'todo'`)
- `due_date` (datetime, nullable)
- `user_id` (UUID, Foreign Key linking to `Users.id` with `CASCADE` delete)
- `created_at` (datetime)

---

## ⚙️ Setup & Execution Guide

### Prerequisities
Make sure you have **Node.js** (v18+ recommended) and **npm** installed.

### 1. Simple Zero-Config Quickstart (SQLite)
TaskFlow Pro includes a **dual-driver database configuration**. By default, it runs on a local SQLite database file, requiring **no installation or setup**.

1. Extract the project files and open the directory in a terminal.
2. Install the backend dependencies:
   ```bash
   npm run install:backend
   ```
3. Run the development environment:
   ```bash
   npm start
   ```
4. Open your browser and navigate to: `http://localhost:3000`

### 2. Switching to PostgreSQL
To switch to a live PostgreSQL server:
1. Open the file `backend/.env`.
2. Change the `DB_TYPE` to `postgres` and configure the database credentials:
   ```env
   DB_TYPE=postgres
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_postgres_password
   DB_NAME=taskflow_pro
   ```
3. Install the pg driver inside the backend folder:
   ```bash
   cd backend
   npm install pg
   cd ..
   ```
4. Restart the server (`npm start`). NestJS will automatically connect to PostgreSQL and synchronize your schemas.

---

## 🔍 How to Test the Verification Flow

Since local machines rarely have active SMTP server accounts configured, TaskFlow Pro makes testing email verification exceptionally simple:

1. Click **Create account** on the login page and register a new user.
2. Upon submitting the form, watch the **NestJS terminal logs**.
3. A mock outbound email box will log. It looks like this:
   ```text
   ============================================================
   📬  [TASKFLOW PRO - OUTGOING EMAIL: EMAIL VERIFICATION]
   To: John Doe (john@example.com)
   Verification Token: A4E2F1
   Verification URL: http://localhost:3000/index.html?flow=verify&token=A4E2F1
   ============================================================
   
   💡  Mock Ethereal Email sent! View receipt: https://ethereal.email/message/...
   ```
4. You can copy the `Verification Token` (`A4E2F1`) and paste it directly into the screen, or click the generated `Verification URL` link in the log to auto-verify!
5. The **first registered user** will automatically receive the role of **Admin**. This allows you to explore the Admin Portal. Subsequent user registrations will receive the standard User scope.

---

## 🏅 Portfolial Merits
This project highlights several senior-level architectural capabilities:
- **Modular Monolith**: Highly independent folder-by-component module system in NestJS.
- **Secure Encrypted Handshakes**: Passwords hashed using `bcrypt` and JWT authorization guards preventing cross-tenant data queries.
- **Glassmorphism Design Systems**: Visually stunning dashboard in dark mode styled entirely in **Vanilla CSS** without the heavy dependencies of modern web frameworks.
- **Automated Cascade purges**: Uses database relations to cleanly handle deep deletions during user removals.



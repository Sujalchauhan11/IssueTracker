# SupportDesk — Issue Tracking & Resolution System

SupportDesk is a simple, full-stack issue tracking application. Users can raise support issues, and admins can manage and resolve them. It uses **role-based access control (RBAC)** so each role only sees what it's supposed to.

---

## 1. Project Overview

SupportDesk lets organizations:

- Let **users** report support issues (tickets).
- Let **admins** view every issue, update its status, and delete tickets when needed.
- Keep everyone's data secure — users can never see another user's tickets.

---

## 2. Features

### Authentication
- Email + password sign up / sign in
- A **role switcher** on the login page (User / Admin pill toggle)
- Predefined admin login

### User capabilities
- Create new issues (customer name, description)
- View only their **own** issues
- Search issues by customer, ticket ID, or description

### Admin capabilities
- View **all** issues from every user
- Update issue status: `Open → In Progress → Resolved`
- **Delete** any issue
- See the **Dashboard** with totals (Total / Open / In Progress / Resolved)

### Other niceties
- Logout button
- "Last Updated" timestamp on every issue (auto-maintained by the database)
- Auto-generated ticket IDs (`TKT-00001`, `TKT-00002`, …)
- Clean, responsive UI

---

## 3. Installation & Setup

### Prerequisites
- [Bun](https://bun.sh) (recommended) **or** Node.js 20+
- Git

### Step 1 — Clone the repository
```bash
git clone <your-repo-url>
cd <project-folder>
```

### Step 2 — Install dependencies
```bash
bun install
# or, if you prefer npm:
# npm install
```

### Step 3 — Environment variables
If you're running locally, create a `.env` file in the project root:

```
VITE_SUPABASE_URL=<your-cloud-url>
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

### Step 4 — Run the project
```bash
bun dev
# or:
# npm run dev
```

Then open <http://localhost:5173> in your browser.

---

## 4. Usage Guide

### 🔑 Predefined Admin Credentials

| Field    | Value         |
| -------- | ------------- |
| Username | `admin@1`     |
| Password | `adminsujal`  |

---

### 👤 As a User

1. Open the app — you'll be redirected to `/login`.
2. Make sure the **User** tab is selected on the pill toggle.
3. Click **Sign up**, enter your full name, email, and password.
4. Sign in with the same credentials.
5. On the dashboard, click **New Issue** and fill in:
   - Customer name
   - Description of the problem
6. Submit — your issue gets a unique ticket ID like `TKT-00001`.
7. You can now **search** through your own issues. You will **not** see anyone else's tickets.

### 🛡 As an Admin

1. Open the app and go to `/login`.
2. Switch the pill toggle to **Admin**.
3. Enter the predefined credentials (`admin@1` / `adminsujal`) and click **Sign in as Admin**.
4. You'll land on the dashboard, which shows:
   - **Totals** — how many issues are Open, In Progress, and Resolved
   - **All issues** from every user
5. Click any issue to open it. From there you can:
   - Move status forward: `Open → In Progress → Resolved` (skipping is blocked)
   - **Delete** the issue
6. Use the search bar to filter issues by customer, ticket ID, or description.
7. Click **Logout** in the top right when you're done.

---

---

## 5. Project Structure

```
src/
├── components/
│   ├── IssueForm.tsx       # Create issue (any signed-in user)
│   └── IssueDetail.tsx     # View + admin actions (status, delete)
├── integrations/supabase/  # Cloud client + generated types
├── lib/
│   ├── auth-context.tsx    # Auth provider + role state
│   └── issues.ts           # Issue type + status workflow helper
└── routes/
    ├── __root.tsx          # Wraps app with <AuthProvider>
    ├── index.tsx           # Dashboard / All Issues / My Issues
    └── login.tsx           # Sign in & sign up (with role switcher)
```

---

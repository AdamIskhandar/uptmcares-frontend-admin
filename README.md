# UPTMCares Web (Admin and Department)

React web app for **administrators** and **responsible departments**. Students and staff use the mobile app.

Built with **React 19 + Vite**, **React Router 7**, **axios** and **lucide-react** icons. Styling is plain CSS (`src/index.css`) using the colours from the wireframes.

## 1. Run it

The backend (`uptmcares-backend`) must be running on `http://localhost:5000`.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and sign in with a seeded account:

| Role | Email | Password |
|---|---|---|
| Admin | admin@uptm.edu.my | Admin@123 |
| Department | facilities@uptm.edu.my (also itcentre@, academic@, studentaffairs@, finance@) | Dept@1234 |

Students and staff are blocked here with a message to use the mobile app.

In development, Vite forwards `/api` and `/uploads` to the backend (see `vite.config.js`), so there is no CORS setup and you don't need a `.env` file.

## 2. Deploy

```bash
npm run build      # creates the dist/ folder
```

1. Copy `.env.example` to `.env` and set `VITE_API_URL` to the deployed backend, e.g. `https://uptmcares-api.onrender.com`.
2. Host `dist/` on Vercel or Netlify. Add a rewrite of all paths to `/index.html` so links like `/complaints/123` work on refresh.
3. On the backend, set `CLIENT_URL` to the web app's address (used for CORS and for password-reset links).

## 3. What each role can do

| Screen | Admin | Department |
|---|---|---|
| Dashboard | Status counts, by category, recent, "waiting to be assigned" banner | Not started, in progress, overdue, resolved this month, needs-action list, recently resolved with ratings |
| Complaints | All complaints, status tabs with counts, search, category / department / sort filters | Only complaints assigned to them |
| Complaint detail | Categorize, assign / reassign (suggests the category's default department), reject with reason, start, resolve, close, respond | Start work, mark resolved (remark required), respond |
| User accounts | Create department and admin accounts, edit, deactivate / activate | — |
| Categories and departments | Add, edit, deactivate / activate | — |
| Reports | Filters by month range, category and department; KPIs, charts, department table; export PDF / Excel | — |
| Notifications | Bell with unread badge (refreshes every 30 s) and full list | Same |
| Profile | Name, phone, email notifications, change password | Same |

Other flows: forgot password and reset link (`/reset-password/:token`), and a forced password change at first sign-in for accounts the admin created.

## 4. Folder structure

```
src/
  api/
    client.js        axios instance: base URL, JWT header, error handling, sign-out on 401
    services.js      one function per backend endpoint (authApi, complaintApi, ...)
  context/
    AuthContext.jsx  signed-in user, login / logout, role checks
    ToastContext.jsx short success / error messages
  hooks/
    useApi.js        load data with loading / error state
  components/
    Layout.jsx       sidebar, top bar (PageHeader)
    NotificationBell.jsx
    ProtectedRoute.jsx  sign-in and role guard
    ComplaintModals.jsx categorize, assign, status, reject dialogs
    ui.jsx           buttons, fields, modal, badges, pagination, empty states
  pages/
    auth/            Login, ForgotPassword, ResetPassword, ChangePassword
    AdminDashboard, DeptDashboard, Complaints, ComplaintDetail,
    Users, Categories, Reports, Notifications, Profile, NotFound
  utils/
    constants.js     roles, statuses, reject reasons, password rules (match the backend)
    format.js        dates, "2 h ago", initials
```

Pages never call axios directly. They call `services.js`, so if an endpoint changes you only update one file.

## 5. Tested

An automated browser test (Playwright, 31 checks) signed in as admin and department and went through every screen, including:
- categorize then assign
- reject validation
- start work and resolve
- creating a department account and forcing its first password change
- forgot and reset password
- PDF and Excel export
- role restrictions
- phone-width layout

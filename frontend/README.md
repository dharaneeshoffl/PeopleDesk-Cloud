# PeopleDesk — React + Tailwind CSS frontend

Responsive employee-management frontend built with React, Vite, Tailwind CSS v4, React Router, Axios and Lucide icons.

## Folder structure

```text
peopledesk-react-tailwind/
├── public/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── EmptyState.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── PageHeader.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Header.jsx
│   │   │   └── Sidebar.jsx
│   │   └── forms/
│   │       └── Field.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── EmployeesPage.jsx
│   │   ├── DepartmentsPage.jsx
│   │   ├── AttendancePage.jsx
│   │   ├── LeavesPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── peopleService.js
│   ├── utils/
│   │   └── format.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## Requirements

- Node.js 20.19+ or 22.12+ recommended for Vite 6.
- Your Express backend must provide the API routes listed below.

## Run locally (Windows PowerShell)

1. Extract the ZIP and open this folder in VS Code.
2. Open Terminal > New Terminal.
3. Install dependencies:

   ```powershell
   npm install
   ```

4. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Confirm `.env` contains:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

6. Start the frontend:

   ```powershell
   npm run dev
   ```

7. Open the local address printed by Vite, usually `http://localhost:5173`.

## Production build

```powershell
npm run build
npm run preview
```

The production files are generated in `dist/`.

## Expected backend API

The frontend expects JSON APIs at the base URL in `VITE_API_URL`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Login |
| POST | `/auth/register` | Register |
| GET | `/employees` | List employees |
| POST | `/employees` | Create employee |
| PUT | `/employees/:id` | Update employee |
| DELETE | `/employees/:id` | Delete employee |
| GET | `/departments` | List departments |
| POST | `/departments` | Create department |
| GET | `/attendance` | List attendance |
| POST | `/attendance` | Create attendance record |
| GET | `/leaves` | List leave requests |
| POST | `/leaves` | Create leave request |
| PATCH | `/leaves/:id/status` | Approve/reject a leave request |

Expected list responses may be either an array or an object with a `data` array. Employee objects should have an `id` or `_id`, `name`, `email`, `role`, `department`, and `status`. Adjust `src/services/peopleService.js` if your backend uses different field names or response shapes.

## Notes

- This is a frontend project. It does not create the Express backend or AWS RDS database.
- The browser must call your backend; it must never connect directly to RDS.
- Keep database credentials and JWT signing secrets on the backend, not in any `VITE_` variable.
- Configure CORS on the backend to allow your frontend origin.
- The login page includes a demo-mode fallback for visual preview if the API is unavailable. For production, remove demo mode and use your real authentication flow.

# Smart Attendance Management System

A full-stack student attendance system built with React, Express, and MongoDB. Students scan time-limited teacher QR codes to record attendance; administrators manage accounts and academic data.

## Features

### Student

- Submit a registration with name, email, password, roll number, class, semester, and a required college ID image.
- Upload JPG, PNG, or WEBP ID images up to 2 MB; review a preview and remove or replace the image before submitting.
- Sign in with email or roll number only after an administrator approves the account. Pending and rejected accounts receive status-specific responses.
- View overall and subject attendance, today's status, attendance history, and a warning when attendance is below 75%.
- See active lectures for the student's department and class, scan their QR, and receive attendance notifications.
- Scan an active teacher QR code using the device camera to mark attendance.
- View the timetable uploaded by an administrator.
- Browse the Computer Department teacher directory with emails, teacher IDs, subjects, and years taught.
- Update profile name/email and change a password after verifying the current password.

### Teacher

- Sign in with email or teacher ID. Teacher accounts are provisioned by an administrator; there is no public teacher registration.
- Create an attendance session for an assigned subject and room, choose a duration, and issue a unique, expiring QR code.
- View live session attendance and use Exit & Save to close a session with its attendance summary.
- View the timetable.
- Update profile name/email and change a password after verifying the current password.

### Admin

- Sign in through the separate `/admin-login` page using pre-provisioned credentials.
- Review every pending student registration, view the private ID card, and approve or reject the request with an optional reason.
- Manage students, teachers, subjects, and classes.
- Permanently remove student and teacher accounts. Removing a student also deletes attendance records and the uploaded ID card; removing a teacher unassigns subjects and closes active sessions.
- View totals, today's attendance, average attendance, and students below the 75% threshold.
- Upload or replace a PDF or image timetable (up to 4 MB); students and teachers can view it.
- Update profile name/email and change a password after verifying the current password.

### Platform

- Role-protected React routes and Express API endpoints for students, teachers, and administrators.
- Password hashing with bcrypt and JWT-based API authentication.
- Attendance marking restricted to authenticated, approved student accounts.
- Duplicate attendance prevention and class/session validation.
- Responsive Academic Indigo UI, including separate student/teacher and admin sign-in flows.
- Computer Department class options are standardized to `1st Year`, `2nd Year`, and `3rd Year`.



## Tech stack


| Layer    | Technologies                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------ |
| Frontend | React 18, Vite, JSX, Tailwind CSS, React Router, Axios, `qrcode.react`, `html5-qrcode`, Recharts |
| Backend  | Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs, multer, cors, dotenv, uuid                   |




## Project structure

```
smart-attendance-system/
├── client/          # Vite React app
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/api.js
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── utils/
│   ├── server.js
│   └── .env.example
├── README.md
└── .gitignore
```



## Prerequisites

- Node.js 18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- A modern browser. QR camera access requires permission and a secure context (HTTPS, or localhost).



## MongoDB Atlas setup

1. Create a free cluster on MongoDB Atlas.
2. Add a database user (username/password).
3. Allow network access (IP whitelist or `0.0.0.0/0` for development).
4. Copy the connection string, e.g. `mongodb+srv://USER:PASS@cluster.mongodb.net/smart-attendance?retryWrites=true&w=majority`
5. Set it as `MONGO_URI` in `server/.env`.



## Environment variables

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart-attendance
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
INITIAL_ADMIN_NAME=
INITIAL_ADMIN_EMAIL=
INITIAL_ADMIN_PASSWORD=
INITIAL_ADMIN_ID=
```

`INITIAL_ADMIN_ID` is optional; when provided it can be used to sign in instead of the admin email. Use a strong password of at least 12 characters.

For local development, leave `VITE_API_BASE_URL` empty in `client/.env`; Vite proxies `/api` to `http://localhost:5000`. For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend URL ending in `/api` and set `CLIENT_URL` to the exact frontend origin.

Student ID card images are kept in the private `server/uploads/id-cards/` directory and are served only through authenticated admin endpoints. Use persistent private storage (or replace the local storage adapter) when deploying to an environment with ephemeral filesystems. Timetables are stored in MongoDB.



## Install & run

Open two terminals.

**Backend**

```bash
cd smart-attendance-system/server
npm install
```

In PowerShell, create and edit the backend environment file:

```powershell
Copy-Item .env.example .env
# edit .env with your MONGO_URI and JWT_SECRET
npm run dev
```

**Frontend**

```bash
cd smart-attendance-system/client
npm install
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:5000/api](http://localhost:5000/api)
- Health: [http://localhost:5000/api/health](http://localhost:5000/api/health)

Vite proxies `/api` to the backend during development.

For a separately hosted frontend, set `VITE_API_BASE_URL` in the frontend build environment to the backend URL ending in `/api` (for example `https://api.example.com/api`). Set the backend `CLIENT_URL` to the exact frontend origin to allow cross-origin requests. See [client/.env.example](./client/.env.example).

## Provision an admin user

Admins cannot self-register. Set the initial admin values in `server/.env`, then run this once from the server directory:

```bash
npm run seed:admin
```

The script hashes the password and creates the admin account if it does not already exist. It does not expose admin creation through a public API.

All admins can review pending student requests. Existing department values are preserved for other student-management features, but are no longer required during registration or approval.

Then sign in at `/admin-login` and create subjects, teachers, and students. Admin-created students also require a college ID card and semester.

## Authentication flow

1. `POST /api/auth/register` accepts student details and an `idCard` image as multipart form data. Registration creates a pending account and does not issue a token.
2. An admin reviews the ID card through the pending-requests page and approves or rejects the request.
3. Students and teachers use `POST /api/auth/login` with their selected role. Students can use email or roll number; teachers can use email or teacher ID. Approved student and teacher accounts receive a JWT; pending and rejected students receive a status-specific `403` response.
4. Admins use the separate `POST /api/admin/login` endpoint with their email or optional Admin ID.
5. The client stores login tokens in `localStorage` and sends `Authorization: Bearer <token>` on each request (`client/src/services/api.js`).
6. `authenticate` middleware loads the account; role and approval status are always checked on the server.



## QR attendance flow

1. **Teacher** loads assigned subjects from `GET /api/teacher/assigned-subjects`, then calls `POST /api/sessions` with `subjectId`, `roomNumber`, and `durationMinutes` (optional; defaults to 15).
2. Server verifies the subject assignment and creates an `AttendanceSession` with unique `sessionToken` (UUID), department/class details, `expiresAt`, and `status: active`.
3. Teacher UI renders QR via `qrcode.react` encoding **only the session token string** (not a permanent student QR).
4. **Student** opens Scan page; `html5-qrcode` reads the token from the camera.
5. Client calls `POST /api/attendance/mark` with `{ sessionToken }`.
6. Server validates:
  - Session exists and is `active`
  - Not expired (`expiresAt`)
  - Student department and class match the session
  - No duplicate mark for same student + session (unique index)
7. Creates `Attendance` document linked to student, teacher, subject, class, session.
8. Creates a notification for that student. Teachers can close sessions with `POST /api/sessions/:id/close` to save the final attendance count.

Camera streams are stopped and cleared on component unmount (`useQrScanner` cleanup).

## API overview

| Method   | Path                                 | Role                         |
| -------- | ------------------------------------ | ---------------------------- |
| GET      | `/api/health`                        | Public health check          |
| POST     | `/api/auth/register`                 | Public (student only)        |
| POST     | `/api/auth/login`                    | Public (student/teacher)     |
| POST     | `/api/admin/login`                   | Public (admin only)          |
| GET      | `/api/auth/me`                       | Auth                         |
| PATCH    | `/api/auth/profile`                  | Auth                         |
| PATCH    | `/api/auth/password`                 | Auth                         |
| CRUD     | `/api/students`                      | Admin (read: teacher)        |
| GET      | `/api/admin/pending-students`        | Admin                        |
| GET      | `/api/admin/students/:id/id-card`    | Admin                         |
| PATCH    | `/api/admin/students/:id/status`     | Admin                         |
| CRUD     | `/api/teachers`                      | Admin (create teacher users) |
| GET      | `/api/teachers/directory`            | Student                      |
| CRUD     | `/api/subjects`                      | Admin (read: all)            |
| GET      | `/api/teacher/assigned-subjects`      | Teacher                      |
| POST/GET | `/api/sessions`                      | Teacher                      |
| GET      | `/api/sessions/:id`                  | Teacher/Admin                |
| POST     | `/api/sessions/:id/close`            | Teacher                      |
| GET      | `/api/sessions/:id/attendance`       | Teacher/Admin                |
| POST     | `/api/attendance/mark`               | Student                      |
| GET      | `/api/student/live-lectures`         | Student                      |
| GET      | `/api/student/notifications`         | Student                      |
| PATCH    | `/api/student/notifications/read`    | Student                      |
| GET      | `/api/attendance/student/:studentId` | Student (self)/Admin/Teacher |
| GET      | `/api/attendance/subject/:subjectId` | Admin/Teacher                |
| GET      | `/api/attendance/session/:sessionId` | Teacher/Admin                |
| GET      | `/api/reports/overview`              | Admin                        |
| GET      | `/api/reports/student/:id`           | Admin/Teacher/Student (self) |
| GET      | `/api/reports/class/:classId`        | Admin/Teacher                |
| GET      | `/api/reports/subject/:subjectId`    | Admin/Teacher                |
| GET      | `/api/timetable`                     | Admin/Teacher/Student         |
| GET      | `/api/timetable/file`                | Admin/Teacher/Student         |
| POST     | `/api/timetable/upload`              | Admin                        |

## Frontend routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/login` | Public | Student/teacher sign-in |
| `/register` | Public | Student registration with ID card |
| `/admin-login` | Public | Dedicated administrator sign-in |
| `/student/dashboard` | Student | Attendance overview, live lectures, and notifications |
| `/student/scan` | Student | Scan an attendance QR code |
| `/student/history` | Student | Attendance history |
| `/student/timetable` | Student | View timetable |
| `/student/teachers` | Student | Computer Department teacher directory |
| `/teacher/dashboard` | Teacher | Teacher dashboard |
| `/teacher/session` | Teacher | Configure, create, and close an attendance QR session |
| `/teacher/reports` | Teacher | Class and subject reports |
| `/teacher/timetable` | Teacher | View timetable |
| `/admin/dashboard` | Admin | Admin overview |
| `/admin/pending-students` | Admin | Review registrations and ID cards |
| `/admin/students` | Admin | Manage students |
| `/admin/teachers` | Admin | Manage teachers |
| `/admin/subjects` | Admin | Manage subjects and classes |
| `/admin/timetable` | Admin | Manage timetable |
| `/profile` | Student/Teacher/Admin | Update personal information and password |

The root path redirects to `/login`; unauthenticated or unauthorized users are redirected by the protected-route handler.

## Known issues and limitations

These are verified configuration requirements or current product limitations, not necessarily application-code defects:

- **MongoDB connectivity:** A previous startup attempt reported `querySrv ECONNREFUSED` for the Atlas SRV host. When MongoDB DNS/network access or the configured URI is unavailable, the backend cannot connect and exits before serving API requests. Verify `MONGO_URI`, DNS/network access, and Atlas Network Access settings.
- **Frontend/backend URL mismatch:** The Vite proxy applies only in development. On separate deployments, an incorrect `VITE_API_BASE_URL` can send requests to the wrong origin and produce 404s; a mismatched `CLIENT_URL` can cause CORS failures.
- **ID card file persistence:** ID images are stored on the backend filesystem. Ephemeral hosting may discard them after restarts or redeployments; configure durable private storage before production deployment.
- **Registration department:** The department dropdown was removed. New registrations do not select a department, and any administrator can review pending students; department-scoped approval is not currently implemented.
- **Authentication storage:** The client keeps JWTs in `localStorage`; refresh-token rotation and httpOnly-cookie authentication are not implemented.
- **Camera requirements:** QR scanning needs camera permission and a secure browser context (HTTPS in production).
- **Automated tests:** Neither package currently defines a test script. Backend behavior requiring MongoDB has not been verified against a live database in this README update.
- **Production bundle:** The frontend build has previously emitted a large JavaScript chunk warning. This is a performance warning, not a build failure; code splitting can reduce initial download size.
- **Scaling:** Report generation performs repeated database queries and may need optimization for very large student populations.




## Manual end-to-end check

1. Seed admin → login → create subject (class `CSE-A`) and optionally assign teacher.
2. Register a student with an ID card, sign in as an admin, and approve the request.
3. Create the teacher account from the admin portal.
4. Teacher: start session → QR visible with countdown.
5. Approved student: scan QR → attendance marked → appears in teacher present list.
6. Student dashboard shows percentages; admin overview lists below-75% if applicable.



## Potential future improvements

- Email notifications for low attendance
- Geofencing / IP checks for scan location
- Export reports to CSV/PDF
- Refresh tokens and httpOnly cookies
- WebSocket live present list instead of polling
- Bulk import students from spreadsheet



## License

MIT (adjust as needed for your institution).
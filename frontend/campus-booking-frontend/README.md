# Campus Resource, Lab & Facility Booking Platform — Frontend

React + Vite + Tailwind CSS frontend for your existing Django REST Framework backend.
Your backend was **not replaced**. It needs no code changes to run (one data fix for the admin account, see step 2).

Stack: React 18, Vite, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React.

---

## 1. Start the Django backend

Open a terminal in the `backend` folder of your project:

```bash
python -m venv venv
venv\Scripts\activate            # Windows   (macOS/Linux: source venv/bin/activate)
pip install -r requiremens.txt   # note: your file is spelled "requiremens.txt"
python manage.py migrate
python manage.py runserver       # http://localhost:8000
```

Swagger docs from your backend are at http://localhost:8000/api/docs/ if you want to compare.

## 2. Make sure you have an Administrator account

The register page only creates Student and Faculty accounts (your serializer allows only those two roles).
An admin must be created in the backend:

```bash
python manage.py createsuperuser
python manage.py shell
>>> from accounts.models import User
>>> User.objects.filter(username="YOUR_USERNAME").update(role="ADMIN")
```

**Important:** `createsuperuser` gives the user `role = STUDENT` by default. Your permission classes accept
`is_staff` *or* `role == 'ADMIN'`, but the login response only returns `role`, so the frontend cannot see
`is_staff`. Your existing superuser in `db.sqlite3` (`Ritika`) currently has role `STUDENT`, so it would look
like a student in the app until you run the `update(role="ADMIN")` line above.

## 3. Start the React frontend

In a second terminal, in this `frontend` folder:

```bash
npm install
npm run dev          # http://localhost:5173
```

Open **http://localhost:5173** (use `localhost`, not `127.0.0.1`: your Django CORS setting only allows
`http://localhost:5173`).

If Django runs on a different address, copy `.env.example` to `.env` and change `VITE_API_URL`.

---

## Folder structure

```
src/
  api/          Axios setup + one file per backend area (auth, resources, bookings)
  context/      AuthContext: login state, token, current user
  hooks/        useFetch: loads data and tracks loading / error
  components/   Layout (sidebar + header), ProtectedRoute, StatusBadge, Modal, alerts, empty/loading states
  pages/        One file per screen
  utils/        Date/time formatting and parseError (turns backend errors into messages)
```

## How the frontend talks to your backend

| Screen | Endpoint(s) used |
|---|---|
| Login | `POST /api/auth/login/` then `GET /api/auth/profile/` |
| Register | `POST /api/auth/register/` |
| Resource catalogue | `GET /api/resources/` (active only) |
| Check availability | `GET /api/availability/?resource&date&start_time&end_time` |
| New booking | `POST /api/bookings/`, `GET /api/student-groups/` |
| My bookings / cancel | `GET /api/bookings/`, `PATCH /api/bookings/<id>/cancel/` |
| Timetable | `GET /api/timetable/` |
| Admin dashboard | `GET /api/admin/dashboard/`, `GET /api/bookings/`, `GET /api/admin/resources/` |
| Manage resources | `GET/POST /api/admin/resources/`, `PATCH/DELETE /api/admin/resources/<id>/` |
| Booking approvals | `GET /api/bookings/`, `PATCH /api/bookings/<id>/review/` with `{action: "APPROVE" | "REJECT", rejection_reason}` |

**Authentication.** Login returns a DRF token. It is saved in `localStorage` and an Axios request interceptor adds
`Authorization: Token <key>` to every request (`src/api/client.js`). Login and register skip the header, because
DRF returns 401 for a stale token even on public endpoints. A response interceptor clears the saved login and
redirects to `/login` on any 401. 400, 403 and 5xx errors are turned into readable messages by `parseError()`.
`localStorage` is fine for a college project; production apps often use httpOnly cookies instead.

**Roles.** `ProtectedRoute` blocks pages when the user is not logged in, or has the wrong role. The sidebar
shows the Administration links only for `ADMIN`. The real security is still in your Django permissions.

---

## Backend findings (things worth knowing before your demo)

Nothing below blocks the app. Items 1–2 are optional improvements; the rest are limits the frontend works around honestly.

1. **Students can't see why a booking was rejected.** `rejection_reason` is saved by the review endpoint but is not
   in `BookingSerializer.fields`. The frontend already shows it if present. To enable it, add `'rejection_reason'`
   to both `fields` and `read_only_fields` in `bookings/serializers.py`.
2. **Admins only see a user id, not a name, on requests.** The booking has `requested_by` as an id, and there is
   no users endpoint. Optional fix in `BookingSerializer`:
   ```python
   requested_by_name = serializers.CharField(source='requested_by.username', read_only=True)
   ```
   and add `'requested_by_name'` to `fields`. The approvals page uses it automatically when it exists.
3. **Admin role vs `is_staff`** (see step 2 above).
4. **No way to reactivate a resource.** `is_active` is read-only in `ResourceSerializer`, and the only
   "delete" is a soft deactivate. The UI says so in the confirmation dialog.
5. **Timetable is read-only.** There is no create/update endpoint, so timetable entries can only be added in Django admin.
6. **No logout endpoint.** Logging out clears the token in the browser only; the token stays valid on the server.
7. **No usage-statistics endpoint.** `/api/admin/dashboard/` returns counts only. The "Resource usage" table is
   calculated in the browser from the real booking list.
8. **Pending bookings do not block a slot.** Only approved bookings and timetable entries cause conflicts, so two
   people can have pending requests for the same room; the second approval then fails with a conflict message,
   which the approvals page displays.
9. **Dates use UTC** (`TIME_ZONE = 'UTC'`). Between midnight and about 5:30 AM in India, the server's "today" is
   still yesterday, which can cause surprising "past date" checks. Changing `TIME_ZONE` to `'Asia/Kolkata'` fixes it.
10. Small things: the requirements file is named `requiremens.txt`, and two URL patterns share the name
    `resource-availability` (harmless; the frontend uses `/api/availability/`).

## Not built, because the backend does not support it

Editing bookings, admin cancelling a booking, user management, creating or editing timetable entries,
reactivating resources, password reset, and per-user names on admin screens (see findings above).

---

## What was and was not tested

- The API calls, request bodies and error handling were written against your actual code in `accounts/`, `resources/`
  and `bookings/`, and I checked the sample data in your `db.sqlite3`.
- **I could not run `npm install`, a build, or the backend** in the environment I used (no network access), so the app
  has **not been compiled or run**. I did a static check that all imports resolve, brackets balance and components
  are defined. If `npm run dev` shows an error, send it to me and I will fix it.

## Final checklist

- [x] Login, registration, token auth, protected routes, role-based access (Student / Faculty / Admin)
- [x] Role-based dashboard (user dashboard and admin dashboard)
- [x] Resource catalogue with search, type and capacity filters
- [x] Availability check with visible conflict messages
- [x] Create booking request (conflicts and field errors shown), My Bookings, status badges, cancel pending bookings
- [x] Admin: statistics, status breakdown, resource usage
- [x] Admin: create, edit and deactivate resources
- [x] Admin: approve and reject requests (reason required)
- [x] Timetable with search, resource and date filters
- [x] Loading, empty and error states; responsive layout (sidebar becomes a drawer on tablets)

## Suggested demo order for your HOD

1. Register a student, log in, browse resources, check an occupied slot (see the conflict), then a free one.
2. Submit a booking request, see it as **Pending** in My Bookings, cancel another one.
3. Log in as admin: dashboard statistics, approve one request, reject one with a reason.
4. Show Manage Resources and the Timetable.

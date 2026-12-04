# Campus Resource Booking Portal

A full-stack web application for managing and booking university resources such as classrooms, computer labs, seminar halls, conference rooms, and sports facilities.

Built with **React (Vite + Tailwind CSS)** on the frontend and **Django REST Framework + SQLite** on the backend.

## Features

- **Role-Based Access**: Separate workflows and permissions for **Students**, **Faculty**, and **Administrators**.
- **Resource Catalogue & Availability**: Search and filter campus spaces by category, capacity, building, and live availability.
- **Conflict Prevention & Recommendations**: Blocks overlapping bookings and maintenance windows, recommends alternative available rooms, and supports a booking waitlist.
- **Admin Panel**: Approve or reject booking requests, schedule maintenance, manage users and resources, and view utilization charts.
- **QR Check-In / Check-Out**: Generates QR passes for approved bookings and verifies check-ins at the venue.
- **Notifications**: In-app alerts for booking approvals, rejections, cancellations, and maintenance updates.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide Icons
- **Backend**: Python, Django, Django REST Framework, `django-cors-headers`, `qrcode`, Pillow
- **Database**: SQLite

## Project Structure

```text
campus-booking/
├── backend/
│   ├── accounts/       # Custom user model, auth, role permissions
│   ├── resources/      # Resource categories and facility management
│   ├── bookings/       # Bookings, waitlist, maintenance, analytics, QR check-in
│   ├── config/         # Django settings and URL routing
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    └── campus-booking-frontend/
        ├── src/
        │   ├── api/
        │   ├── components/
        │   ├── context/
        │   └── pages/
        └── package.json
```

## Local Setup

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8000
```

API docs are available at `http://127.0.0.1:8000/api/docs/`.

### 2. Frontend

```bash
cd frontend/campus-booking-frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

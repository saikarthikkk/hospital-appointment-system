# MedCare Hospital Appointment Management System

A complete, responsive, client-side **Hospital Appointment Management System** built strictly with **HTML5, CSS3, and Vanilla JavaScript**, using browser **LocalStorage** for persistent data management. Designed for college academic submission and viva examination without requiring any backend server, database, or external frameworks.

---

## Key Features

- **Home Page (`index.html`)**: Hero banner ("Your Health, Our Priority"), featured medical departments, dynamically loaded featured doctors, hospital statistics, patient testimonials, and responsive navigation.
- **About Us & Services (`about.html`)**: Hospital overview, mission & vision, clinical services, hospital facilities, and key advantages.
- **Doctors Directory (`doctors.html`)**: 8 pre-seeded specialists across 8 departments (Cardiology, Dermatology, Neurology, Orthopedics, Pediatrics, Dentistry, General Medicine, Ophthalmology), live search, specialization filter, and interactive Doctor Profile modal.
- **Appointment Booking (`appointment.html`)**: Complete validated booking form, synchronized department/doctor selection, past-date prevention, live interactive time-slot picker that disables booked slots, duplicate-booking prevention, unique Appointment ID generation (`APT-YYYY-XXXX`), and confirmation summary.
- **Patient Registration & Login (`register.html`, `login.html`)**: Full form validation, password confirmation, duplicate email prevention, session management via LocalStorage, and unified Patient/Admin login tabs with one-click demo auto-fill.
- **Patient Dashboard (`patient-dashboard.html`)**: KPI summary cards (Total, Upcoming, Completed, Cancelled), editable patient profile, appointment status filters, details modal, rescheduling with live slot validation, and cancellation with confirmation modal.
- **Admin Dashboard (`admin-dashboard.html`)**: 6 overview KPI cards, vanilla HTML5 Canvas donut chart + department bar chart, full appointment management (search, filter, confirm, complete, cancel), doctor CRUD (add, edit, delete), registered patients directory, and contact form inquiries.
- **Contact Page (`contact.html`)**: Hospital address, phone numbers, email, working hours, Google Maps embed placeholder, and working inquiry form stored in LocalStorage.

---

## Demonstration Login Credentials

| Portal | Email | Password |
| :--- | :--- | :--- |
| **Admin Dashboard** | `admin@medcare.com` | `admin123` |
| **Patient Dashboard (Demo)** | `patient@medcare.com` | `patient123` |

*(You can also register a brand-new patient account from `register.html` or use the "Auto-Fill" button on `login.html` during your viva demonstration.)*

---

## How to Run Locally

1. **Extract** the `hospital-appointment-system.zip` file to any folder on your computer.
2. Open the extracted `hospital-appointment-system/` folder.
3. Double-click **`index.html`** to open the website directly in Chrome, Edge, Firefox, or Safari.
4. No installation, internet connection, Node.js, XAMPP, or database server is required.

> **Tip to Reset Demo Data:** Open browser Developer Tools (`F12`) → **Application** (or Storage) → **Local Storage** → Clear all `medcare_*` keys and refresh the page to restore the original sample data.

---

## Project Folder Structure

```text
hospital-appointment-system/
├── index.html                  # Home page
├── about.html                  # About Us, Services & Facilities
├── doctors.html                # Doctor directory with search & filter
├── appointment.html            # Appointment booking & slot picker
├── login.html                  # Patient & Admin login
├── register.html               # Patient registration
├── patient-dashboard.html      # Patient profile & appointment manager
├── admin-dashboard.html        # Admin analytics, doctors CRUD & appointments
├── contact.html                # Contact details, map placeholder & form
├── README.md                   # Setup and usage guide
├── VIVA_PREPARATION_GUIDE.md   # Complete viva guide with 30 Q&As
├── css/
│   └── style.css               # Complete responsive CSS3 stylesheet
├── js/
│   ├── app.js                  # LocalStorage seeding, session, toasts, modals
│   ├── auth.js                 # Registration, login & route protection
│   ├── doctors.js              # Doctor search, filter & profile modal
│   ├── appointments.js         # Booking form, validation & slot blocking
│   ├── patient.js              # Patient dashboard, reschedule & profile edit
│   └── admin.js                # Admin KPIs, Canvas charts & management tabs
└── assets/
    └── images/                 # Custom SVG hospital logo, illustrations & avatars
```

---

## Pre-Seeded Sample Data

On first load, `js/app.js` automatically initializes:
- **8 Doctors** across Cardiology, Dermatology, Neurology, Orthopedics, Pediatrics, Dentistry, General Medicine, and Ophthalmology.
- **3 Registered Patients** (including the demo patient account).
- **6 Sample Appointments** covering Pending, Confirmed, Completed, and Cancelled statuses.
- **1 Sample Contact Inquiry** visible in the Admin Dashboard.

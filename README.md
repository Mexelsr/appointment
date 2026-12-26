# STI College eLMS Faculty Consultation Booking System

A full-stack web application built with **Node.js, Express, and TypeScript** on the backend and **HTML, CSS, and Vanilla JavaScript** on the frontend. Styled with the **STI College** blue-and-gold theme, the portal enables students to verify their STI eLMS email using a 30-second refreshing Microsoft Authenticator one-time password (OTP), select a faculty teacher, choose a consultation reason, book an available date and hourly time slot, and track scheduled appointments in real time.

---

## Features

- **STI eLMS Email & 30-Second OTP Verification:**
  - Validates official STI eLMS email addresses (e.g., `delacruz.12345@baliwag.sti.edu.ph`).
  - Displays an immediate `"Invalid STI eLMS account..."` error if the email is misspelled or not an `@*.sti.edu.ph` domain.
  - Generates an RFC 6238 TOTP secret, QR code for Microsoft Authenticator pairing, and a live 6-digit one-time password card that refreshes automatically every 30 seconds with a countdown bar.
  - Protects booking and cancellation routes using verified Bearer session tokens and attempt rate-limiting.
- **Faculty Teacher Selection & Reason Tab:**
  - Selectable faculty cards for **Jayson Villafuerte**, **Kar-el Paulino**, and **Jerome Ocampo**.
  - Clicking a teacher reveals the **Reason for Consultation** tab containing:
    - **Signing Clearance or Forms:** Getting required signatures at the end of the semester or school year.
    - **Submitting Excuse Letters or Medical Certificates:** Formally explaining absences or tardiness.
    - **Recommendation Letters:** Requesting a character reference or academic recommendation for scholarships, internships, or college applications.
- **Date & Hourly Time Slot Scheduling:**
  - Blocks past dates and displays hourly slots from **9:00 AM to 4:00 PM** (`Open`, `Selected`, and `Booked` states).
  - Prevents double-booking the same teacher, date, and time slot (`409 Conflict`).
- **Persistent Scheduled Appointments Table:**
  - Remains visible below the booking workspace after confirmation.
  - Supports teacher filter tabs, live search by student name/eLMS email/reason/status, status badges (`Scheduled`, `Rescheduled`, `Declined`), and one-click cancellation for verified owners.
- **Admin Test Account & Schedule Management Console:**
  - Pre-seeded admin test account (`admin.test@baliwag.sti.edu.ph` / `AdminTest123!`) accessible via normal sign-in or the quick **Sign in as Admin Test Account** button on the sign-in screen (no mobile Authenticator pairing required).
  - **Unavailability Management:** Select a faculty teacher and date to toggle individual hourly slots as unavailable/open, mark an entire day unavailable, or clear a day's blocks. Unavailable slots are automatically blocked from student booking and rescheduling (`409 Conflict`).
  - **Decline Scheduled Meetings:** Decline any scheduled consultation with an optional reason, immediately updating its status to `Declined` and freeing up the time slot.
  - **Reschedule Meetings:** Change a consultation's faculty teacher, date, and open time slot with optional notes, updating its status to `Rescheduled` while enforcing PHT time and conflict checks.

---

## Prerequisites

- **Node.js** `22.x` or newer
- **npm** `10.x` or newer

---

## Project Structure

```text
appointment-booking/
├── .env.example
├── metadata.json
├── package.json
├── tsconfig.json
├── README.md
├── server.ts
└── public/
    ├── index.html
    ├── style.css
    ├── app.js
    └── images/
        ├── sti-logo.png
        └── sti-students-banner.png
```

---

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` if you want to customize the port (defaults to `3000`):

   ```bash
   cp .env.example .env
   ```

3. **Run in development mode**

   ```bash
   npm run dev
   ```

4. **Type-check and build**

   ```bash
   npm run lint
   npm run build
   ```

5. **Run in production mode**

   ```bash
   npm start
   ```

Open `http://localhost:3000` in your browser.

---

## API Endpoints

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/totp/setup` | No | Validates STI eLMS email and generates TOTP secret, QR code, and current 6-digit OTP |
| `GET` | `/api/auth/totp/current` | No | Returns the refreshed 6-digit OTP and remaining seconds in the 30-second window |
| `POST` | `/api/auth/totp/verify` | No | Verifies the 6-digit OTP and issues an in-memory Bearer session token |
| `GET` | `/api/appointments` | Bearer Token | Lists all scheduled appointments sorted by date and ID |
| `POST` | `/api/appointments` | Bearer Token | Creates a new consultation booking after checking unavailability and conflicts (`409`) |
| `PATCH` | `/api/appointments/:id/decline` | Admin Bearer Token | Declines a scheduled appointment with an optional reason and frees its time slot |
| `PATCH` | `/api/appointments/:id/reschedule` | Admin Bearer Token | Changes an appointment's teacher, date, and time slot after checking conflicts and unavailability (`409`) |
| `DELETE` | `/api/appointments/:id` | Bearer Token | Cancels an appointment belonging to the verified eLMS email (or any appointment for admins) |
| `GET` | `/api/unavailable` | Bearer Token | Lists all faculty unavailable date and time slot blocks |
| `POST` | `/api/unavailable` | Admin Bearer Token | Marks one or more time slots unavailable for a faculty teacher on a date |
| `DELETE` | `/api/unavailable/:id` | Admin Bearer Token | Removes a single unavailability block |
| `DELETE` | `/api/unavailable` | Admin Bearer Token | Clears all unavailability blocks for a given `teacher` and `date` query |

---

## HCI Guidelines Implemented

- **Visibility of System Status:** Step indicators (`01`–`03`), live 30-second OTP countdown bar, and slot availability states.
- **Match Between System and the Real World:** STI eLMS email conventions, Microsoft Authenticator terminology, campus teachers, and academic consultation reasons.
- **User Control and Freedom:** Easy switching between teachers/reasons/slots, form reset controls, and appointment cancellation.
- **Error Prevention & Recovery:** Domain-specific inline error messages, disabled past dates, and automatic locking of booked slots.
- **Recognition Rather Than Recall:** Progressive disclosure for the Reason tab, live Consultation Summary panel, and slot state legend.
- **Accessibility & Ergonomics:** WCAG AA contrast ratios, `>= 40px` interactive targets, keyboard `:focus-visible` rings, ARIA attributes, and `prefers-reduced-motion` support.

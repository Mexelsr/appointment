# Online Appointment Booking System

A full-stack web application built with **Java (Spring Boot)** on the backend and **HTML, CSS, and Vanilla JavaScript** on the frontend. Users can schedule appointments, view upcoming bookings in real time, and cancel existing slots with built-in validation against past dates and double-booking.

## Features

* **Responsive Booking Form:** Collects Full Name, Email, Service Type, Appointment Date, and Hourly Time Slots (9:00 AM – 4:00 PM).
* **Client & Server Validation:** Blocks past dates in the date picker and prevents double-booking the same date and time slot (`409 Conflict`).
* **Real-Time Appointment Table:** Displays all scheduled appointments with one-click cancellation.
* **Zero-Config Storage:** Stores appointments in a thread-safe, in-memory Java list.

---

## Prerequisites

* **Java Development Kit (JDK) 17** or newer (`java -version`)
* **Apache Maven 3.8+** (`mvn -version`) — *or an IDE with built-in Maven support such as IntelliJ IDEA, Eclipse, or VS Code (with the Extension Pack for Java)*

---

## Project Structure

```text
appointment-booking/
├── pom.xml
├── README.md
└── src/
    └── main/
        ├── java/
        │   └── com/
        │       └── example/
        │           └── booking/
        │               ├── BookingApplication.java
        │               ├── model/
        │               │   └── Appointment.java
        │               └── controller/
        │                   └── AppointmentController.java
        └── resources/
            ├── application.properties
            └── static/
                ├── index.html
                ├── styles.css
                └── app.js

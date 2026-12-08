const API_BASE_URL = "http://localhost:8080/api/appointments";

const bookingForm = document.getElementById("bookingForm");
const dateInput = document.getElementById("appointmentDate");
const tableBody = document.getElementById("appointmentsTableBody");
const alertBox = document.getElementById("alertBox");
const appointmentCount = document.getElementById("appointmentCount");

document.addEventListener("DOMContentLoaded", () => {
    setMinDateToToday();
    fetchAppointments();
});

function setMinDateToToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    dateInput.min = `${year}-${month}-${day}`;
}

async function fetchAppointments() {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) {
            throw new Error("Failed to load appointments.");
        }
        const appointments = await response.json();
        renderAppointments(appointments);
    } catch (error) {
        showAlert("Unable to connect to the server. Make sure the Java backend is running.", "error");
    }
}

function renderAppointments(appointments) {
    appointmentCount.textContent = `${appointments.length} Scheduled`;

    if (appointments.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">No appointments scheduled yet.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = appointments.map(appt => `
        <tr>
            <td>#${appt.id}</td>
            <td>${escapeHtml(appt.fullName)}</td>
            <td>${escapeHtml(appt.email)}</td>
            <td>${escapeHtml(appt.serviceType)}</td>
            <td>${escapeHtml(appt.appointmentDate)}</td>
            <td>${escapeHtml(appt.timeSlot)}</td>
            <td>
                <button class="btn-cancel" onclick="cancelAppointment(${appt.id})">Cancel</button>
            </td>
        </tr>
    `).join("");
}

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        fullName: document.getElementById("fullName").value.trim(),
        email: document.getElementById("email").value.trim(),
        serviceType: document.getElementById("serviceType").value,
        appointmentDate: document.getElementById("appointmentDate").value,
        timeSlot: document.getElementById("timeSlot").value
    };

    try {
        const response = await fetch(API_BASE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Could not book appointment.", "error");
            return;
        }

        bookingForm.reset();
        showAlert(`Appointment confirmed for ${data.appointmentDate} at ${data.timeSlot}.`, "success");
        fetchAppointments();
    } catch (error) {
        showAlert("Network error while creating appointment.", "error");
    }
});

async function cancelAppointment(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Failed to cancel appointment.", "error");
            return;
        }

        showAlert(data.message || "Appointment cancelled.", "success");
        fetchAppointments();
    } catch (error) {
        showAlert("Network error while cancelling appointment.", "error");
    }
}

function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;

    clearTimeout(showAlert.timeoutId);
    showAlert.timeoutId = setTimeout(() => {
        alertBox.classList.add("hidden");
    }, 5000);
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}
const API_BASE_URL = "http://localhost:8080/api/appointments";

const MORNING_SLOTS = ["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM"];
const AFTERNOON_SLOTS = ["1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];

const bookingForm = document.getElementById("bookingForm");
const dateInput = document.getElementById("appointmentDate");
const serviceSelect = document.getElementById("serviceType");
const hiddenSlotInput = document.getElementById("timeSlot");
const morningContainer = document.getElementById("morningSlots");
const afternoonContainer = document.getElementById("afternoonSlots");
const tableBody = document.getElementById("appointmentsTableBody");
const alertBox = document.getElementById("alertBox");
const appointmentCount = document.getElementById("appointmentCount");

const summaryDate = document.getElementById("summaryDate");
const summarySlot = document.getElementById("summarySlot");
const summaryService = document.getElementById("summaryService");

let allAppointments = [];
let selectedSlot = "";

document.addEventListener("DOMContentLoaded", () => {
    setDefaultDateToToday();
    updateSummaryBar();
    fetchAppointments();
});

function setDefaultDateToToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const todayStr = `${year}-${month}-${day}`;
    dateInput.min = todayStr;
    dateInput.value = todayStr;
}

dateInput.addEventListener("change", () => {
    selectedSlot = "";
    hiddenSlotInput.value = "";
    renderSlotGrids();
    updateSummaryBar();
});

serviceSelect.addEventListener("change", updateSummaryBar);

document.getElementById("resetBtn").addEventListener("click", () => {
    bookingForm.reset();
    setDefaultDateToToday();
    selectedSlot = "";
    hiddenSlotInput.value = "";
    renderSlotGrids();
    updateSummaryBar();
});

document.getElementById("pickMorningBtn").addEventListener("click", () => {
    const bookedForDate = getBookedSlotsForSelectedDate();
    const firstOpen = MORNING_SLOTS.find(slot => !bookedForDate.has(slot));
    if (firstOpen) {
        selectSlot(firstOpen);
    } else {
        showAlert("All morning slots are booked for this date.", "error");
    }
});

document.getElementById("viewScheduleBtn").addEventListener("click", () => {
    document.getElementById("scheduleSection").scrollIntoView({ behavior: "smooth" });
});

async function fetchAppointments() {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) throw new Error("Failed to load appointments.");
        allAppointments = await response.json();
        renderAppointments(allAppointments);
        renderSlotGrids();
    } catch (error) {
        renderSlotGrids();
        showAlert("Unable to connect to the server. Make sure the Java backend is running.", "error");
    }
}

function getBookedSlotsForSelectedDate() {
    const chosenDate = dateInput.value;
    const booked = new Set();
    allAppointments.forEach(appt => {
        if (appt.appointmentDate === chosenDate) {
            booked.add(appt.timeSlot);
        }
    });
    return booked;
}

function renderSlotGrids() {
    const bookedSet = getBookedSlotsForSelectedDate();
    morningContainer.innerHTML = MORNING_SLOTS.map(slot => createSlotCardHtml(slot, bookedSet.has(slot))).join("");
    afternoonContainer.innerHTML = AFTERNOON_SLOTS.map(slot => createSlotCardHtml(slot, bookedSet.has(slot))).join("");
}

function createSlotCardHtml(slot, isBooked) {
    const isSelected = !isBooked && selectedSlot === slot;
    const statusLabel = isBooked ? "Booked (1/1)" : "Open (0/1)";

    return `
        <button
            type="button"
            class="slot-card ${isSelected ? "selected" : ""}"
            ${isBooked ? "disabled" : ""}
            onclick="selectSlot('${slot}')"
        >
            <span class="slot-check" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </span>
            <span class="slot-time">${slot}</span>
            <span class="slot-meta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
                ${statusLabel}
            </span>
            <span class="slot-bar"></span>
        </button>
    `;
}

function selectSlot(slot) {
    selectedSlot = slot;
    hiddenSlotInput.value = slot;
    renderSlotGrids();
    updateSummaryBar();
}

function updateSummaryBar() {
    summaryDate.textContent = dateInput.value || "—";
    summarySlot.textContent = selectedSlot || "Select a slot";
    summaryService.textContent = serviceSelect.value || "—";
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
            <td><strong>${escapeHtml(appt.fullName)}</strong></td>
            <td>${escapeHtml(appt.email)}</td>
            <td><span class="service-pill">${escapeHtml(appt.serviceType)}</span></td>
            <td>${escapeHtml(appt.appointmentDate)}</td>
            <td>${escapeHtml(appt.timeSlot)}</td>
            <td>
                <button type="button" class="btn-cancel" onclick="cancelAppointment(${appt.id})">Cancel</button>
            </td>
        </tr>
    `).join("");
}

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!selectedSlot) {
        showAlert("Please click an available time slot card before booking.", "error");
        return;
    }

    const payload = {
        fullName: document.getElementById("fullName").value.trim(),
        email: document.getElementById("email").value.trim(),
        serviceType: serviceSelect.value,
        appointmentDate: dateInput.value,
        timeSlot: selectedSlot
    };

    try {
        const response = await fetch(API_BASE_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Could not book appointment.", "error");
            return;
        }

        const currentDate = dateInput.value;
        bookingForm.reset();
        dateInput.value = currentDate;
        selectedSlot = "";
        hiddenSlotInput.value = "";
        updateSummaryBar();

        showAlert(`Appointment confirmed for ${data.appointmentDate} at ${data.timeSlot}.`, "success");
        fetchAppointments();
    } catch (error) {
        showAlert("Network error while creating appointment.", "error");
    }
});

async function cancelAppointment(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, { method: "DELETE" });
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

const API_APPOINTMENTS_URL = "/api/appointments";
const API_TIME_URL = "/api/time";
const API_TOTP_SETUP_URL = "/api/auth/totp/setup";
const API_TOTP_CURRENT_URL = "/api/auth/totp/current";
const API_TOTP_VERIFY_URL = "/api/auth/totp/verify";

const PHT_TIME_ZONE = "Asia/Manila";
const MORNING_SLOTS = ["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM"];
const AFTERNOON_SLOTS = ["1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];
const SLOT_MINUTES = {
    "9:00 AM": 9 * 60,
    "10:00 AM": 10 * 60,
    "11:00 AM": 11 * 60,
    "12:00 PM": 12 * 60,
    "1:00 PM": 13 * 60,
    "2:00 PM": 14 * 60,
    "3:00 PM": 15 * 60,
    "4:00 PM": 16 * 60,
};
const ELMS_EMAIL_REGEX =
  /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@([a-zA-Z0-9-]+\.)*sti\.edu\.ph$/i;

const bookingForm = document.getElementById("bookingForm");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const emailError = document.getElementById("emailError");
const setupAuthBtn = document.getElementById("setupAuthBtn");
const authenticatorPanel = document.getElementById("authenticatorPanel");
const authQrImage = document.getElementById("authQrImage");
const authSecretCode = document.getElementById("authSecretCode");
const copySecretBtn = document.getElementById("copySecretBtn");
const pendingEmailText = document.getElementById("pendingEmailText");
const liveOtpCode = document.getElementById("liveOtpCode");
const otpCountdownText = document.getElementById("otpCountdownText");
const otpTimerBar = document.getElementById("otpTimerBar");
const fillOtpBtn = document.getElementById("fillOtpBtn");
const totpCodeInput = document.getElementById("totpCode");
const verifyCodeBtn = document.getElementById("verifyCodeBtn");
const verifiedBanner = document.getElementById("verifiedBanner");
const verifiedEmailText = document.getElementById("verifiedEmailText");
const changeEmailBtn = document.getElementById("changeEmailBtn");
const authStateLabel = document.getElementById("authStateLabel");
const headerAuthStatus = document.getElementById("headerAuthStatus");

const teacherCards = Array.from(document.querySelectorAll(".teacher-card"));
const selectedTeacherInput = document.getElementById("selectedTeacher");
const selectedTeacherLabel = document.getElementById("selectedTeacherLabel");
const reasonTabContainer = document.getElementById("reasonTabContainer");
const reasonTabTeacherName = document.getElementById("reasonTabTeacherName");
const reasonOptions = Array.from(document.querySelectorAll(".reason-option"));
const selectedReasonInput = document.getElementById("selectedReason");

const dateInput = document.getElementById("appointmentDate");
const phtClockText = document.getElementById("phtClockText");
const slotAvailabilityNotice = document.getElementById("slotAvailabilityNotice");
const timeSlotInput = document.getElementById("timeSlot");
const morningSlotsGrid = document.getElementById("morningSlotsGrid");
const afternoonSlotsGrid = document.getElementById("afternoonSlotsGrid");
const quickSlotBtn = document.getElementById("quickSlotBtn");

const summaryStudent = document.getElementById("summaryStudent");
const summaryEmail = document.getElementById("summaryEmail");
const summaryAuth = document.getElementById("summaryAuth");
const summaryTeacher = document.getElementById("summaryTeacher");
const summaryReason = document.getElementById("summaryReason");
const summaryDate = document.getElementById("summaryDate");
const summarySlot = document.getElementById("summarySlot");

const tableBody = document.getElementById("appointmentsTableBody");
const appointmentCount = document.getElementById("appointmentCount");
const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
const scheduleSearchInput = document.getElementById("scheduleSearchInput");
const alertBox = document.getElementById("alertBox");

let allAppointments = [];
let authToken = "";
let verifiedEmail = "";
let pendingEmail = "";
let currentOtpRaw = "";
let otpRemainingSeconds = 30;
let otpPeriodSeconds = 30;
let otpTickerId = null;
let isRefreshingOtp = false;
let serverClockOffsetMs = 0;
let phtClockTickerId = null;
let lastRenderedPhtMinuteKey = "";
let selectedTeacher = "";
let selectedReason = "";
let selectedSlot = "";
let activeTeacherFilter = "all";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", async () => {
    await syncServerClock();
    setDefaultDateToToday();
    renderSlots();
    updateSummary();
    startPhtClockTicker();
    fetchAppointments();
});

function getPhtNow() {
    const now = new Date(Date.now() + serverClockOffsetMs);
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: PHT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(now);

    const map = {};
    parts.forEach((part) => {
        if (part.type !== "literal") {
            map[part.type] = part.value;
        }
    });

    const hour24 = Number(map.hour);
    const minute = Number(map.minute);
    const date = `${map.year}-${map.month}-${map.day}`;

    const formattedDate = new Intl.DateTimeFormat("en-US", {
        timeZone: PHT_TIME_ZONE,
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(now);

    const formattedTime = new Intl.DateTimeFormat("en-US", {
        timeZone: PHT_TIME_ZONE,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    }).format(now);

    return {
        date,
        hour24,
        minute,
        minutesSinceMidnight: hour24 * 60 + minute,
        formattedDate,
        formattedTime,
    };
}

async function syncServerClock() {
    try {
        const before = Date.now();
        const response = await fetch(API_TIME_URL);
        if (!response.ok) {
            return;
        }
        const data = await response.json();
        const after = Date.now();
        const localMidpoint = Math.round((before + after) / 2);
        serverClockOffsetMs = Number(data.serverTimestampMs) - localMidpoint;
    } catch {
        serverClockOffsetMs = 0;
    }
}

function startPhtClockTicker() {
    if (phtClockTickerId !== null) {
        clearInterval(phtClockTickerId);
    }
    updatePhtClockDisplay();
    phtClockTickerId = setInterval(() => {
        updatePhtClockDisplay();
    }, 1000);
    setInterval(() => {
        syncServerClock();
    }, 60000);
}

function updatePhtClockDisplay() {
    const pht = getPhtNow();
    phtClockText.textContent = `${pht.formattedDate} · ${pht.formattedTime} PHT`;

    if (dateInput.min !== pht.date) {
        dateInput.min = pht.date;
    }
    if (dateInput.value && dateInput.value < pht.date) {
        dateInput.value = pht.date;
        selectedSlot = "";
        timeSlotInput.value = "";
        updateSummary();
    }

    const minuteKey = `${pht.date}-${pht.minutesSinceMidnight}`;
    if (minuteKey !== lastRenderedPhtMinuteKey) {
        lastRenderedPhtMinuteKey = minuteKey;
        if (selectedSlot && isSlotPassed(selectedSlot, dateInput.value, pht)) {
            selectedSlot = "";
            timeSlotInput.value = "";
            updateSummary();
        }
        renderSlots();
    }
}

function isSlotPassed(slot, chosenDate, phtNow = getPhtNow()) {
    if (!chosenDate) {
        return false;
    }
    if (chosenDate < phtNow.date) {
        return true;
    }
    if (chosenDate > phtNow.date) {
        return false;
    }
    const slotMinutes = SLOT_MINUTES[slot];
    return typeof slotMinutes === "number" && slotMinutes <= phtNow.minutesSinceMidnight;
}

function setDefaultDateToToday() {
    const pht = getPhtNow();
    dateInput.min = pht.date;
    dateInput.value = pht.date;
}

function isValidElmsEmailFormat(email) {
    if (!ELMS_EMAIL_REGEX.test(email) || email.length > 160) {
        return false;
    }
    const parts = email.split("@");
    if (parts.length !== 2) {
        return false;
    }
    if (parts[1].includes("..")) {
        return false;
    }
    return true;
}

function showEmailError(message) {
    emailError.textContent = message;
    emailError.classList.remove("hidden");
    emailInput.classList.add("input-invalid");
    emailInput.setAttribute("aria-invalid", "true");
}

function clearEmailError() {
    emailError.textContent = "";
    emailError.classList.add("hidden");
    emailInput.classList.remove("input-invalid");
    emailInput.removeAttribute("aria-invalid");
}

fullNameInput.addEventListener("input", updateSummary);

emailInput.addEventListener("input", () => {
    clearEmailError();
    if (pendingEmail && emailInput.value.trim().toLowerCase() !== pendingEmail) {
        stopOtpTimer();
        authenticatorPanel.classList.add("hidden");
        pendingEmail = "";
        authStateLabel.textContent = "Pending verification";
        authStateLabel.className = "inline-status inline-status-neutral";
    }
    updateSummary();
});

dateInput.addEventListener("change", () => {
    const pht = getPhtNow();
    dateInput.min = pht.date;
    if (dateInput.value && dateInput.value < pht.date) {
        dateInput.value = pht.date;
        showAlert(`Past dates are not available. Today in PHT is ${pht.date}.`, "error");
    }
    selectedSlot = "";
    timeSlotInput.value = "";
    renderSlots();
    updateSummary();
});

setupAuthBtn.addEventListener("click", initiateAuthenticatorSetup);
verifyCodeBtn.addEventListener("click", verifyAuthenticatorCode);
changeEmailBtn.addEventListener("click", resetVerificationState);

fillOtpBtn.addEventListener("click", () => {
    if (!currentOtpRaw) {
        return;
    }
    totpCodeInput.value = currentOtpRaw;
    totpCodeInput.focus();
});

totpCodeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        verifyAuthenticatorCode();
    }
});

copySecretBtn.addEventListener("click", async () => {
    const secret = authSecretCode.textContent.trim();
    if (!secret) {
        return;
    }
    try {
        await navigator.clipboard.writeText(secret);
        showAlert("Authenticator key copied to clipboard.", "success");
    } catch {
        showAlert("Select and copy the setup key manually.", "error");
    }
});

teacherCards.forEach((card) => {
    card.addEventListener("click", () => {
        const teacher = card.dataset.teacher || "";
        selectTeacher(teacher);
    });
});

reasonOptions.forEach((option) => {
    option.addEventListener("click", () => {
        const reason = option.dataset.reason || "";
        selectReason(reason);
    });
});

quickSlotBtn.addEventListener("click", () => {
    const bookedSet = getBookedSlotsForCurrentSelection();
    const chosenDate = dateInput.value;
    const pht = getPhtNow();
    const allSlots = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];
    const openSlot = allSlots.find(
        (slot) => !bookedSet.has(slot) && !isSlotPassed(slot, chosenDate, pht)
    );
    if (!openSlot) {
        showAlert(
            chosenDate === pht.date
                ? "No remaining open slots for today (PHT). Please pick a future date."
                : "No open slots remain for this selection on the chosen date.",
            "error"
        );
        return;
    }
    selectSlot(openSlot);
});

filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        activeTeacherFilter = tab.dataset.filterTeacher || "all";
        filterTabs.forEach((btn) => {
            const isActive = btn === tab;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-selected", String(isActive));
        });
        renderAppointments();
    });
});

scheduleSearchInput.addEventListener("input", () => {
    searchQuery = scheduleSearchInput.value.trim().toLowerCase();
    renderAppointments();
});

document.getElementById("topResetBtn").addEventListener("click", resetBookingSelections);
document.getElementById("cancelFormBtn").addEventListener("click", resetBookingSelections);

function formatOtpDisplay(code) {
    if (!code || code.length !== 6) {
        return "------";
    }
    return `${code.slice(0, 3)} ${code.slice(3)}`;
}

function renderOtpCountdown() {
    liveOtpCode.textContent = formatOtpDisplay(currentOtpRaw);
    otpCountdownText.textContent = `Refreshes in ${otpRemainingSeconds}s`;
    const ratio = Math.max(0, Math.min(1, otpRemainingSeconds / otpPeriodSeconds));
    otpTimerBar.style.transform = `scaleX(${ratio})`;
}

function stopOtpTimer() {
    if (otpTickerId !== null) {
        clearInterval(otpTickerId);
        otpTickerId = null;
    }
}

function startOtpTimer() {
    stopOtpTimer();
    renderOtpCountdown();
    otpTickerId = setInterval(() => {
        if (!pendingEmail || authenticatorPanel.classList.contains("hidden")) {
            stopOtpTimer();
            return;
        }
        otpRemainingSeconds -= 1;
        if (otpRemainingSeconds <= 0) {
            refreshCurrentOtp();
            return;
        }
        renderOtpCountdown();
    }, 1000);
}

async function refreshCurrentOtp() {
    if (!pendingEmail || isRefreshingOtp) {
        return;
    }
    isRefreshingOtp = true;
    try {
        const response = await fetch(
            `${API_TOTP_CURRENT_URL}?email=${encodeURIComponent(pendingEmail)}`
        );
        if (!response.ok) {
            return;
        }
        const data = await response.json();
        currentOtpRaw = data.currentOtp || "";
        otpRemainingSeconds = Number(data.remainingSeconds) || 30;
        otpPeriodSeconds = Number(data.periodSeconds) || 30;
        renderOtpCountdown();
    } catch {
        otpRemainingSeconds = 5;
        renderOtpCountdown();
    } finally {
        isRefreshingOtp = false;
    }
}

async function initiateAuthenticatorSetup() {
    const email = emailInput.value.trim().toLowerCase();
    if (!isValidElmsEmailFormat(email)) {
        stopOtpTimer();
        authenticatorPanel.classList.add("hidden");
        pendingEmail = "";
        authStateLabel.textContent = "Invalid eLMS email";
        authStateLabel.className = "inline-status inline-status-error";
        const errMsg =
            "Invalid STI eLMS account. Check your spelling and use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).";
        showEmailError(errMsg);
        showAlert(errMsg, "error");
        emailInput.focus();
        return;
    }

    clearEmailError();
    setupAuthBtn.disabled = true;
    setupAuthBtn.textContent = "Generating...";

    try {
        const response = await fetch(API_TOTP_SETUP_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
        });
        const data = await response.json();

        if (!response.ok) {
            const errMsg =
                data.message || "Invalid STI eLMS email address.";
            authStateLabel.textContent = "Invalid eLMS email";
            authStateLabel.className = "inline-status inline-status-error";
            showEmailError(errMsg);
            showAlert(errMsg, "error");
            return;
        }

        pendingEmail = data.email;
        currentOtpRaw = data.currentOtp || "";
        otpRemainingSeconds = Number(data.remainingSeconds) || 30;
        otpPeriodSeconds = Number(data.periodSeconds) || 30;

        authQrImage.src = data.qrCodeDataUrl;
        authSecretCode.textContent = data.secret;
        pendingEmailText.textContent = data.email;
        totpCodeInput.value = "";
        authenticatorPanel.classList.remove("hidden");
        verifiedBanner.classList.add("hidden");
        authStateLabel.textContent = "Enter 6-digit one-time password";
        authStateLabel.className = "inline-status inline-status-active";
        startOtpTimer();
        totpCodeInput.focus();
    } catch {
        showAlert("Network error while connecting to verification service.", "error");
    } finally {
        setupAuthBtn.disabled = false;
        setupAuthBtn.textContent = "Verify eLMS";
    }
}

async function verifyAuthenticatorCode() {
    const email = emailInput.value.trim().toLowerCase();
    const code = totpCodeInput.value.replace(/\s+/g, "").trim();

    if (!isValidElmsEmailFormat(email)) {
        const errMsg =
            "Invalid STI eLMS account. Check your spelling and use a valid STI eLMS email.";
        showEmailError(errMsg);
        showAlert(errMsg, "error");
        emailInput.focus();
        return;
    }

    if (!/^\d{6}$/.test(code)) {
        showAlert("Invalid code. Enter the 6-digit one-time password.", "error");
        totpCodeInput.focus();
        return;
    }

    verifyCodeBtn.disabled = true;
    verifyCodeBtn.textContent = "Verifying...";

    try {
        const response = await fetch(API_TOTP_VERIFY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, code }),
        });
        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Invalid one-time password.", "error");
            totpCodeInput.focus();
            return;
        }

        stopOtpTimer();
        authToken = data.token;
        verifiedEmail = data.email;
        pendingEmail = "";
        emailInput.value = verifiedEmail;
        emailInput.readOnly = true;
        clearEmailError();
        setupAuthBtn.classList.add("hidden");
        authenticatorPanel.classList.add("hidden");
        verifiedEmailText.textContent = verifiedEmail;
        verifiedBanner.classList.remove("hidden");
        authStateLabel.textContent = "Microsoft Authenticator Verified";
        authStateLabel.className = "inline-status inline-status-verified";
        headerAuthStatus.textContent = "eLMS Verified";
        headerAuthStatus.className = "status-text status-verified";

        updateSummary();
        showAlert(
            `STI eLMS account ${verifiedEmail} verified with one-time password.`,
            "success"
        );
    } catch {
        showAlert("Network error while verifying one-time password.", "error");
    } finally {
        verifyCodeBtn.disabled = false;
        verifyCodeBtn.textContent = "Verify Code";
    }
}

function resetVerificationState() {
    stopOtpTimer();
    authToken = "";
    verifiedEmail = "";
    pendingEmail = "";
    currentOtpRaw = "";
    emailInput.readOnly = false;
    clearEmailError();
    setupAuthBtn.classList.remove("hidden");
    authenticatorPanel.classList.add("hidden");
    verifiedBanner.classList.add("hidden");
    totpCodeInput.value = "";
    authStateLabel.textContent = "Pending verification";
    authStateLabel.className = "inline-status inline-status-neutral";
    headerAuthStatus.textContent = "eLMS Unverified";
    headerAuthStatus.className = "status-text status-pending";
    updateSummary();
    emailInput.focus();
}

function selectTeacher(teacher) {
    selectedTeacher = teacher;
    selectedTeacherInput.value = teacher;

    teacherCards.forEach((card) => {
        const isSelected = card.dataset.teacher === teacher;
        card.classList.toggle("selected", isSelected);
        card.setAttribute("aria-pressed", String(isSelected));
    });

    selectedTeacherLabel.textContent = teacher;
    selectedTeacherLabel.className = "inline-status inline-status-active";
    reasonTabTeacherName.textContent = teacher;
    reasonTabContainer.classList.remove("hidden");

    const bookedSet = getBookedSlotsForCurrentSelection();
    if (selectedSlot && bookedSet.has(selectedSlot)) {
        selectedSlot = "";
        timeSlotInput.value = "";
    }

    renderSlots();
    updateSummary();
}

function selectReason(reason) {
    selectedReason = reason;
    selectedReasonInput.value = reason;

    reasonOptions.forEach((option) => {
        const isSelected = option.dataset.reason === reason;
        option.classList.toggle("selected", isSelected);
        option.setAttribute("aria-pressed", String(isSelected));
    });

    updateSummary();
}

function getBookedSlotsForCurrentSelection() {
    const chosenDate = dateInput.value;
    const booked = new Set();
    if (!selectedTeacher || !chosenDate) {
        return booked;
    }

    allAppointments.forEach((appt) => {
        if (appt.teacher === selectedTeacher && appt.appointmentDate === chosenDate) {
            booked.add(appt.timeSlot);
        }
    });
    return booked;
}

function renderSlots() {
    const bookedSet = getBookedSlotsForCurrentSelection();
    const pht = getPhtNow();
    const chosenDate = dateInput.value;
    renderSlotGroup(morningSlotsGrid, MORNING_SLOTS, bookedSet, chosenDate, pht);
    renderSlotGroup(afternoonSlotsGrid, AFTERNOON_SLOTS, bookedSet, chosenDate, pht);

    const allSlots = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];
    const allPassedToday =
        chosenDate === pht.date &&
        allSlots.every((slot) => isSlotPassed(slot, chosenDate, pht));

    if (allPassedToday) {
        slotAvailabilityNotice.textContent = `Today's consultation hours (9:00 AM – 4:00 PM PHT) have ended (${pht.formattedTime} PHT). Choose tomorrow or a later date.`;
        slotAvailabilityNotice.classList.remove("hidden");
    } else {
        slotAvailabilityNotice.textContent = "";
        slotAvailabilityNotice.classList.add("hidden");
    }
}

function renderSlotGroup(container, slots, bookedSet, chosenDate, pht) {
    container.textContent = "";

    slots.forEach((slot) => {
        const isBooked = bookedSet.has(slot);
        const isPassed = !isBooked && isSlotPassed(slot, chosenDate, pht);
        const isDisabled = isBooked || isPassed;
        const isSelected = !isDisabled && selectedSlot === slot;

        const button = document.createElement("button");
        button.type = "button";
        if (isPassed) {
            button.className = "slot-card slot-passed";
        } else if (isSelected) {
            button.className = "slot-card selected";
        } else {
            button.className = "slot-card";
        }
        button.disabled = isDisabled;
        button.setAttribute("aria-pressed", String(isSelected));

        const timeSpan = document.createElement("span");
        timeSpan.className = "slot-time";
        timeSpan.textContent = slot;

        const statusSpan = document.createElement("span");
        statusSpan.className = "slot-status";
        statusSpan.textContent = isBooked
            ? "Booked"
            : isPassed
            ? "Passed"
            : isSelected
            ? "Selected"
            : "Open";

        const barSpan = document.createElement("span");
        barSpan.className = "slot-bar";

        button.appendChild(timeSpan);
        button.appendChild(statusSpan);
        button.appendChild(barSpan);

        if (!isDisabled) {
            button.addEventListener("click", () => selectSlot(slot));
        }

        container.appendChild(button);
    });
}

function selectSlot(slot) {
    selectedSlot = slot;
    timeSlotInput.value = slot;
    renderSlots();
    updateSummary();
}

function updateSummary() {
    summaryStudent.textContent = fullNameInput.value.trim() || "—";
    summaryEmail.textContent = emailInput.value.trim().toLowerCase() || "—";
    summaryAuth.textContent =
        authToken && verifiedEmail === emailInput.value.trim().toLowerCase()
            ? "Verified (One-Time Password)"
            : "Not verified";
    summaryTeacher.textContent = selectedTeacher || "Select a teacher";
    summaryReason.textContent = selectedReason || "Select a reason";
    summaryDate.textContent = dateInput.value || "—";
    summarySlot.textContent = selectedSlot || "Select a slot";
}

function resetBookingSelections() {
    selectedTeacher = "";
    selectedReason = "";
    selectedSlot = "";
    selectedTeacherInput.value = "";
    selectedReasonInput.value = "";
    timeSlotInput.value = "";
    fullNameInput.value = "";
    setDefaultDateToToday();

    teacherCards.forEach((card) => {
        card.classList.remove("selected");
        card.setAttribute("aria-pressed", "false");
    });

    reasonOptions.forEach((option) => {
        option.classList.remove("selected");
        option.setAttribute("aria-pressed", "false");
    });

    selectedTeacherLabel.textContent = "No teacher selected";
    selectedTeacherLabel.className = "inline-status inline-status-neutral";
    reasonTabContainer.classList.add("hidden");

    renderSlots();
    updateSummary();
}

async function fetchAppointments() {
    try {
        const response = await fetch(API_APPOINTMENTS_URL);
        if (!response.ok) {
            throw new Error("Failed to load scheduled appointments.");
        }
        allAppointments = await response.json();
        renderAppointments();
        renderSlots();
    } catch {
        showAlert("Unable to load scheduled appointments from server.", "error");
    }
}

function renderAppointments() {
    const filtered = allAppointments.filter((appt) => {
        const matchesTeacher =
            activeTeacherFilter === "all" || appt.teacher === activeTeacherFilter;
        const matchesSearch =
            !searchQuery ||
            appt.fullName.toLowerCase().includes(searchQuery) ||
            appt.email.toLowerCase().includes(searchQuery) ||
            appt.teacher.toLowerCase().includes(searchQuery) ||
            appt.reason.toLowerCase().includes(searchQuery);
        return matchesTeacher && matchesSearch;
    });

    appointmentCount.textContent = `${allAppointments.length} Scheduled`;
    tableBody.textContent = "";

    if (filtered.length === 0) {
        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 8;
        emptyCell.className = "empty-state";
        emptyCell.textContent =
            allAppointments.length === 0
                ? "No consultations scheduled yet. Verify your eLMS email and confirm your first booking above."
                : "No scheduled consultations match your current filter.";
        emptyRow.appendChild(emptyCell);
        tableBody.appendChild(emptyRow);
        return;
    }

    filtered.forEach((appt) => {
        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = `#${appt.id}`;

        const nameCell = document.createElement("td");
        const nameStrong = document.createElement("strong");
        nameStrong.textContent = appt.fullName;
        nameCell.appendChild(nameStrong);

        const emailCell = document.createElement("td");
        emailCell.className = "mono-text";
        emailCell.textContent = appt.email;

        const teacherCell = document.createElement("td");
        teacherCell.textContent = appt.teacher;

        const reasonCell = document.createElement("td");
        reasonCell.textContent = appt.reason;

        const dateCell = document.createElement("td");
        dateCell.className = "mono-text";
        dateCell.textContent = appt.appointmentDate;

        const slotCell = document.createElement("td");
        slotCell.className = "mono-text";
        slotCell.textContent = appt.timeSlot;

        const actionCell = document.createElement("td");
        actionCell.className = "col-action";
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "btn-cancel-row";
        cancelBtn.textContent = "Cancel";
        cancelBtn.addEventListener("click", () => cancelAppointment(appt.id));
        actionCell.appendChild(cancelBtn);

        row.appendChild(idCell);
        row.appendChild(nameCell);
        row.appendChild(emailCell);
        row.appendChild(teacherCell);
        row.appendChild(reasonCell);
        row.appendChild(dateCell);
        row.appendChild(slotCell);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();

    if (!fullName) {
        showAlert("Enter your full name.", "error");
        fullNameInput.focus();
        return;
    }

    if (!isValidElmsEmailFormat(email)) {
        const errMsg =
            "Invalid STI eLMS account. Check your spelling and use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).";
        showEmailError(errMsg);
        showAlert(errMsg, "error");
        emailInput.focus();
        return;
    }

    if (!authToken || verifiedEmail !== email) {
        showAlert(
            "Verify your STI eLMS email with the 6-digit one-time password before confirming your booking.",
            "error"
        );
        setupAuthBtn.focus();
        return;
    }

    if (!selectedTeacher) {
        showAlert("Click one of the faculty teachers first.", "error");
        return;
    }

    if (!selectedReason) {
        showAlert("Select a consultation reason from the Reason tab.", "error");
        return;
    }

    const pht = getPhtNow();
    if (!dateInput.value || dateInput.value < pht.date) {
        showAlert(`Choose today (${pht.date}) or a future date in PHT.`, "error");
        dateInput.focus();
        return;
    }

    if (!selectedSlot) {
        showAlert("Select an available time slot.", "error");
        return;
    }

    if (isSlotPassed(selectedSlot, dateInput.value, pht)) {
        selectedSlot = "";
        timeSlotInput.value = "";
        renderSlots();
        updateSummary();
        showAlert(
            `That time slot has already passed today (${pht.formattedTime} PHT). Pick a later slot or a future date.`,
            "error"
        );
        return;
    }

    try {
        const response = await fetch(API_APPOINTMENTS_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
                fullName,
                email,
                teacher: selectedTeacher,
                reason: selectedReason,
                appointmentDate: dateInput.value,
                timeSlot: selectedSlot,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Could not confirm booking.", "error");
            return;
        }

        selectedSlot = "";
        timeSlotInput.value = "";
        updateSummary();

        showAlert(
            `Confirmed booking with ${data.teacher} (${data.reason}) on ${data.appointmentDate} at ${data.timeSlot}.`,
            "success"
        );
        await fetchAppointments();
    } catch {
        showAlert("Network error while confirming booking.", "error");
    }
});

async function cancelAppointment(id) {
    if (!authToken) {
        showAlert(
            "Verify your STI eLMS email with your one-time password before cancelling a booking.",
            "error"
        );
        return;
    }

    try {
        const response = await fetch(`${API_APPOINTMENTS_URL}/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${authToken}`,
            },
        });
        const data = await response.json();

        if (!response.ok) {
            showAlert(data.message || "Failed to cancel appointment.", "error");
            return;
        }

        showAlert(data.message || "Appointment cancelled.", "success");
        await fetchAppointments();
    } catch {
        showAlert("Network error while cancelling appointment.", "error");
    }
}

function showAlert(message, type) {
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;

    clearTimeout(showAlert.timeoutId);
    showAlert.timeoutId = setTimeout(() => {
        alertBox.classList.add("hidden");
    }, 6000);
}

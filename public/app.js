const API_APPOINTMENTS_URL = "/api/appointments";
const API_UNAVAILABLE_URL = "/api/unavailable";
const API_TIME_URL = "/api/time";
const API_CHECK_EMAIL_URL = "/api/auth/check-email";
const API_REGISTER_URL = "/api/auth/register";
const API_LOGIN_URL = "/api/auth/login";
const API_RESET_PW_URL = "/api/auth/reset-password";
const API_CHALLENGE_VERIFY_URL = "/api/auth/challenge/verify";
const API_LOGOUT_URL = "/api/auth/logout";

const ADMIN_TEST_EMAIL = "admin.test@baliwag.sti.edu.ph";
const ADMIN_TEST_PASSWORD = "AdminTest123!";
const ALL_TIME_SLOTS = [
    "9:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "1:00 PM",
    "2:00 PM",
    "3:00 PM",
    "4:00 PM",
];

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

const landingGate = document.getElementById("landingGate");
const authGate = document.getElementById("authGate");
const appShell = document.getElementById("appShell");

const authStepEmail = document.getElementById("authStepEmail");
const authStepPassword = document.getElementById("authStepPassword");
const authStepRegister = document.getElementById("authStepRegister");
const authStepReset = document.getElementById("authStepReset");
const authStepAuthenticator = document.getElementById("authStepAuthenticator");
const authSignInOptionsBar = document.getElementById("authSignInOptionsBar");
const signInOptionsMenu = document.getElementById("signInOptionsMenu");

const emailStepForm = document.getElementById("emailStepForm");
const gateEmailInput = document.getElementById("gateEmailInput");
const authEmailError = document.getElementById("authEmailError");
const emailNextBtn = document.getElementById("emailNextBtn");

const passwordStepForm = document.getElementById("passwordStepForm");
const passwordEmailDisplay = document.getElementById("passwordEmailDisplay");
const passwordStepHint = document.getElementById("passwordStepHint");
const gatePasswordInput = document.getElementById("gatePasswordInput");
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const authPasswordError = document.getElementById("authPasswordError");
const passwordSignInBtn = document.getElementById("passwordSignInBtn");

const registerStepForm = document.getElementById("registerStepForm");
const registerHintText = document.getElementById("registerHintText");
const registerNameInput = document.getElementById("registerNameInput");
const registerEmailInput = document.getElementById("registerEmailInput");
const registerPasswordInput = document.getElementById("registerPasswordInput");
const registerConfirmInput = document.getElementById("registerConfirmInput");
const authRegisterError = document.getElementById("authRegisterError");
const registerSubmitBtn = document.getElementById("registerSubmitBtn");

const resetStepForm = document.getElementById("resetStepForm");
const resetEmailInput = document.getElementById("resetEmailInput");
const resetOtpInput = document.getElementById("resetOtpInput");
const resetNewPasswordInput = document.getElementById("resetNewPasswordInput");
const authResetError = document.getElementById("authResetError");
const authResetSuccess = document.getElementById("authResetSuccess");
const resetSubmitBtn = document.getElementById("resetSubmitBtn");

const authenticatorEmailDisplay = document.getElementById("authenticatorEmailDisplay");
const gateQrDetails = document.getElementById("gateQrDetails");
const gateQrImage = document.getElementById("gateQrImage");
const gateSecretCode = document.getElementById("gateSecretCode");
const gateCopySecretBtn = document.getElementById("gateCopySecretBtn");
const mobileTotpForm = document.getElementById("mobileTotpForm");
const gateOtpInput = document.getElementById("gateOtpInput");
const authTotpError = document.getElementById("authTotpError");
const verifyGateOtpBtn = document.getElementById("verifyGateOtpBtn");
const moreInfoBtn = document.getElementById("moreInfoBtn");
const moreInfoBox = document.getElementById("moreInfoBox");

const bookingForm = document.getElementById("bookingForm");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const accountSectionTitle = document.getElementById("accountSectionTitle");
const accountSectionSubtitle = document.getElementById("accountSectionSubtitle");
const authStateLabel = document.getElementById("authStateLabel");
const verifiedBannerPrefix = document.getElementById("verifiedBannerPrefix");
const verifiedEmailText = document.getElementById("verifiedEmailText");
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

const navAdminLink = document.getElementById("navAdminLink");
const adminConsoleSection = document.getElementById("adminConsoleSection");
const adminUnavailableTeacher = document.getElementById("adminUnavailableTeacher");
const adminUnavailableDate = document.getElementById("adminUnavailableDate");
const adminUnavailableReason = document.getElementById("adminUnavailableReason");
const adminBlockDayBtn = document.getElementById("adminBlockDayBtn");
const adminClearDayBtn = document.getElementById("adminClearDayBtn");
const adminUnavailableSlotsGrid = document.getElementById("adminUnavailableSlotsGrid");
const adminUnavailableCount = document.getElementById("adminUnavailableCount");
const adminUnavailableList = document.getElementById("adminUnavailableList");

const declineModal = document.getElementById("declineModal");
const declineModalSummary = document.getElementById("declineModalSummary");
const declineModalForm = document.getElementById("declineModalForm");
const declineReasonInput = document.getElementById("declineReasonInput");
const confirmDeclineBtn = document.getElementById("confirmDeclineBtn");

const rescheduleModal = document.getElementById("rescheduleModal");
const rescheduleModalSummary = document.getElementById("rescheduleModalSummary");
const rescheduleModalForm = document.getElementById("rescheduleModalForm");
const rescheduleTeacherSelect = document.getElementById("rescheduleTeacherSelect");
const rescheduleDateInput = document.getElementById("rescheduleDateInput");
const rescheduleSlotsGrid = document.getElementById("rescheduleSlotsGrid");
const rescheduleNoteInput = document.getElementById("rescheduleNoteInput");
const rescheduleModalError = document.getElementById("rescheduleModalError");
const confirmRescheduleBtn = document.getElementById("confirmRescheduleBtn");

let allAppointments = [];
let allUnavailableSlots = [];
let authToken = "";
let verifiedEmail = "";
let userRole = "student";
let gateEmail = "";
let challengeToken = "";
let pendingDeclineId = null;
let pendingRescheduleAppt = null;
let rescheduleSelectedSlot = "";

let serverClockOffsetMs = 0;
let phtClockTickerId = null;
let phtSyncTickerId = null;
let lastRenderedPhtMinuteKey = "";
let selectedTeacher = "";
let selectedReason = "";
let selectedSlot = "";
let activeTeacherFilter = "all";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", () => {
    showView("landing");
});

function showView(viewName) {
    landingGate.classList.toggle("hidden", viewName !== "landing");
    authGate.classList.toggle("hidden", viewName !== "auth");
    appShell.classList.toggle("hidden", viewName !== "app");
    window.scrollTo({ top: 0, behavior: "auto" });
}

function openAuthFlow(stepName = "email") {
    showView("auth");
    showAuthStep(stepName);
    if (stepName === "email") {
        gateEmailInput.focus();
    } else if (stepName === "register") {
        registerNameInput.focus();
    }
}

document.getElementById("landingNavSignInBtn").addEventListener("click", () => {
    openAuthFlow("email");
});

document.getElementById("landingHeroSignInBtn").addEventListener("click", () => {
    openAuthFlow("email");
});

document.getElementById("landingFooterSignInBtn").addEventListener("click", () => {
    openAuthFlow("email");
});

document.getElementById("landingHeroCreateBtn").addEventListener("click", () => {
    registerHintText.textContent =
        "Set up your portal password, then pair your mobile Microsoft Authenticator app.";
    registerEmailInput.value = "";
    setInlineError(authRegisterError, null, "");
    openAuthFlow("register");
});

document.getElementById("backToLandingBtn").addEventListener("click", () => {
    challengeToken = "";
    setInlineError(authEmailError, gateEmailInput, "");
    setInlineError(authPasswordError, gatePasswordInput, "");
    setInlineError(authRegisterError, null, "");
    setInlineError(authResetError, null, "");
    setInlineError(authTotpError, gateOtpInput, "");
    showView("landing");
});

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

function setInlineError(el, inputEl, message) {
    if (message) {
        el.textContent = message;
        el.classList.remove("hidden");
        if (inputEl) {
            inputEl.classList.add("input-invalid");
            inputEl.setAttribute("aria-invalid", "true");
        }
    } else {
        el.textContent = "";
        el.classList.add("hidden");
        if (inputEl) {
            inputEl.classList.remove("input-invalid");
            inputEl.removeAttribute("aria-invalid");
        }
    }
}

function showAuthStep(stepName) {
    authStepEmail.classList.toggle("hidden", stepName !== "email");
    authStepPassword.classList.toggle("hidden", stepName !== "password");
    authStepRegister.classList.toggle("hidden", stepName !== "register");
    authStepReset.classList.toggle("hidden", stepName !== "reset");
    authStepAuthenticator.classList.toggle("hidden", stepName !== "authenticator");
    authSignInOptionsBar.classList.toggle("hidden", stepName !== "email");
    signInOptionsMenu.classList.add("hidden");
}

function enterAuthenticatorStep(data) {
    challengeToken = data.challengeToken;
    gateEmail = data.email;

    authenticatorEmailDisplay.textContent = data.email;
    gateQrImage.src = data.qrCodeDataUrl;
    gateSecretCode.textContent = data.secret;
    gateQrDetails.open = Boolean(data.needsPairing);

    gateOtpInput.value = "";
    setInlineError(authTotpError, gateOtpInput, "");
    moreInfoBox.classList.add("hidden");

    showAuthStep("authenticator");
    gateOtpInput.focus();
}

gateEmailInput.addEventListener("input", () => {
    setInlineError(authEmailError, gateEmailInput, "");
});

gatePasswordInput.addEventListener("input", () => {
    setInlineError(authPasswordError, gatePasswordInput, "");
});

gateOtpInput.addEventListener("input", () => {
    setInlineError(authTotpError, gateOtpInput, "");
});

authSignInOptionsBar.addEventListener("click", () => {
    signInOptionsMenu.classList.toggle("hidden");
});

document.getElementById("optPasswordSignIn").addEventListener("click", () => {
    signInOptionsMenu.classList.add("hidden");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("optCreateAccount").addEventListener("click", () => {
    registerHintText.textContent =
        "Set up your portal password, then pair your mobile Microsoft Authenticator app.";
    registerEmailInput.value = gateEmailInput.value.trim().toLowerCase();
    setInlineError(authRegisterError, null, "");
    showAuthStep("register");
    registerNameInput.focus();
});

async function signInAsAdminTestAccount() {
    signInOptionsMenu.classList.add("hidden");
    setInlineError(authEmailError, gateEmailInput, "");
    try {
        const response = await fetch(API_LOGIN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: ADMIN_TEST_EMAIL,
                password: ADMIN_TEST_PASSWORD,
            }),
        });
        const data = await response.json();
        if (!response.ok || !data.verified || !data.token) {
            setInlineError(
                authEmailError,
                gateEmailInput,
                data.message || "Unable to sign in with the admin test account."
            );
            return;
        }
        gateEmail = data.email;
        await completeSignIn(data);
    } catch {
        setInlineError(
            authEmailError,
            gateEmailInput,
            "Network error while signing in as Admin Test Account."
        );
    }
}

document.getElementById("optAdminTestSignIn").addEventListener("click", signInAsAdminTestAccount);
document.getElementById("quickAdminSignInLink").addEventListener("click", signInAsAdminTestAccount);

document.getElementById("goToRegisterBtn").addEventListener("click", () => {
    registerHintText.textContent =
        "Set up your portal password, then pair your mobile Microsoft Authenticator app.";
    registerEmailInput.value = gateEmailInput.value.trim().toLowerCase();
    setInlineError(authRegisterError, null, "");
    showAuthStep("register");
    registerNameInput.focus();
});

document.getElementById("goToResetBtn").addEventListener("click", () => {
    resetEmailInput.value = gateEmailInput.value.trim().toLowerCase();
    setInlineError(authResetError, null, "");
    authResetSuccess.classList.add("hidden");
    showAuthStep("reset");
    resetEmailInput.focus();
});

document.getElementById("forgotPasswordBtn").addEventListener("click", () => {
    resetEmailInput.value = gateEmail;
    setInlineError(authResetError, null, "");
    authResetSuccess.classList.add("hidden");
    showAuthStep("reset");
    resetOtpInput.focus();
});

document.getElementById("passwordBackBtn").addEventListener("click", () => {
    gatePasswordInput.value = "";
    setInlineError(authPasswordError, gatePasswordInput, "");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("switchAccountFromPwBtn").addEventListener("click", () => {
    gatePasswordInput.value = "";
    setInlineError(authPasswordError, gatePasswordInput, "");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("registerBackBtn").addEventListener("click", () => {
    setInlineError(authRegisterError, null, "");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("goToLoginFromRegBtn").addEventListener("click", () => {
    setInlineError(authRegisterError, null, "");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("resetBackBtn").addEventListener("click", () => {
    setInlineError(authResetError, null, "");
    authResetSuccess.classList.add("hidden");
    showAuthStep("email");
    gateEmailInput.focus();
});

document.getElementById("authBackToPasswordBtn").addEventListener("click", () => {
    challengeToken = "";
    gateOtpInput.value = "";
    passwordEmailDisplay.textContent = gateEmail;
    showAuthStep("password");
    gatePasswordInput.focus();
});

togglePasswordBtn.addEventListener("click", () => {
    const isHidden = gatePasswordInput.type === "password";
    gatePasswordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
});

moreInfoBtn.addEventListener("click", () => {
    moreInfoBox.classList.toggle("hidden");
});

gateCopySecretBtn.addEventListener("click", async () => {
    const secret = gateSecretCode.textContent.trim();
    if (!secret) {
        return;
    }
    try {
        await navigator.clipboard.writeText(secret);
        gateCopySecretBtn.textContent = "Copied";
        setTimeout(() => {
            gateCopySecretBtn.textContent = "Copy Key";
        }, 2000);
    } catch {
        gateCopySecretBtn.textContent = "Copy manually";
    }
});

emailStepForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = gateEmailInput.value.trim().toLowerCase();

    if (!isValidElmsEmailFormat(email)) {
        setInlineError(
            authEmailError,
            gateEmailInput,
            "Invalid STI eLMS account. Check the spelling and use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph)."
        );
        gateEmailInput.focus();
        return;
    }

    emailNextBtn.disabled = true;
    emailNextBtn.textContent = "Checking...";

    try {
        const response = await fetch(API_CHECK_EMAIL_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
        });
        const data = await response.json();

        if (!response.ok) {
            setInlineError(
                authEmailError,
                gateEmailInput,
                data.message || "Invalid STI eLMS account."
            );
            return;
        }

        gateEmail = data.email;
        setInlineError(authEmailError, gateEmailInput, "");

        if (data.exists) {
            passwordEmailDisplay.textContent = gateEmail;
            if (data.skipTotp || gateEmail === ADMIN_TEST_EMAIL) {
                passwordStepHint.textContent =
                    "Admin test account signs in directly with password — no Authenticator scan required.";
                passwordStepHint.classList.remove("hidden");
            } else {
                passwordStepHint.textContent = "";
                passwordStepHint.classList.add("hidden");
            }
            gatePasswordInput.value = "";
            setInlineError(authPasswordError, gatePasswordInput, "");
            showAuthStep("password");
            gatePasswordInput.focus();
        } else {
            registerEmailInput.value = gateEmail;
            registerNameInput.value = "";
            registerPasswordInput.value = "";
            registerConfirmInput.value = "";
            setInlineError(authRegisterError, null, "");
            registerHintText.textContent =
                "First time signing in with this eLMS account. Create your password below, then pair your mobile Authenticator app.";
            showAuthStep("register");
            registerNameInput.focus();
        }
    } catch {
        setInlineError(
            authEmailError,
            gateEmailInput,
            "Network error while checking your STI eLMS account."
        );
    } finally {
        emailNextBtn.disabled = false;
        emailNextBtn.textContent = "Next";
    }
});

passwordStepForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = gatePasswordInput.value;

    if (!password) {
        setInlineError(authPasswordError, gatePasswordInput, "Please enter your password.");
        gatePasswordInput.focus();
        return;
    }

    passwordSignInBtn.disabled = true;
    passwordSignInBtn.textContent = "Signing in...";

    try {
        const response = await fetch(API_LOGIN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: gateEmail, password }),
        });
        const data = await response.json();

        if (!response.ok) {
            setInlineError(
                authPasswordError,
                gatePasswordInput,
                data.message || "Your STI eLMS email or password is incorrect."
            );
            gatePasswordInput.focus();
            return;
        }

        gatePasswordInput.value = "";
        if (data.verified && data.token) {
            await completeSignIn(data);
            return;
        }
        enterAuthenticatorStep(data);
    } catch {
        setInlineError(
            authPasswordError,
            gatePasswordInput,
            "Network error while signing in."
        );
    } finally {
        passwordSignInBtn.disabled = false;
        passwordSignInBtn.textContent = "Sign in";
    }
});

registerStepForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fullName = registerNameInput.value.trim();
    const email = registerEmailInput.value.trim().toLowerCase();
    const password = registerPasswordInput.value;
    const confirm = registerConfirmInput.value;

    if (fullName.length < 2) {
        setInlineError(authRegisterError, registerNameInput, "Enter your full name.");
        registerNameInput.focus();
        return;
    }

    if (!isValidElmsEmailFormat(email)) {
        setInlineError(
            authRegisterError,
            registerEmailInput,
            "Invalid STI eLMS account. Use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph)."
        );
        registerEmailInput.focus();
        return;
    }

    if (password.length < 8) {
        setInlineError(
            authRegisterError,
            registerPasswordInput,
            "Password must be at least 8 characters long."
        );
        registerPasswordInput.focus();
        return;
    }

    if (password !== confirm) {
        setInlineError(
            authRegisterError,
            registerConfirmInput,
            "Passwords do not match."
        );
        registerConfirmInput.focus();
        return;
    }

    setInlineError(authRegisterError, null, "");
    registerSubmitBtn.disabled = true;
    registerSubmitBtn.textContent = "Creating...";

    try {
        const response = await fetch(API_REGISTER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName, email, password }),
        });
        const data = await response.json();

        if (!response.ok) {
            setInlineError(
                authRegisterError,
                null,
                data.message || "Unable to create account."
            );
            return;
        }

        registerPasswordInput.value = "";
        registerConfirmInput.value = "";
        enterAuthenticatorStep(data);
    } catch {
        setInlineError(
            authRegisterError,
            null,
            "Network error while creating your portal account."
        );
    } finally {
        registerSubmitBtn.disabled = false;
        registerSubmitBtn.textContent = "Create & Next";
    }
});

resetStepForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = resetEmailInput.value.trim().toLowerCase();
    const otpCode = resetOtpInput.value.replace(/\s+/g, "").trim();
    const newPassword = resetNewPasswordInput.value;

    authResetSuccess.classList.add("hidden");

    if (!isValidElmsEmailFormat(email)) {
        setInlineError(authResetError, resetEmailInput, "Enter a valid STI eLMS email.");
        resetEmailInput.focus();
        return;
    }

    if (!/^\d{6}$/.test(otpCode)) {
        setInlineError(
            authResetError,
            resetOtpInput,
            "Enter the 6-digit code from your mobile Authenticator app."
        );
        resetOtpInput.focus();
        return;
    }

    if (newPassword.length < 8) {
        setInlineError(
            authResetError,
            resetNewPasswordInput,
            "New password must be at least 8 characters long."
        );
        resetNewPasswordInput.focus();
        return;
    }

    resetSubmitBtn.disabled = true;
    resetSubmitBtn.textContent = "Updating...";

    try {
        const response = await fetch(API_RESET_PW_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, otpCode, newPassword }),
        });
        const data = await response.json();

        if (!response.ok) {
            setInlineError(
                authResetError,
                null,
                data.message || "Unable to reset password."
            );
            return;
        }

        setInlineError(authResetError, null, "");
        authResetSuccess.textContent = data.message;
        authResetSuccess.classList.remove("hidden");
        gateEmail = email;
        passwordEmailDisplay.textContent = email;
        resetOtpInput.value = "";
        resetNewPasswordInput.value = "";
    } catch {
        setInlineError(authResetError, null, "Network error while resetting password.");
    } finally {
        resetSubmitBtn.disabled = false;
        resetSubmitBtn.textContent = "Reset Password";
    }
});

mobileTotpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = gateOtpInput.value.replace(/\s+/g, "").trim();

    if (!/^\d{6}$/.test(code)) {
        setInlineError(
            authTotpError,
            gateOtpInput,
            "Enter the 6-digit code from your mobile Microsoft Authenticator app."
        );
        gateOtpInput.focus();
        return;
    }

    verifyGateOtpBtn.disabled = true;
    verifyGateOtpBtn.textContent = "Verifying...";

    try {
        const response = await fetch(API_CHALLENGE_VERIFY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                challengeToken,
                code,
            }),
        });
        const data = await response.json();

        if (!response.ok) {
            setInlineError(
                authTotpError,
                gateOtpInput,
                data.message || "Invalid or expired code from your mobile Authenticator app."
            );
            gateOtpInput.focus();
            return;
        }

        await completeSignIn(data);
    } catch {
        setInlineError(
            authTotpError,
            gateOtpInput,
            "Network error while verifying Authenticator code."
        );
    } finally {
        verifyGateOtpBtn.disabled = false;
        verifyGateOtpBtn.textContent = "Verify & Sign in";
    }
});

async function completeSignIn(data) {
    challengeToken = "";
    authToken = data.token;
    verifiedEmail = data.email;
    userRole = data.role === "admin" ? "admin" : "student";

    fullNameInput.value = data.fullName || "";
    emailInput.value = verifiedEmail;
    verifiedEmailText.textContent = verifiedEmail;

    const isAdmin = userRole === "admin";
    headerAuthStatus.textContent = isAdmin
        ? "Admin Test Account"
        : "eLMS Signed In";
    headerAuthStatus.className = "status-text status-verified";

    accountSectionTitle.textContent = isAdmin
        ? "01. Signed-In Admin Test Account"
        : "01. Signed-In STI eLMS Student Account";
    accountSectionSubtitle.textContent = isAdmin
        ? "Signed in with Admin Test Account credentials (Authenticator scan disabled for admin testing)."
        : "Authenticated with your STI eLMS password and mobile Microsoft Authenticator app.";
    authStateLabel.textContent = isAdmin
        ? "Admin Test Mode"
        : "Authenticator Verified";
    authStateLabel.className = isAdmin
        ? "inline-status inline-status-admin"
        : "inline-status inline-status-verified";
    verifiedBannerPrefix.textContent = isAdmin
        ? "Signed in as Admin Test Account: "
        : "Signed in and verified via mobile Authenticator as ";

    adminConsoleSection.classList.toggle("hidden", !isAdmin);
    navAdminLink.classList.toggle("hidden", !isAdmin);

    showView("app");

    await syncServerClock();
    setDefaultDateToToday();
    if (isAdmin) {
        const pht = getPhtNow();
        adminUnavailableDate.min = pht.date;
        adminUnavailableDate.value = pht.date;
    }
    renderSlots();
    updateSummary();
    startPhtClockTicker();
    await Promise.all([fetchAppointments(), fetchUnavailableSlots()]);

    showAlert(
        isAdmin
            ? `Signed in as Admin Test Account (${verifiedEmail}). Manage faculty unavailability, decline, or reschedule meetings below.`
            : `Signed in as ${verifiedEmail}. Choose a faculty teacher and consultation schedule below.`,
        "success"
    );
}

async function signOutUser() {
    if (authToken) {
        try {
            await fetch(API_LOGOUT_URL, {
                method: "POST",
                headers: { Authorization: `Bearer ${authToken}` },
            });
        } catch {
        }
    }

    if (phtClockTickerId !== null) {
        clearInterval(phtClockTickerId);
        phtClockTickerId = null;
    }
    if (phtSyncTickerId !== null) {
        clearInterval(phtSyncTickerId);
        phtSyncTickerId = null;
    }

    authToken = "";
    verifiedEmail = "";
    userRole = "student";
    challengeToken = "";
    allAppointments = [];
    allUnavailableSlots = [];
    closeDeclineModal();
    closeRescheduleModal();
    adminConsoleSection.classList.add("hidden");
    navAdminLink.classList.add("hidden");
    resetBookingSelections();

    gateEmailInput.value = gateEmail;
    gatePasswordInput.value = "";
    gateOtpInput.value = "";
    showView("landing");
}

document.getElementById("signOutBtn").addEventListener("click", signOutUser);
document.getElementById("switchAccountBannerBtn").addEventListener("click", () => {
    signOutUser().then(() => {
        openAuthFlow("email");
    });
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
    if (phtSyncTickerId !== null) {
        clearInterval(phtSyncTickerId);
    }
    updatePhtClockDisplay();
    phtClockTickerId = setInterval(() => {
        updatePhtClockDisplay();
    }, 1000);
    phtSyncTickerId = setInterval(() => {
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

fullNameInput.addEventListener("input", updateSummary);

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
    const unavailableSet = getUnavailableSlotsForTeacherDate(
        selectedTeacher,
        dateInput.value
    );
    const chosenDate = dateInput.value;
    const pht = getPhtNow();
    const allSlots = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];
    const openSlot = allSlots.find(
        (slot) =>
            !bookedSet.has(slot) &&
            !unavailableSet.has(slot) &&
            !isSlotPassed(slot, chosenDate, pht)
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
    const unavailableSet = getUnavailableSlotsForTeacherDate(teacher, dateInput.value);
    if (selectedSlot && (bookedSet.has(selectedSlot) || unavailableSet.has(selectedSlot))) {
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
        if (
            appt.status !== "Declined" &&
            appt.teacher === selectedTeacher &&
            appt.appointmentDate === chosenDate
        ) {
            booked.add(appt.timeSlot);
        }
    });
    return booked;
}

function getUnavailableSlotsForTeacherDate(teacher, chosenDate) {
    const blocked = new Map();
    if (!teacher || !chosenDate) {
        return blocked;
    }
    allUnavailableSlots.forEach((entry) => {
        if (entry.teacher === teacher && entry.date === chosenDate) {
            blocked.set(entry.timeSlot, entry);
        }
    });
    return blocked;
}

function renderSlots() {
    const bookedSet = getBookedSlotsForCurrentSelection();
    const unavailableMap = getUnavailableSlotsForTeacherDate(
        selectedTeacher,
        dateInput.value
    );
    const pht = getPhtNow();
    const chosenDate = dateInput.value;
    renderSlotGroup(morningSlotsGrid, MORNING_SLOTS, bookedSet, unavailableMap, chosenDate, pht);
    renderSlotGroup(afternoonSlotsGrid, AFTERNOON_SLOTS, bookedSet, unavailableMap, chosenDate, pht);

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

function renderSlotGroup(container, slots, bookedSet, unavailableMap, chosenDate, pht) {
    container.textContent = "";

    slots.forEach((slot) => {
        const isBooked = bookedSet.has(slot);
        const isUnavailable = !isBooked && unavailableMap.has(slot);
        const isPassed = !isBooked && !isUnavailable && isSlotPassed(slot, chosenDate, pht);
        const isDisabled = isBooked || isUnavailable || isPassed;
        const isSelected = !isDisabled && selectedSlot === slot;

        const button = document.createElement("button");
        button.type = "button";
        if (isPassed) {
            button.className = "slot-card slot-passed";
        } else if (isUnavailable) {
            button.className = "slot-card slot-unavailable";
            const reason = unavailableMap.get(slot)?.reason;
            if (reason) {
                button.title = reason;
            }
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
            : isUnavailable
            ? "Unavailable"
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
    summaryEmail.textContent = verifiedEmail || "—";
    summaryAuth.textContent = !authToken
        ? "Not verified"
        : userRole === "admin"
        ? "Admin Test (No Authenticator)"
        : "Verified (Mobile App)";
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
    if (!authToken) {
        return;
    }
    try {
        const response = await fetch(API_APPOINTMENTS_URL, {
            headers: {
                Authorization: `Bearer ${authToken}`,
            },
        });
        if (response.status === 401) {
            await signOutUser();
            return;
        }
        if (!response.ok) {
            throw new Error("Failed to load scheduled appointments.");
        }
        allAppointments = await response.json();
        renderAppointments();
        renderSlots();
        if (userRole === "admin") {
            renderAdminUnavailableSlots();
        }
    } catch {
        showAlert("Unable to load scheduled appointments from server.", "error");
    }
}

async function fetchUnavailableSlots() {
    if (!authToken) {
        return;
    }
    try {
        const response = await fetch(API_UNAVAILABLE_URL, {
            headers: {
                Authorization: `Bearer ${authToken}`,
            },
        });
        if (response.status === 401) {
            await signOutUser();
            return;
        }
        if (!response.ok) {
            throw new Error("Failed to load unavailability.");
        }
        allUnavailableSlots = await response.json();
        renderSlots();
        if (userRole === "admin") {
            renderAdminUnavailableSlots();
            renderAdminUnavailableList();
        }
    } catch {
        showAlert("Unable to load unavailability schedule from server.", "error");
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
            appt.reason.toLowerCase().includes(searchQuery) ||
            (appt.status || "Scheduled").toLowerCase().includes(searchQuery);
        return matchesTeacher && matchesSearch;
    });

    appointmentCount.textContent = `${allAppointments.length} Scheduled`;
    tableBody.textContent = "";

    if (filtered.length === 0) {
        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 9;
        emptyCell.className = "empty-state";
        emptyCell.textContent =
            allAppointments.length === 0
                ? "No consultations scheduled yet. Confirm your first booking above."
                : "No scheduled consultations match your current filter.";
        emptyRow.appendChild(emptyCell);
        tableBody.appendChild(emptyRow);
        return;
    }

    filtered.forEach((appt) => {
        const row = document.createElement("tr");
        const status = appt.status || "Scheduled";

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

        const statusCell = document.createElement("td");
        const pill = document.createElement("span");
        pill.className = `status-pill status-pill-${status.toLowerCase()}`;
        pill.textContent = status;
        statusCell.appendChild(pill);
        if (appt.adminNote) {
            const noteSpan = document.createElement("span");
            noteSpan.className = "status-note";
            noteSpan.textContent = appt.adminNote;
            statusCell.appendChild(noteSpan);
        }

        const actionCell = document.createElement("td");
        actionCell.className = "col-action";
        const actionsGroup = document.createElement("div");
        actionsGroup.className = "row-actions-group";

        if (userRole === "admin") {
            const rescheduleBtn = document.createElement("button");
            rescheduleBtn.type = "button";
            rescheduleBtn.className = "btn-reschedule-row";
            rescheduleBtn.textContent = "Reschedule";
            rescheduleBtn.addEventListener("click", () => openRescheduleModal(appt));
            actionsGroup.appendChild(rescheduleBtn);

            if (status !== "Declined") {
                const declineBtn = document.createElement("button");
                declineBtn.type = "button";
                declineBtn.className = "btn-decline-row";
                declineBtn.textContent = "Decline";
                declineBtn.addEventListener("click", () => openDeclineModal(appt));
                actionsGroup.appendChild(declineBtn);
            }
        }

        if (userRole === "admin" || appt.email === verifiedEmail) {
            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn-cancel-row";
            cancelBtn.textContent = "Cancel";
            cancelBtn.addEventListener("click", () => cancelAppointment(appt.id));
            actionsGroup.appendChild(cancelBtn);
        }

        actionCell.appendChild(actionsGroup);

        row.appendChild(idCell);
        row.appendChild(nameCell);
        row.appendChild(emailCell);
        row.appendChild(teacherCell);
        row.appendChild(reasonCell);
        row.appendChild(dateCell);
        row.appendChild(slotCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!authToken) {
        showAlert("Sign in and verify with your mobile Authenticator app first.", "error");
        return;
    }

    const fullName = fullNameInput.value.trim();
    if (!fullName) {
        showAlert("Enter your full name.", "error");
        fullNameInput.focus();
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
        showAlert("Sign in first before cancelling a booking.", "error");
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

/* ---------------- Admin Unavailability Console ---------------- */

adminUnavailableTeacher.addEventListener("change", renderAdminUnavailableSlots);
adminUnavailableDate.addEventListener("change", () => {
    const pht = getPhtNow();
    adminUnavailableDate.min = pht.date;
    if (adminUnavailableDate.value && adminUnavailableDate.value < pht.date) {
        adminUnavailableDate.value = pht.date;
        showAlert(`Past dates cannot be marked unavailable. Today in PHT is ${pht.date}.`, "error");
    }
    renderAdminUnavailableSlots();
});

function renderAdminUnavailableSlots() {
    if (userRole !== "admin") {
        return;
    }
    const teacher = adminUnavailableTeacher.value;
    const chosenDate = adminUnavailableDate.value;
    const pht = getPhtNow();
    const unavailableMap = getUnavailableSlotsForTeacherDate(teacher, chosenDate);

    const bookedBySlot = new Map();
    allAppointments.forEach((appt) => {
        if (
            appt.status !== "Declined" &&
            appt.teacher === teacher &&
            appt.appointmentDate === chosenDate
        ) {
            bookedBySlot.set(appt.timeSlot, appt);
        }
    });

    adminUnavailableSlotsGrid.textContent = "";

    ALL_TIME_SLOTS.forEach((slot) => {
        const blockedEntry = unavailableMap.get(slot);
        const bookedAppt = bookedBySlot.get(slot);
        const isPassed = isSlotPassed(slot, chosenDate, pht);

        const button = document.createElement("button");
        button.type = "button";

        if (blockedEntry) {
            button.className = "slot-card slot-unavailable";
            button.title = blockedEntry.reason || "Click to restore open";
        } else if (isPassed) {
            button.className = "slot-card slot-passed";
            button.disabled = true;
        } else {
            button.className = "slot-card";
        }

        const timeSpan = document.createElement("span");
        timeSpan.className = "slot-time";
        timeSpan.textContent = slot;

        const statusSpan = document.createElement("span");
        statusSpan.className = "slot-status";
        if (blockedEntry) {
            statusSpan.textContent = "Unavailable";
        } else if (bookedAppt) {
            statusSpan.textContent = `Booked (#${bookedAppt.id})`;
        } else if (isPassed) {
            statusSpan.textContent = "Passed";
        } else {
            statusSpan.textContent = "Open";
        }

        const barSpan = document.createElement("span");
        barSpan.className = "slot-bar";

        button.appendChild(timeSpan);
        button.appendChild(statusSpan);
        button.appendChild(barSpan);

        if (!isPassed || blockedEntry) {
            button.addEventListener("click", () => {
                if (blockedEntry) {
                    removeUnavailableSlot(blockedEntry.id);
                } else {
                    markSlotsUnavailable(teacher, chosenDate, [slot]);
                }
            });
        }

        adminUnavailableSlotsGrid.appendChild(button);
    });
}

function renderAdminUnavailableList() {
    adminUnavailableCount.textContent = `${allUnavailableSlots.length} Blocked`;
    adminUnavailableList.textContent = "";

    if (allUnavailableSlots.length === 0) {
        const empty = document.createElement("li");
        empty.className = "admin-blocked-empty";
        empty.textContent = "No unavailable dates or time slots configured yet.";
        adminUnavailableList.appendChild(empty);
        return;
    }

    allUnavailableSlots.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "admin-blocked-item";

        const meta = document.createElement("div");
        meta.className = "admin-blocked-meta";

        const strong = document.createElement("strong");
        strong.textContent = entry.teacher;

        const when = document.createElement("span");
        when.className = "mono-text";
        when.textContent = `${entry.date} · ${entry.timeSlot}`;

        meta.appendChild(strong);
        meta.appendChild(when);

        if (entry.reason) {
            const reasonSpan = document.createElement("span");
            reasonSpan.className = "admin-blocked-reason";
            reasonSpan.textContent = `— ${entry.reason}`;
            meta.appendChild(reasonSpan);
        }

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn-cancel-row";
        removeBtn.textContent = "Remove";
        removeBtn.addEventListener("click", () => removeUnavailableSlot(entry.id));

        li.appendChild(meta);
        li.appendChild(removeBtn);
        adminUnavailableList.appendChild(li);
    });
}

async function markSlotsUnavailable(teacher, chosenDate, slots) {
    if (!authToken || userRole !== "admin") {
        return;
    }
    const reason = adminUnavailableReason.value.trim();
    try {
        const response = await fetch(API_UNAVAILABLE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
                teacher,
                date: chosenDate,
                timeSlots: slots,
                reason: reason || undefined,
            }),
        });
        const data = await response.json();
        if (!response.ok) {
            showAlert(data.message || "Could not mark slot unavailable.", "error");
            return;
        }
        showAlert(data.message || "Slot marked unavailable.", "success");
        await fetchUnavailableSlots();
    } catch {
        showAlert("Network error while updating unavailability.", "error");
    }
}

async function removeUnavailableSlot(id) {
    if (!authToken || userRole !== "admin") {
        return;
    }
    try {
        const response = await fetch(`${API_UNAVAILABLE_URL}/${id}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${authToken}`,
            },
        });
        const data = await response.json();
        if (!response.ok) {
            showAlert(data.message || "Could not remove unavailability block.", "error");
            return;
        }
        showAlert(data.message || "Slot reopened.", "success");
        await fetchUnavailableSlots();
    } catch {
        showAlert("Network error while removing unavailability block.", "error");
    }
}

adminBlockDayBtn.addEventListener("click", () => {
    const teacher = adminUnavailableTeacher.value;
    const chosenDate = adminUnavailableDate.value;
    const pht = getPhtNow();
    const eligibleSlots = ALL_TIME_SLOTS.filter(
        (slot) => !isSlotPassed(slot, chosenDate, pht)
    );
    if (eligibleSlots.length === 0) {
        showAlert("All slots for today (PHT) have already passed. Pick a future date.", "error");
        return;
    }
    markSlotsUnavailable(teacher, chosenDate, eligibleSlots);
});

adminClearDayBtn.addEventListener("click", async () => {
    if (!authToken || userRole !== "admin") {
        return;
    }
    const teacher = adminUnavailableTeacher.value;
    const chosenDate = adminUnavailableDate.value;
    try {
        const params = new URLSearchParams({ teacher, date: chosenDate });
        const response = await fetch(`${API_UNAVAILABLE_URL}?${params.toString()}`, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${authToken}`,
            },
        });
        const data = await response.json();
        if (!response.ok) {
            showAlert(data.message || "Could not clear day.", "error");
            return;
        }
        showAlert(data.message || "Cleared day unavailability.", "success");
        await fetchUnavailableSlots();
    } catch {
        showAlert("Network error while clearing day.", "error");
    }
});

/* ---------------- Decline Modal ---------------- */

function openDeclineModal(appt) {
    pendingDeclineId = appt.id;
    declineModalSummary.textContent = `#${appt.id} · ${appt.fullName} with ${appt.teacher} on ${appt.appointmentDate} at ${appt.timeSlot} (${appt.reason})`;
    declineReasonInput.value = "";
    declineModal.classList.remove("hidden");
    declineReasonInput.focus();
}

function closeDeclineModal() {
    pendingDeclineId = null;
    declineModal.classList.add("hidden");
}

document.getElementById("closeDeclineModalBtn").addEventListener("click", closeDeclineModal);
document.getElementById("cancelDeclineModalBtn").addEventListener("click", closeDeclineModal);
declineModal.addEventListener("click", (event) => {
    if (event.target === declineModal) {
        closeDeclineModal();
    }
});

declineModalForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pendingDeclineId === null || !authToken) {
        return;
    }
    confirmDeclineBtn.disabled = true;
    confirmDeclineBtn.textContent = "Declining...";
    try {
        const response = await fetch(
            `${API_APPOINTMENTS_URL}/${pendingDeclineId}/decline`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify({
                    reason: declineReasonInput.value.trim(),
                }),
            }
        );
        const data = await response.json();
        if (!response.ok) {
            showAlert(data.message || "Failed to decline appointment.", "error");
            return;
        }
        closeDeclineModal();
        showAlert(
            `Declined appointment #${data.id} (${data.fullName} · ${data.appointmentDate} ${data.timeSlot}).`,
            "success"
        );
        await fetchAppointments();
    } catch {
        showAlert("Network error while declining appointment.", "error");
    } finally {
        confirmDeclineBtn.disabled = false;
        confirmDeclineBtn.textContent = "Confirm Decline";
    }
});

/* ---------------- Reschedule Modal ---------------- */

function openRescheduleModal(appt) {
    pendingRescheduleAppt = appt;
    rescheduleSelectedSlot = appt.timeSlot;
    rescheduleModalSummary.textContent = `Current schedule: #${appt.id} · ${appt.fullName} with ${appt.teacher} on ${appt.appointmentDate} at ${appt.timeSlot}`;
    rescheduleTeacherSelect.value = appt.teacher;

    const pht = getPhtNow();
    rescheduleDateInput.min = pht.date;
    rescheduleDateInput.value =
        appt.appointmentDate >= pht.date ? appt.appointmentDate : pht.date;
    rescheduleNoteInput.value = "";
    rescheduleModalError.textContent = "";
    rescheduleModalError.classList.add("hidden");

    renderRescheduleSlots();
    rescheduleModal.classList.remove("hidden");
}

function closeRescheduleModal() {
    pendingRescheduleAppt = null;
    rescheduleSelectedSlot = "";
    rescheduleModal.classList.add("hidden");
}

document.getElementById("closeRescheduleModalBtn").addEventListener("click", closeRescheduleModal);
document.getElementById("cancelRescheduleModalBtn").addEventListener("click", closeRescheduleModal);
rescheduleModal.addEventListener("click", (event) => {
    if (event.target === rescheduleModal) {
        closeRescheduleModal();
    }
});

rescheduleTeacherSelect.addEventListener("change", () => {
    rescheduleSelectedSlot = "";
    renderRescheduleSlots();
});

rescheduleDateInput.addEventListener("change", () => {
    const pht = getPhtNow();
    rescheduleDateInput.min = pht.date;
    if (rescheduleDateInput.value && rescheduleDateInput.value < pht.date) {
        rescheduleDateInput.value = pht.date;
    }
    rescheduleSelectedSlot = "";
    renderRescheduleSlots();
});

function renderRescheduleSlots() {
    if (!pendingRescheduleAppt) {
        return;
    }
    const teacher = rescheduleTeacherSelect.value;
    const chosenDate = rescheduleDateInput.value;
    const pht = getPhtNow();
    const unavailableMap = getUnavailableSlotsForTeacherDate(teacher, chosenDate);

    const bookedSet = new Set();
    allAppointments.forEach((appt) => {
        if (
            appt.id !== pendingRescheduleAppt.id &&
            appt.status !== "Declined" &&
            appt.teacher === teacher &&
            appt.appointmentDate === chosenDate
        ) {
            bookedSet.add(appt.timeSlot);
        }
    });

    rescheduleSlotsGrid.textContent = "";

    ALL_TIME_SLOTS.forEach((slot) => {
        const isBooked = bookedSet.has(slot);
        const isUnavailable = !isBooked && unavailableMap.has(slot);
        const isPassed = !isBooked && !isUnavailable && isSlotPassed(slot, chosenDate, pht);
        const isDisabled = isBooked || isUnavailable || isPassed;
        const isSelected = !isDisabled && rescheduleSelectedSlot === slot;

        const button = document.createElement("button");
        button.type = "button";
        if (isPassed) {
            button.className = "slot-card slot-passed";
        } else if (isUnavailable) {
            button.className = "slot-card slot-unavailable";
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
            : isUnavailable
            ? "Unavailable"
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
            button.addEventListener("click", () => {
                rescheduleSelectedSlot = slot;
                rescheduleModalError.classList.add("hidden");
                renderRescheduleSlots();
            });
        }

        rescheduleSlotsGrid.appendChild(button);
    });
}

rescheduleModalForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!pendingRescheduleAppt || !authToken) {
        return;
    }

    const teacher = rescheduleTeacherSelect.value;
    const newDate = rescheduleDateInput.value;
    const newSlot = rescheduleSelectedSlot;

    if (!newDate || !newSlot) {
        rescheduleModalError.textContent = "Please select a new date and an open time slot.";
        rescheduleModalError.classList.remove("hidden");
        return;
    }

    confirmRescheduleBtn.disabled = true;
    confirmRescheduleBtn.textContent = "Saving...";
    try {
        const response = await fetch(
            `${API_APPOINTMENTS_URL}/${pendingRescheduleAppt.id}/reschedule`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify({
                    teacher,
                    appointmentDate: newDate,
                    timeSlot: newSlot,
                    adminNote: rescheduleNoteInput.value.trim() || undefined,
                }),
            }
        );
        const data = await response.json();
        if (!response.ok) {
            rescheduleModalError.textContent =
                data.message || "Could not reschedule meeting.";
            rescheduleModalError.classList.remove("hidden");
            return;
        }
        closeRescheduleModal();
        showAlert(
            `Rescheduled appointment #${data.id} to ${data.teacher} on ${data.appointmentDate} at ${data.timeSlot}.`,
            "success"
        );
        await fetchAppointments();
    } catch {
        rescheduleModalError.textContent = "Network error while saving new schedule.";
        rescheduleModalError.classList.remove("hidden");
    } finally {
        confirmRescheduleBtn.disabled = false;
        confirmRescheduleBtn.textContent = "Save New Schedule";
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        if (!declineModal.classList.contains("hidden")) {
            closeDeclineModal();
        }
        if (!rescheduleModal.classList.contains("hidden")) {
            closeRescheduleModal();
        }
    }
});

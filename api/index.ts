import express from "express";
import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";
import path from "node:path";
import QRCode from "qrcode";

type UserRole = "student" | "admin";
type AppointmentStatus = "Scheduled" | "Declined" | "Rescheduled";

interface Appointment {
  id: number;
  fullName: string;
  email: string;
  teacher: string;
  reason: string;
  appointmentDate: string;
  timeSlot: string;
  status: AppointmentStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

interface UnavailableSlot {
  id: number;
  teacher: string;
  date: string;
  timeSlot: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

interface UserAccount {
  email: string;
  fullName: string;
  role: UserRole;
  skipTotp?: boolean;
  passwordSalt: string;
  passwordHash: string;
  totpSecret: string;
  totpPaired: boolean;
  failedPasswordAttempts: number;
  passwordLockedUntil: number;
  createdAt: string;
}

interface AuthChallenge {
  id: string;
  email: string;
  fullName: string;
  failedAttempts: number;
  lockedUntil: number;
  expiresAt: number;
}

interface SessionPayload {
  sid: string;
  email: string;
  fullName: string;
  role: UserRole;
  exp: number;
}

interface PhtClockInfo {
  serverTimestampMs: number;
  date: string;
  hour24: number;
  minute: number;
  minutesSinceMidnight: number;
  formattedDate: string;
  formattedTime: string;
  timezone: string;
}

const ALLOWED_TEACHERS = [
  "Jayson Villafuerte",
  "Kar-el Paulino",
  "Jerome Ocampo",
] as const;

const ALLOWED_REASONS = [
  "Signing Clearance or Forms",
  "Submitting Excuse Letters or Medical Certificates",
  "Recommendation Letters",
] as const;

const ALLOWED_TIME_SLOTS = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
] as const;

const SLOT_MINUTES_MAP: Record<(typeof ALLOWED_TIME_SLOTS)[number], number> = {
  "9:00 AM": 9 * 60,
  "10:00 AM": 10 * 60,
  "11:00 AM": 11 * 60,
  "12:00 PM": 12 * 60,
  "1:00 PM": 13 * 60,
  "2:00 PM": 14 * 60,
  "3:00 PM": 15 * 60,
  "4:00 PM": 16 * 60,
};

const PHT_TIME_ZONE = "Asia/Manila";
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const ELMS_EMAIL_REGEX =
  /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@([a-zA-Z0-9-]+\.)*sti\.edu\.ph$/i;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const CHALLENGE_TTL_MS = 10 * 60 * 1000;
const LOCKOUT_MS = 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const TOTP_PERIOD_SECONDS = 30;
const AUTH_SIGNING_SECRET =
  process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));

const ADMIN_TEST_EMAIL = "admin.test@baliwag.sti.edu.ph";
const ADMIN_TEST_PASSWORD = "AdminTest123!";
const ADMIN_TEST_NAME = "Admin Test Account";

const appointments: Appointment[] = [];
const unavailableSlots: UnavailableSlot[] = [];
const userStore = new Map<string, UserAccount>();
const challengeStore = new Map<string, AuthChallenge>();
const revokedSessionIds = new Set<string>();
let nextId = 1;
let nextUnavailableId = 1;

function isBlank(value: unknown): boolean {
  return typeof value !== "string" || value.trim().length === 0;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidElmsEmail(email: string): boolean {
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

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPasswordHash(
  password: string,
  salt: string,
  storedHex: string
): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, "hex");
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

function decodeBase32(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) {
      continue;
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

function getCurrentStepInfo(): { step: number; remainingSeconds: number } {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const step = Math.floor(nowSeconds / TOTP_PERIOD_SECONDS);
  const elapsed = nowSeconds % TOTP_PERIOD_SECONDS;
  const remainingSeconds = TOTP_PERIOD_SECONDS - elapsed;
  return { step, remainingSeconds };
}

function generateTotpCode(secret: string, timeStep: number): string {
  const key = decodeBase32(secret);
  const counter = Buffer.alloc(8);
  const high = Math.floor(timeStep / 0x100000000);
  const low = timeStep >>> 0;
  counter.writeUInt32BE(high, 0);
  counter.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, "0");
}

function verifyTotpCode(secret: string, code: string): boolean {
  const { step: currentStep } = getCurrentStepInfo();
  for (let drift = -1; drift <= 1; drift++) {
    const expected = generateTotpCode(secret, currentStep + drift);
    if (safeEqualStrings(code, expected)) {
      return true;
    }
  }
  return false;
}

function signToken(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", AUTH_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySignedToken<T extends { exp?: number }>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, sig] = parts;
  if (!encoded || !sig) {
    return null;
  }
  const expectedSig = crypto
    .createHmac("sha256", AUTH_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");
  if (!safeEqualStrings(sig, expectedSig)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getVerifiedSession(req: Request): SessionPayload | null {
  const authHeader = req.header("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }
  const payload = verifySignedToken<SessionPayload>(token);
  if (!payload || revokedSessionIds.has(payload.sid)) {
    return null;
  }
  return payload;
}

async function buildChallengeResponse(
  user: UserAccount,
  challenge: AuthChallenge
) {
  const issuer = "STI eLMS Consultation";
  const label = encodeURIComponent(`${issuer}:${user.email}`);
  const otpauthUrl = `otpauth://totp/${label}?secret=${user.totpSecret}&issuer=${encodeURIComponent(
    issuer
  )}&algorithm=SHA1&digits=6&period=30`;

  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 192,
    margin: 1,
    color: {
      dark: "#003B73",
      light: "#FFFFFF",
    },
  });

  const challengeToken = signToken({
    cid: challenge.id,
    email: user.email,
    exp: challenge.expiresAt,
  });

  return {
    challengeToken,
    email: user.email,
    fullName: user.fullName,
    needsPairing: !user.totpPaired,
    secret: user.totpSecret,
    qrCodeDataUrl,
  };
}

function createAuthChallenge(user: UserAccount): AuthChallenge {
  const challenge: AuthChallenge = {
    id: crypto.randomBytes(16).toString("hex"),
    email: user.email,
    fullName: user.fullName,
    failedAttempts: 0,
    lockedUntil: 0,
    expiresAt: Date.now() + CHALLENGE_TTL_MS,
  };
  challengeStore.set(challenge.id, challenge);
  return challenge;
}

function getPhtClockInfo(now: Date = new Date()): PhtClockInfo {
  const partsFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: PHT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = partsFormatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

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
    hour12: true,
  }).format(now);

  return {
    serverTimestampMs: now.getTime(),
    date,
    hour24,
    minute,
    minutesSinceMidnight: hour24 * 60 + minute,
    formattedDate,
    formattedTime,
    timezone: PHT_TIME_ZONE,
  };
}

function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

function getPhtOffsetDate(daysFromToday: number): string {
  const future = new Date(Date.now() + daysFromToday * 24 * 60 * 60 * 1000);
  return getPhtClockInfo(future).date;
}

function seedInitialData(): void {
  const adminSalt = crypto.randomBytes(16).toString("hex");
  const adminUser: UserAccount = {
    email: ADMIN_TEST_EMAIL,
    fullName: ADMIN_TEST_NAME,
    role: "admin",
    skipTotp: true,
    passwordSalt: adminSalt,
    passwordHash: hashPassword(ADMIN_TEST_PASSWORD, adminSalt),
    totpSecret: encodeBase32(crypto.randomBytes(20)),
    totpPaired: true,
    failedPasswordAttempts: 0,
    passwordLockedUntil: 0,
    createdAt: new Date().toISOString(),
  };
  userStore.set(ADMIN_TEST_EMAIL, adminUser);

  const tomorrow = getPhtOffsetDate(1);
  const dayAfter = getPhtOffsetDate(2);
  appointments.push(
    {
      id: nextId++,
      fullName: "Juan Dela Cruz",
      email: "delacruz.12345@baliwag.sti.edu.ph",
      teacher: "Jayson Villafuerte",
      reason: "Signing Clearance or Forms",
      appointmentDate: tomorrow,
      timeSlot: "10:00 AM",
      status: "Scheduled",
      createdAt: new Date().toISOString(),
    },
    {
      id: nextId++,
      fullName: "Maria Santos",
      email: "santos.67890@baliwag.sti.edu.ph",
      teacher: "Kar-el Paulino",
      reason: "Recommendation Letters",
      appointmentDate: dayAfter,
      timeSlot: "2:00 PM",
      status: "Scheduled",
      createdAt: new Date().toISOString(),
    }
  );
}

seedInitialData();

app.post("/api/auth/check-email", (req: Request, res: Response) => {
  const rawEmail = req.body?.email;
  if (isBlank(rawEmail)) {
    res.status(400).json({
      message:
        "Enter your STI eLMS email address (e.g., delacruz.12345@baliwag.sti.edu.ph).",
    });
    return;
  }

  const email = normalizeEmail(rawEmail as string);
  if (!isValidElmsEmail(email)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS account. Check the spelling and use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).",
    });
    return;
  }

  const existing = userStore.get(email);
  res.json({
    email,
    exists: Boolean(existing),
    skipTotp: Boolean(existing?.skipTotp || existing?.role === "admin"),
  });
});

app.post("/api/auth/register", async (req: Request, res: Response) => {
  const rawFullName = req.body?.fullName;
  const rawEmail = req.body?.email;
  const rawPassword = req.body?.password;

  if (isBlank(rawFullName) || isBlank(rawEmail) || isBlank(rawPassword)) {
    res.status(400).json({
      message: "Full name, STI eLMS email, and password are required.",
    });
    return;
  }

  const fullName = (rawFullName as string).trim();
  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({
      message: "Full name must be between 2 and 100 characters.",
    });
    return;
  }

  const email = normalizeEmail(rawEmail as string);
  if (!isValidElmsEmail(email)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS account. Check the spelling and use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).",
    });
    return;
  }

  const password = rawPassword as string;
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({
      message: "Password must be at least 8 characters long.",
    });
    return;
  }

  if (userStore.has(email)) {
    res.status(409).json({
      message:
        "This STI eLMS account is already registered. Sign in with your password.",
    });
    return;
  }

  const passwordSalt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, passwordSalt);
  const totpSecret = encodeBase32(crypto.randomBytes(20));

  const user: UserAccount = {
    email,
    fullName,
    role: "student",
    passwordSalt,
    passwordHash,
    totpSecret,
    totpPaired: false,
    failedPasswordAttempts: 0,
    passwordLockedUntil: 0,
    createdAt: new Date().toISOString(),
  };

  userStore.set(email, user);
  const challenge = createAuthChallenge(user);

  try {
    const payload = await buildChallengeResponse(user, challenge);
    res.status(201).json(payload);
  } catch {
    res.status(500).json({
      message: "Unable to initialize mobile Authenticator verification.",
    });
  }
});

app.post("/api/auth/login", async (req: Request, res: Response) => {
  const rawEmail = req.body?.email;
  const rawPassword = req.body?.password;

  if (isBlank(rawEmail) || isBlank(rawPassword)) {
    res.status(400).json({
      message: "STI eLMS email and password are required.",
    });
    return;
  }

  const email = normalizeEmail(rawEmail as string);
  if (!isValidElmsEmail(email)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS account. Check the spelling and use a valid STI eLMS email.",
    });
    return;
  }

  const user = userStore.get(email);
  if (!user) {
    res.status(401).json({
      message:
        "No account found for this STI eLMS email. Select Create one to set up your password.",
    });
    return;
  }

  const now = Date.now();
  if (user.passwordLockedUntil > now) {
    const remaining = Math.ceil((user.passwordLockedUntil - now) / 1000);
    res.status(429).json({
      message: `Too many failed sign-in attempts. Try again in ${remaining} seconds.`,
    });
    return;
  }

  const password = rawPassword as string;
  if (!verifyPasswordHash(password, user.passwordSalt, user.passwordHash)) {
    user.failedPasswordAttempts += 1;
    if (user.passwordLockedUntil === 0 && user.failedPasswordAttempts >= MAX_FAILED_ATTEMPTS) {
      user.passwordLockedUntil = now + LOCKOUT_MS;
      user.failedPasswordAttempts = 0;
    }
    res.status(401).json({
      message: "Your STI eLMS email or password is incorrect.",
    });
    return;
  }

  user.failedPasswordAttempts = 0;
  user.passwordLockedUntil = 0;

  if (user.role === "admin" || user.skipTotp) {
    const sessionPayload: SessionPayload = {
      sid: crypto.randomBytes(16).toString("hex"),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      exp: now + SESSION_TTL_MS,
    };
    const token = signToken(sessionPayload);
    res.json({
      verified: true,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      skipTotp: true,
      token,
    });
    return;
  }

  const challenge = createAuthChallenge(user);

  try {
    const payload = await buildChallengeResponse(user, challenge);
    res.json(payload);
  } catch {
    res.status(500).json({
      message: "Unable to initialize mobile Authenticator verification.",
    });
  }
});

app.post("/api/auth/reset-password", (req: Request, res: Response) => {
  const rawEmail = req.body?.email;
  const rawOtpCode = req.body?.otpCode;
  const rawNewPassword = req.body?.newPassword;

  if (isBlank(rawEmail) || isBlank(rawOtpCode) || isBlank(rawNewPassword)) {
    res.status(400).json({
      message:
        "STI eLMS email, 6-digit Microsoft Authenticator code, and new password are required.",
    });
    return;
  }

  const email = normalizeEmail(rawEmail as string);
  if (!isValidElmsEmail(email)) {
    res.status(400).json({
      message: "Invalid STI eLMS account.",
    });
    return;
  }

  const user = userStore.get(email);
  if (!user) {
    res.status(404).json({
      message: "No portal account found for this STI eLMS email.",
    });
    return;
  }

  const code = (rawOtpCode as string).replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(code) || !verifyTotpCode(user.totpSecret, code)) {
    res.status(401).json({
      message:
        "Invalid or expired 6-digit code from your mobile Authenticator app.",
    });
    return;
  }

  const newPassword = rawNewPassword as string;
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({
      message: "New password must be at least 8 characters long.",
    });
    return;
  }

  const salt = crypto.randomBytes(16).toString("hex");
  user.passwordSalt = salt;
  user.passwordHash = hashPassword(newPassword, salt);
  user.failedPasswordAttempts = 0;
  user.passwordLockedUntil = 0;

  res.json({
    message: "Password updated. You can now sign in with your new password.",
  });
});

app.post("/api/auth/challenge/verify", (req: Request, res: Response) => {
  const rawToken = req.body?.challengeToken;
  const rawCode = req.body?.code;

  if (isBlank(rawToken) || isBlank(rawCode)) {
    res.status(400).json({
      message:
        "Enter the 6-digit code from your mobile Microsoft Authenticator app.",
    });
    return;
  }

  const parsed = verifySignedToken<{ cid: string; email: string; exp: number }>(
    rawToken as string
  );
  if (!parsed) {
    res.status(401).json({
      message: "Sign-in request expired. Please sign in again.",
    });
    return;
  }

  const challenge = challengeStore.get(parsed.cid);
  const user = userStore.get(parsed.email);
  if (!challenge || !user || Date.now() > challenge.expiresAt) {
    res.status(401).json({
      message: "Sign-in request expired. Please sign in again.",
    });
    return;
  }

  const now = Date.now();
  if (challenge.lockedUntil > now) {
    const remainingSec = Math.ceil((challenge.lockedUntil - now) / 1000);
    res.status(429).json({
      message: `Too many failed attempts. Try again in ${remainingSec} seconds.`,
    });
    return;
  }

  const code = (rawCode as string).replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({
      message:
        "Enter the 6-digit code displayed in your mobile Microsoft Authenticator app.",
    });
    return;
  }

  const matched = verifyTotpCode(user.totpSecret, code);
  if (!matched) {
    challenge.failedAttempts += 1;
    if (challenge.failedAttempts >= MAX_FAILED_ATTEMPTS) {
      challenge.lockedUntil = now + LOCKOUT_MS;
      challenge.failedAttempts = 0;
    }
    res.status(401).json({
      message:
        "Invalid or expired code. Enter the current 6-digit code from your mobile Authenticator app.",
    });
    return;
  }

  user.totpPaired = true;
  challengeStore.delete(challenge.id);

  const sessionPayload: SessionPayload = {
    sid: crypto.randomBytes(16).toString("hex"),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    exp: now + SESSION_TTL_MS,
  };
  const token = signToken(sessionPayload);

  res.json({
    verified: true,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    token,
  });
});

app.get("/api/auth/me", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  res.json({
    email: session.email,
    fullName: session.fullName,
    role: session.role,
  });
});

app.post("/api/auth/logout", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (session) {
    revokedSessionIds.add(session.sid);
  }
  res.json({ message: "Signed out successfully." });
});

app.get("/api/time", (_req: Request, res: Response) => {
  res.json(getPhtClockInfo());
});

app.get("/api/appointments", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({
      message:
        "Sign in with your STI eLMS account to view scheduled consultations.",
    });
    return;
  }

  const sorted = [...appointments].sort((a, b) => {
    const dateCompare = a.appointmentDate.localeCompare(b.appointmentDate);
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return a.id - b.id;
  });
  res.json(sorted);
});

app.post("/api/appointments", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({
      message:
        "Sign in with your STI eLMS password and mobile Authenticator code before confirming a booking.",
    });
    return;
  }

  const body = req.body ?? {};
  const { fullName, teacher, reason, appointmentDate, timeSlot } = body as {
    fullName?: unknown;
    teacher?: unknown;
    reason?: unknown;
    appointmentDate?: unknown;
    timeSlot?: unknown;
  };

  if (
    isBlank(teacher) ||
    isBlank(reason) ||
    isBlank(appointmentDate) ||
    isBlank(timeSlot)
  ) {
    res.status(400).json({ message: "All booking fields are required." });
    return;
  }

  const resolvedName = !isBlank(fullName)
    ? (fullName as string).trim()
    : session.fullName;

  if (resolvedName.length < 2 || resolvedName.length > 100) {
    res
      .status(400)
      .json({ message: "Full name must be between 2 and 100 characters." });
    return;
  }

  const trimmedTeacher = (teacher as string).trim();
  if (
    !ALLOWED_TEACHERS.includes(
      trimmedTeacher as (typeof ALLOWED_TEACHERS)[number]
    )
  ) {
    res.status(400).json({ message: "Please select a valid faculty teacher." });
    return;
  }

  const trimmedReason = (reason as string).trim();
  if (
    !ALLOWED_REASONS.includes(
      trimmedReason as (typeof ALLOWED_REASONS)[number]
    )
  ) {
    res
      .status(400)
      .json({ message: "Please select a valid consultation reason." });
    return;
  }

  const trimmedDate = (appointmentDate as string).trim();
  if (!isValidIsoDate(trimmedDate)) {
    res.status(400).json({ message: "Invalid appointment date format." });
    return;
  }

  const phtNow = getPhtClockInfo();

  if (trimmedDate < phtNow.date) {
    res.status(400).json({
      message: `Cannot book a past date. Today in PHT is ${phtNow.formattedDate} (${phtNow.date}).`,
    });
    return;
  }

  const trimmedSlot = (timeSlot as string).trim();
  if (
    !ALLOWED_TIME_SLOTS.includes(
      trimmedSlot as (typeof ALLOWED_TIME_SLOTS)[number]
    )
  ) {
    res.status(400).json({ message: "Please select an available time slot." });
    return;
  }

  const slotMinutes =
    SLOT_MINUTES_MAP[trimmedSlot as (typeof ALLOWED_TIME_SLOTS)[number]];
  if (trimmedDate === phtNow.date && slotMinutes <= phtNow.minutesSinceMidnight) {
    res.status(400).json({
      message: `Cannot schedule ${trimmedSlot} because it is already ${phtNow.formattedTime} PHT. Select an upcoming slot or a future date.`,
    });
    return;
  }

  const isUnavailable = unavailableSlots.some(
    (entry) =>
      entry.teacher === trimmedTeacher &&
      entry.date === trimmedDate &&
      entry.timeSlot.toLowerCase() === trimmedSlot.toLowerCase()
  );

  if (isUnavailable) {
    res.status(409).json({
      message: `${trimmedTeacher} is marked unavailable on ${trimmedDate} at ${trimmedSlot}. Please select another slot.`,
    });
    return;
  }

  const isSlotTaken = appointments.some(
    (existing) =>
      existing.status !== "Declined" &&
      existing.teacher === trimmedTeacher &&
      existing.appointmentDate === trimmedDate &&
      existing.timeSlot.toLowerCase() === trimmedSlot.toLowerCase()
  );

  if (isSlotTaken) {
    res.status(409).json({
      message: `${trimmedTeacher} is already booked on ${trimmedDate} at ${trimmedSlot}. Please select another slot.`,
    });
    return;
  }

  const saved: Appointment = {
    id: nextId++,
    fullName: resolvedName,
    email: session.email,
    teacher: trimmedTeacher,
    reason: trimmedReason,
    appointmentDate: trimmedDate,
    timeSlot: trimmedSlot,
    status: "Scheduled",
    createdAt: new Date().toISOString(),
  };

  appointments.push(saved);
  res.status(201).json(saved);
});

app.get("/api/unavailable", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({
      message: "Sign in with your STI eLMS account to view availability.",
    });
    return;
  }

  const sorted = [...unavailableSlots].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) {
      return dateCompare;
    }
    const teacherCompare = a.teacher.localeCompare(b.teacher);
    if (teacherCompare !== 0) {
      return teacherCompare;
    }
    const slotA =
      SLOT_MINUTES_MAP[a.timeSlot as (typeof ALLOWED_TIME_SLOTS)[number]] ?? 0;
    const slotB =
      SLOT_MINUTES_MAP[b.timeSlot as (typeof ALLOWED_TIME_SLOTS)[number]] ?? 0;
    return slotA - slotB;
  });

  res.json(sorted);
});

app.post("/api/unavailable", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({
      message: "Only admin accounts can manage faculty unavailability.",
    });
    return;
  }

  const body = req.body ?? {};
  const { teacher, date, timeSlot, timeSlots, reason } = body as {
    teacher?: unknown;
    date?: unknown;
    timeSlot?: unknown;
    timeSlots?: unknown;
    reason?: unknown;
  };

  if (isBlank(teacher) || isBlank(date)) {
    res.status(400).json({ message: "Teacher and date are required." });
    return;
  }

  const trimmedTeacher = (teacher as string).trim();
  if (
    !ALLOWED_TEACHERS.includes(
      trimmedTeacher as (typeof ALLOWED_TEACHERS)[number]
    )
  ) {
    res.status(400).json({ message: "Please select a valid faculty teacher." });
    return;
  }

  const trimmedDate = (date as string).trim();
  if (!isValidIsoDate(trimmedDate)) {
    res.status(400).json({ message: "Invalid date format." });
    return;
  }

  const phtNow = getPhtClockInfo();
  if (trimmedDate < phtNow.date) {
    res.status(400).json({
      message: `Cannot mark a past date unavailable. Today in PHT is ${phtNow.date}.`,
    });
    return;
  }

  let requestedSlots: string[] = [];
  if (Array.isArray(timeSlots) && timeSlots.length > 0) {
    requestedSlots = timeSlots
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim());
  } else if (!isBlank(timeSlot)) {
    requestedSlots = [(timeSlot as string).trim()];
  }

  if (requestedSlots.length === 0) {
    res
      .status(400)
      .json({ message: "Select at least one time slot to mark unavailable." });
    return;
  }

  for (const slot of requestedSlots) {
    if (
      !ALLOWED_TIME_SLOTS.includes(slot as (typeof ALLOWED_TIME_SLOTS)[number])
    ) {
      res.status(400).json({ message: `Invalid time slot: ${slot}.` });
      return;
    }
  }

  const trimmedReason =
    typeof reason === "string" && reason.trim().length > 0
      ? reason.trim().slice(0, 140)
      : "Marked unavailable by admin";

  const added: UnavailableSlot[] = [];
  for (const slot of requestedSlots) {
    const alreadyExists = unavailableSlots.some(
      (entry) =>
        entry.teacher === trimmedTeacher &&
        entry.date === trimmedDate &&
        entry.timeSlot.toLowerCase() === slot.toLowerCase()
    );
    if (alreadyExists) {
      continue;
    }
    const created: UnavailableSlot = {
      id: nextUnavailableId++,
      teacher: trimmedTeacher,
      date: trimmedDate,
      timeSlot: slot,
      reason: trimmedReason,
      createdBy: session.email,
      createdAt: new Date().toISOString(),
    };
    unavailableSlots.push(created);
    added.push(created);
  }

  if (added.length === 0) {
    res.status(409).json({
      message: `${trimmedTeacher} is already marked unavailable for the selected slot(s) on ${trimmedDate}.`,
    });
    return;
  }

  res.status(201).json({
    message: `Marked ${added.length} slot(s) unavailable for ${trimmedTeacher} on ${trimmedDate}.`,
    added,
  });
});

app.delete("/api/unavailable/:id", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({
      message: "Only admin accounts can remove unavailability blocks.",
    });
    return;
  }

  const rawId = req.params.id;
  const id = Number(rawId);
  const index = Number.isInteger(id)
    ? unavailableSlots.findIndex((entry) => entry.id === id)
    : -1;

  if (index === -1) {
    res.status(404).json({
      message: `Unavailability record with ID ${rawId} was not found.`,
    });
    return;
  }

  unavailableSlots.splice(index, 1);
  res.json({ message: "Unavailability block removed." });
});

app.delete("/api/unavailable", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({
      message: "Only admin accounts can clear unavailability blocks.",
    });
    return;
  }

  const teacher =
    typeof req.query.teacher === "string" ? req.query.teacher.trim() : "";
  const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

  if (!teacher || !date) {
    res
      .status(400)
      .json({ message: "Teacher and date query parameters are required." });
    return;
  }

  let removedCount = 0;
  for (let i = unavailableSlots.length - 1; i >= 0; i--) {
    if (
      unavailableSlots[i].teacher === teacher &&
      unavailableSlots[i].date === date
    ) {
      unavailableSlots.splice(i, 1);
      removedCount += 1;
    }
  }

  res.json({
    message: `Cleared ${removedCount} unavailability block(s) for ${teacher} on ${date}.`,
    removedCount,
  });
});

app.patch("/api/appointments/:id/decline", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({
      message: "Only admin accounts can decline scheduled appointments.",
    });
    return;
  }

  const rawId = req.params.id;
  const id = Number(rawId);
  const appointment = Number.isInteger(id)
    ? appointments.find((item) => item.id === id)
    : undefined;

  if (!appointment) {
    res
      .status(404)
      .json({ message: `Appointment with ID ${rawId} was not found.` });
    return;
  }

  const rawNote = req.body?.reason ?? req.body?.adminNote;
  const note =
    typeof rawNote === "string" && rawNote.trim().length > 0
      ? rawNote.trim().slice(0, 200)
      : "Declined by admin";

  appointment.status = "Declined";
  appointment.adminNote = note;
  appointment.updatedAt = new Date().toISOString();

  res.json(appointment);
});

app.patch("/api/appointments/:id/reschedule", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({
      message: "Only admin accounts can reschedule appointments.",
    });
    return;
  }

  const rawId = req.params.id;
  const id = Number(rawId);
  const appointment = Number.isInteger(id)
    ? appointments.find((item) => item.id === id)
    : undefined;

  if (!appointment) {
    res
      .status(404)
      .json({ message: `Appointment with ID ${rawId} was not found.` });
    return;
  }

  const body = req.body ?? {};
  const { appointmentDate, timeSlot, teacher, adminNote } = body as {
    appointmentDate?: unknown;
    timeSlot?: unknown;
    teacher?: unknown;
    adminNote?: unknown;
  };

  if (isBlank(appointmentDate) || isBlank(timeSlot)) {
    res.status(400).json({
      message: "New appointment date and time slot are required.",
    });
    return;
  }

  const resolvedTeacher = !isBlank(teacher)
    ? (teacher as string).trim()
    : appointment.teacher;

  if (
    !ALLOWED_TEACHERS.includes(
      resolvedTeacher as (typeof ALLOWED_TEACHERS)[number]
    )
  ) {
    res.status(400).json({ message: "Please select a valid faculty teacher." });
    return;
  }

  const trimmedDate = (appointmentDate as string).trim();
  if (!isValidIsoDate(trimmedDate)) {
    res.status(400).json({ message: "Invalid appointment date format." });
    return;
  }

  const phtNow = getPhtClockInfo();
  if (trimmedDate < phtNow.date) {
    res.status(400).json({
      message: `Cannot reschedule to a past date. Today in PHT is ${phtNow.date}.`,
    });
    return;
  }

  const trimmedSlot = (timeSlot as string).trim();
  if (
    !ALLOWED_TIME_SLOTS.includes(
      trimmedSlot as (typeof ALLOWED_TIME_SLOTS)[number]
    )
  ) {
    res.status(400).json({ message: "Please select a valid time slot." });
    return;
  }

  const slotMinutes =
    SLOT_MINUTES_MAP[trimmedSlot as (typeof ALLOWED_TIME_SLOTS)[number]];
  if (trimmedDate === phtNow.date && slotMinutes <= phtNow.minutesSinceMidnight) {
    res.status(400).json({
      message: `Cannot reschedule to ${trimmedSlot} because it is already ${phtNow.formattedTime} PHT.`,
    });
    return;
  }

  const isUnavailable = unavailableSlots.some(
    (entry) =>
      entry.teacher === resolvedTeacher &&
      entry.date === trimmedDate &&
      entry.timeSlot.toLowerCase() === trimmedSlot.toLowerCase()
  );
  if (isUnavailable) {
    res.status(409).json({
      message: `${resolvedTeacher} is marked unavailable on ${trimmedDate} at ${trimmedSlot}.`,
    });
    return;
  }

  const isSlotTaken = appointments.some(
    (existing) =>
      existing.id !== appointment.id &&
      existing.status !== "Declined" &&
      existing.teacher === resolvedTeacher &&
      existing.appointmentDate === trimmedDate &&
      existing.timeSlot.toLowerCase() === trimmedSlot.toLowerCase()
  );
  if (isSlotTaken) {
    res.status(409).json({
      message: `${resolvedTeacher} already has a booking on ${trimmedDate} at ${trimmedSlot}.`,
    });
    return;
  }

  const note =
    typeof adminNote === "string" && adminNote.trim().length > 0
      ? adminNote.trim().slice(0, 200)
      : `Rescheduled from ${appointment.appointmentDate} ${appointment.timeSlot}`;

  appointment.teacher = resolvedTeacher;
  appointment.appointmentDate = trimmedDate;
  appointment.timeSlot = trimmedSlot;
  appointment.status = "Rescheduled";
  appointment.adminNote = note;
  appointment.updatedAt = new Date().toISOString();

  res.json(appointment);
});

app.delete("/api/appointments/:id", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({
      message:
        "Sign in with your verified STI eLMS account to cancel a booking.",
    });
    return;
  }

  const rawId = req.params.id;
  const id = Number(rawId);
  const index = Number.isInteger(id)
    ? appointments.findIndex((appointment) => appointment.id === id)
    : -1;

  if (index === -1) {
    res
      .status(404)
      .json({ message: `Appointment with ID ${rawId} was not found.` });
    return;
  }

  if (session.role !== "admin" && appointments[index].email !== session.email) {
    res.status(403).json({
      message:
        "You can only cancel appointments booked under your verified STI eLMS email.",
    });
    return;
  }

  appointments.splice(index, 1);
  res.json({ message: "Appointment cancelled successfully." });
});

const publicDir = path.join(process.cwd(), "public");
app.use(express.static(publicDir));

app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    res.sendFile(path.join(publicDir, "index.html"));
    return;
  }
  next();
});

export default app;

import express from "express";
import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";
import path from "node:path";
import QRCode from "qrcode";

interface Appointment {
  id: number;
  fullName: string;
  email: string;
  teacher: string;
  reason: string;
  appointmentDate: string;
  timeSlot: string;
  createdAt: string;
}

interface TotpRecord {
  email: string;
  secret: string;
  verified: boolean;
  failedAttempts: number;
  lockedUntil: number;
}

interface SessionRecord {
  email: string;
  expiresAt: number;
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
const LOCKOUT_MS = 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const TOTP_PERIOD_SECONDS = 30;

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));

const appointments: Appointment[] = [];
const totpStore = new Map<string, TotpRecord>();
const sessionStore = new Map<string, SessionRecord>();
let nextId = 1;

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
  const domain = parts[1];
  if (domain.includes("..")) {
    return false;
  }
  return true;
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
  const candidateBuf = Buffer.from(code, "utf8");

  for (let drift = -1; drift <= 1; drift++) {
    const expected = generateTotpCode(secret, currentStep + drift);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return true;
    }
  }

  return false;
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

function getVerifiedSession(req: Request): SessionRecord | null {
  const authHeader = req.header("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }
  const session = sessionStore.get(token);
  if (!session) {
    return null;
  }
  if (Date.now() > session.expiresAt) {
    sessionStore.delete(token);
    return null;
  }
  return session;
}

app.post("/api/auth/totp/setup", async (req: Request, res: Response) => {
  const rawEmail = req.body?.email;
  if (isBlank(rawEmail)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS email. Please enter your STI eLMS account (e.g., delacruz.12345@baliwag.sti.edu.ph).",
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

  let record = totpStore.get(email);
  if (!record) {
    const secret = encodeBase32(crypto.randomBytes(20));
    record = {
      email,
      secret,
      verified: false,
      failedAttempts: 0,
      lockedUntil: 0,
    };
    totpStore.set(email, record);
  }

  const issuer = "STI eLMS Consultation";
  const label = encodeURIComponent(`${issuer}:${email}`);
  const otpauthUrl = `otpauth://totp/${label}?secret=${record.secret}&issuer=${encodeURIComponent(
    issuer
  )}&algorithm=SHA1&digits=6&period=30`;

  const { step, remainingSeconds } = getCurrentStepInfo();
  const currentOtp = generateTotpCode(record.secret, step);

  try {
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: "#003B73",
        light: "#FFFFFF",
      },
    });

    res.json({
      email: record.email,
      secret: record.secret,
      otpauthUrl,
      qrCodeDataUrl,
      currentOtp,
      remainingSeconds,
      periodSeconds: TOTP_PERIOD_SECONDS,
    });
  } catch {
    res
      .status(500)
      .json({ message: "Unable to generate one-time password setup." });
  }
});

app.get("/api/auth/totp/current", (req: Request, res: Response) => {
  const rawEmail = req.query.email;
  if (isBlank(rawEmail)) {
    res.status(400).json({ message: "Invalid STI eLMS email." });
    return;
  }

  const email = normalizeEmail(rawEmail as string);
  if (!isValidElmsEmail(email)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS account. Use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).",
    });
    return;
  }

  const record = totpStore.get(email);
  if (!record) {
    res.status(404).json({
      message: "Click Verify eLMS first to start one-time password verification.",
    });
    return;
  }

  const { step, remainingSeconds } = getCurrentStepInfo();
  const currentOtp = generateTotpCode(record.secret, step);

  res.json({
    email: record.email,
    currentOtp,
    remainingSeconds,
    periodSeconds: TOTP_PERIOD_SECONDS,
  });
});

app.post("/api/auth/totp/verify", (req: Request, res: Response) => {
  const rawEmail = req.body?.email;
  const rawCode = req.body?.code;

  if (isBlank(rawEmail) || isBlank(rawCode)) {
    res.status(400).json({
      message: "eLMS email and 6-digit one-time password code are required.",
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

  const code = (rawCode as string).replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({
      message: "Invalid code. Enter the 6-digit one-time password.",
    });
    return;
  }

  const record = totpStore.get(email);
  if (!record) {
    res.status(404).json({
      message: "Click Verify eLMS first to generate your one-time password.",
    });
    return;
  }

  const now = Date.now();
  if (record.lockedUntil > now) {
    const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
    res.status(429).json({
      message: `Too many failed attempts. Try again in ${remainingSec} seconds.`,
    });
    return;
  }

  const isMatch = verifyTotpCode(record.secret, code);
  if (!isMatch) {
    record.failedAttempts += 1;
    if (record.failedAttempts >= MAX_FAILED_ATTEMPTS) {
      record.lockedUntil = now + LOCKOUT_MS;
      record.failedAttempts = 0;
    }
    res.status(401).json({
      message:
        "Invalid or expired one-time password. Enter the current 6-digit code.",
    });
    return;
  }

  record.verified = true;
  record.failedAttempts = 0;
  record.lockedUntil = 0;

  const token = crypto.randomBytes(32).toString("hex");
  sessionStore.set(token, {
    email: record.email,
    expiresAt: now + SESSION_TTL_MS,
  });

  res.json({
    verified: true,
    email: record.email,
    token,
  });
});

app.get("/api/time", (_req: Request, res: Response) => {
  res.json(getPhtClockInfo());
});

app.get("/api/appointments", (_req: Request, res: Response) => {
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
        "Verify your STI eLMS email with the 6-digit one-time password before confirming a booking.",
    });
    return;
  }

  const body = req.body ?? {};
  const { fullName, email, teacher, reason, appointmentDate, timeSlot } =
    body as {
      fullName?: unknown;
      email?: unknown;
      teacher?: unknown;
      reason?: unknown;
      appointmentDate?: unknown;
      timeSlot?: unknown;
    };

  if (
    isBlank(fullName) ||
    isBlank(email) ||
    isBlank(teacher) ||
    isBlank(reason) ||
    isBlank(appointmentDate) ||
    isBlank(timeSlot)
  ) {
    res.status(400).json({ message: "All booking fields are required." });
    return;
  }

  const normalizedEmail = normalizeEmail(email as string);
  if (!isValidElmsEmail(normalizedEmail)) {
    res.status(400).json({
      message:
        "Invalid STI eLMS account. Use a valid STI eLMS email (e.g., delacruz.12345@baliwag.sti.edu.ph).",
    });
    return;
  }

  if (session.email !== normalizedEmail) {
    res.status(403).json({
      message: "Submitted eLMS email does not match your verified eLMS email.",
    });
    return;
  }

  const trimmedName = (fullName as string).trim();
  if (trimmedName.length < 2 || trimmedName.length > 100) {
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

  const isSlotTaken = appointments.some(
    (existing) =>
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
    fullName: trimmedName,
    email: normalizedEmail,
    teacher: trimmedTeacher,
    reason: trimmedReason,
    appointmentDate: trimmedDate,
    timeSlot: trimmedSlot,
    createdAt: new Date().toISOString(),
  };

  appointments.push(saved);
  res.status(201).json(saved);
});

app.delete("/api/appointments/:id", (req: Request, res: Response) => {
  const session = getVerifiedSession(req);
  if (!session) {
    res.status(401).json({
      message:
        "Verify your STI eLMS email with your one-time password to cancel a booking.",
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

  if (appointments[index].email !== session.email) {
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

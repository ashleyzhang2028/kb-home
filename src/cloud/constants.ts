/**
 * Tunables for the auth flows. All time-limit / attempt-limit values live
 * here so they can be adjusted in one place. The server-side counterparts
 * (Supabase Auth → OTP expiry etc.) are documented in docs/supabase-setup.md
 * and should be kept in sync.
 */

/** Seconds a 6-digit code stays valid (server sets 600s — display only). */
export const OTP_VALID_SECONDS = 600;

/** Cooldown before the "resend code" button re-enables. */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Wrong-code attempts allowed before the current code must be re-issued. */
export const MAX_CODE_ATTEMPTS = 5;

/** Consecutive failed password logins before a short cooldown kicks in. */
export const PASSWORD_LOCK_THRESHOLD = 3;

/** That cooldown, in seconds. */
export const PASSWORD_LOCK_SECONDS = 30;

/** Minimum password length (matches Supabase's default policy). */
export const MIN_PASSWORD_LENGTH = 8;

/** The 6-digit code. */
export const OTP_LENGTH = 6;

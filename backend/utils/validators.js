/**
 * Reusable input validation helpers for API controllers.
 */

export function cleanString(value, maxLength = 255) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidPhone(phone) {
  if (!phone) return true; // Phone is optional
  if (typeof phone !== "string") return false;
  // Allows international format like +96170123456 or standard digits/dashes/spaces
  return /^\+?[0-9\s\-()]{7,20}$/.test(phone.trim());
}

export function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

export function validatePersonalRating(value) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 10) {
    return {
      valid: false,
      error: "Personal rating must be a whole number between 1 and 10.",
    };
  }
  return { valid: true, value: num };
}

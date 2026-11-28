"use client";

/**
 * A random id for this browser, kept only in localStorage. Lets anonymous battle votes count toward a
 * streak and lets push reminders reach this device, without an account and without any personal data.
 */
const KEY = "rmc:device";

export function deviceId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

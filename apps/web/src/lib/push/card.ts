/** How long "Not now" keeps the prompt card away, on this device (spec R22). */
const KEY = "push-card";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function isPutOff(device: Storage, now = Date.now()): boolean {
  try {
    return now - Number(device.getItem(KEY) ?? -WEEK) < WEEK;
  } catch {
    return true;
  }
}

export function putOff(device: Storage, now = Date.now()): void {
  try {
    device.setItem(KEY, String(now));
  } catch {
    // Storage is blocked: isPutOff already answers true there.
  }
}

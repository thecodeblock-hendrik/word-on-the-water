/**
 * The words on the notification control. Changing the question means raising
 * CONSENT_TEXT_VERSION in lib/push/consent.ts, which records what each visitor agreed to.
 */
export const push = {
  question:
    "Would you like to hear from Word on the Water? We'll send you a few short notifications.",
  turnOn: "Turn on notifications",
  turnOff: "Turn off notifications",
  on: "Notifications are on.",
  failed: "That didn't work. Please try again.",
  ios: "To get notifications on iPhone or iPad, add Word on the Water to your Home Screen: tap Share, then Add to Home Screen, and open it from there.",
  blocked:
    "Notifications are blocked for this site. To get them, allow notifications in your browser or phone settings, then come back.",
};

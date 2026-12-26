/** Wording for "Add to Home Screen": the banner and the instructions page. */
export const install = {
  title: "Add to Home Screen",
  intro: "Put Word on the Water on your phone or tablet. It opens like an app, with no app store.",
  ios: "iPhone and iPad",
  android: "Android",
  line: "Opens like an app. No app store.",
  add: "Add",
  how: "Show me how",
  added: "I've already added it",
  close: "Close",
  iosSteps: [
    "Tap the Share button (on newer iPhones, tap ... beside the address bar first).",
    "Choose Add to Home Screen.",
    "Leave Open as Web App on if you see it, then tap Add.",
  ],
  androidSteps: [
    "Open the browser menu (three dots).",
    "Choose Add to Home screen or Install app.",
    "Tap Install or Add.",
  ],
} as const;

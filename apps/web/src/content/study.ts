/** Wording for the Bible study pages and group guides. Session text is in content/studies. */
export const study = {
  eyebrow: "Bible study · Mark",
  meta: "17 sessions · 15 to 20 min each · at your own pace",
  welcomeTitle: "Who then is this?",
  lookAround: "Look around first",
  advice: {
    title: "Keep the study one tap away",
    fresh:
      "Want to keep your answers? Add this site to your home screen before you start, then open the study from the menu there. Answers written in Safari don't move across.",
    answered:
      "Your answers stay in Safari and won't move to the home screen app. Use \"Copy my answers\" first.",
    later: "Not now",
  },
  welcome: {
    intro: [
      "Halfway through a storm on the Sea of Galilee, Jesus' friends asked that question. The whole Gospel of Mark is the answer.",
      "Mark is the shortest and fastest of the four Gospels (the books that tell Jesus' life). Over 17 short sessions we'll walk through it one chapter at a time, and keep asking the same question: what does this show us about who Jesus is, and what does it mean for us?",
      "You don't need to know the Bible, and you don't need to surf. Just bring 15 to 20 minutes and an open mind.",
    ],
    howTitle: "How it works",
    how: [
      { title: "One session at a time, at your own pace.", text: "There's no schedule. Your progress is saved, so you can always pick up where you left off." },
      { title: "Each session has seven short steps:", text: "The Lineup (a story to start), Read It, Conditions (the background), Look Closer, The Word, Paddle Out (one thing to do this week) and Pray." },
      { title: "Your answers are private.", text: "Only you can see what you write." },
      { title: "Prefer to scroll?", text: "Switch to \"One page\" at any time." },
      { title: "Studying with a group?", text: "Every session has a group guide to download, with a reading split, extra questions and notes for the leader." },
    ],
    start: "Start session 1",
  },
  steps: [
    { name: "The Lineup", helper: "A story to start", time: "2 min" },
    { name: "Read It", helper: "Read the chapter", time: "5 min" },
    { name: "Conditions", helper: "The background", time: "1 min" },
    { name: "Look Closer", helper: "What does it say?", time: "3 min" },
    { name: "The Word", helper: "What does it show us about Jesus?", time: "4 min" },
    { name: "Paddle Out", helper: "One thing for this week", time: "2 min" },
    { name: "Pray", helper: "Talk to God about it", time: "1 min" },
  ],
  answers: { placeholder: "Write your thoughts (only you can see this)…", skip: "Skip for now" },
  completion: {
    title: "You paddled out.",
    done: (n: string) => `Session ${n} is done.`,
    thisWeek: "This week",
    memoryVerse: "Memory verse",
    upNext: "Up next",
    back: "Back to the study",
    guide: "Group guide",
  },
  lastCompletion: {
    title: "You made it to shore.",
    lines: [
      "You've walked all the way through Mark. Who then is this? Mark's answer is the soldier's:",
      "What's yours?",
    ],
    quote: { text: "Truly this man was the Son of God!", ref: "Mark 15:39" },
  },
  reopened: { banner: "Completed ✓ · You can go through it again any time.", again: "Go through it again" },
  guideCover: {
    title: "Who Then Is This? · Group guide",
    forTheLeader:
      "Each session takes 15 to 20 minutes as written, or 30 to 45 with the extra questions. Read the chapter aloud together using the reading split. You don't need answers to every question: your job is to keep the conversation on the text and on Jesus. Let people pass on any question. Prayer is always optional.",
  },
} as const;

import { CONTACT_EMAIL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../lib/site.ts";
import type { Scripture } from "@/lib/scripture";

export type Link = { label: string; href: string };

export const hero = {
  headline: ["One a week.", "At dawn."],
  verse: {
    text: "Who then is this, that even the wind and the sea obey him?",
    reference: { book: "Mark", chapter: 4, verses: "41" } satisfies Scripture,
  },
  lede: "Word on the Water is an online ministry for surfers, and for anyone who has felt small out past the break. Short devotionals and plain Bible teaching that point to the One the wind and waves obey.",
  ctas: {
    /** The punchline, shown on two lines. */
    primary: { lines: ["One devotional.", "Every Saturday at dawn."], href: "/#coming" },
    secondary: { label: "New to faith? Start here", href: "/#start" } satisfies Link,
  },
};

/** The hero's drawing of the week. */
export const tide = {
  label: "A tide chart of the week, peaking on Saturday at dawn, when the new devotional lands",
  note: ["Saturday dawn", "new devotional"],
  days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export const about = {
  heading: "Faith that holds when the sets roll in",
  paragraphs: [
    "Surfers know the ocean is not tame. Jesus' friends learned that too, on a small boat in a big storm, and then they watched Him speak and the sea went still.",
    "Word on the Water is for surfers, and for anyone who just feels the swell of life. Each week brings a short devotional that opens the Bible and points you to the One the wind and waves obey, Jesus.",
  ],
  closing: {
    before: "You don't need to have it all figured out, so ",
    link: { label: "paddle out with us", href: "/#subscribe" } satisfies Link,
    after: ", one passage at a time.",
  },
  who: [
    {
      term: "Surfers",
      description:
        "Anyone who chases swell and has sat in the lineup wondering who made all this. Every level, every board.",
    },
    {
      term: "Everyone",
      description:
        "Anyone who wants to read the Bible honestly and live it out at home and at work.",
    },
    {
      term: "The curious",
      description: "Not sure about Jesus yet? You are welcome here. Ask the hard questions.",
    },
  ],
};

/** The surf report of one Saturday's devotional. */
export const report = {
  heading: "Saturday's surf report",
  /** Followed by the week's number. */
  read: "Read week",
  all: "See all series",
};

export const coming = {
  offers: [
    {
      status: "In planning",
      title: "Bible teaching series",
      body: "Walk through a book of the Bible over several weeks.",
    },
    {
      status: "Later",
      title: "Audio and video",
      body: "Short readings recorded at the beach for the drive to the coast.",
    },
  ],
  /** Takes the place of the first offer while studies are on. */
  study: {
    status: "Start any time",
    title: "Bible study: Who Then Is This?",
    body: "A walk through Mark from the water, in 17 short sessions.",
    link: { label: "Start the study", href: "/studies" } satisfies Link,
  },
  /** Takes the place of the last offer while videos are on. */
  videos: {
    status: "Watch now",
    title: "Advent videos",
    body: "Hope, peace, joy and love in four short videos.",
    link: { label: "Watch the Advent series", href: "/videos" } satisfies Link,
  },
};

/** The panel that sends readers to the week's reel. */
export const reel = {
  heading: "Watch this week's reel",
  note: `A new reel with every devotional, on @${INSTAGRAM_HANDLE}.`,
  button: "Watch on Instagram",
  /** While the reel is only on this site. */
  noteHere: "A new reel with every devotional.",
};

export const start = {
  heading: "Start here",
  intro: "New to faith? The whole Bible points to one story. Here it is in four parts.",
  steps: [
    {
      title: "God made it all",
      body: "The ocean, the swell, and you. He made us to know Him.",
      reference: { book: "Genesis", chapter: 1, verses: "1" } satisfies Scripture,
    },
    {
      title: "We went our own way",
      body: "Every one of us has turned from God. That breaks our relationship with Him.",
      reference: { book: "Romans", chapter: 3, verses: "23" } satisfies Scripture,
    },
    {
      title: "Jesus came for us",
      body: "The One who calmed the sea died for our sin and rose again.",
      reference: { book: "1 Corinthians", chapter: 15, verses: "3–4" } satisfies Scripture,
    },
    {
      title: "Trust Him",
      body: "Turn to Jesus and trust Him. Forgiveness is a gift, not something we earn.",
      reference: { book: "Ephesians", chapter: 2, verses: "8–9" } satisfies Scripture,
    },
  ],
  talk: { label: "Talk to someone", href: `mailto:${CONTACT_EMAIL}` } satisfies Link,
  readOn: "or read the Gospel of Mark, the shortest account of Jesus' life.",
};

export const beliefs = {
  heading: "Simple, historic faith",
  points: [
    "The Bible is God's Word, true and trustworthy.",
    "There is one God: Father, Son and Holy Spirit.",
    "Jesus Christ is fully God and fully man. He died for our sins and rose bodily from the dead.",
    "We are saved by grace through faith in Christ alone.",
  ],
};

export const founder = {
  heading: "Meet the writer",
  name: 'Henno (AKA "H")',
  bio: "For most of my life I was caught in addiction. The ocean was my other escape, and surfing was the one place I felt free. But nothing I chased could fill the emptiness. In 2023 I found Jesus, and He gave me what the waves and the substance abuse could never give: real freedom. I created Word on the Water to share the good news of Jesus with anyone who feels empty: He loves you and He is enough.",
  church: "Member of Harvest Christian Church.",
  /** The file is in content/site/founder. */
  photo: { file: "henno-surfing.jpg", alt: "Henno riding a wave on his surfboard" } as
    | { file: string; alt: string }
    | undefined,
};

export const footer = {
  groups: [
    {
      title: "Read",
      links: [
        { label: "Devotionals", href: "/#coming" },
        { label: "Teaching", href: "/#coming" },
        { label: "Start here", href: "/#start" },
      ],
    },
    {
      title: "About",
      links: [
        { label: "Our story", href: "/" },
        { label: "Statement of faith", href: "/#believe" },
      ],
    },
  ],
  /** Goes after Read, while the Bible study is on. */
  study: {
    title: "Study",
    links: [{ label: "Bible study", href: "/studies", prefetch: false }],
  },
  /** A social link shows in the footer only once it has an href: add an entry when an account exists. */
  social: [{ label: "Instagram", handle: INSTAGRAM_HANDLE, href: INSTAGRAM_URL }] as {
    label: string;
    handle: string;
    href?: string;
  }[],
  email: { label: "Email", href: "/#subscribe" } satisfies Link,
};

/** Everything the landing page says. The placeholder check scans this. */
/** The sign-up form, which sits in the closing band of the landing page and the devotional pages. */
export const signup = {
  heading: "One devotional. Every Saturday at dawn.",
  /** On the landing page the punchline is already in the hero. */
  emailHeading: "Prefer it by email?",
  lede: "The full devotional lands in your inbox. Free, and you can unsubscribe anytime.",
  emailLabel: "Email",
  nameLabel: "First name (optional)",
  button: "Subscribe",
  consent:
    "By subscribing you agree to receive one email a week from Word on the Water. Unsubscribe anytime.",
  // Changing the consent wording (this line or the one above) means a new CONSENT_TEXT_VERSION.
  consentPrivacy: {
    before: "See how we look after your details in our ",
    label: "privacy policy",
    href: "/privacy",
    after: ".",
  },
  success: {
    heading: "Check your inbox",
    body: `We sent you a link to confirm your email. If it does not arrive in a few minutes, look in your spam folder. Still nothing, or you unsubscribed before? Email ${CONTACT_EMAIL}.`,
  },
  noScript:
    "Signing up needs JavaScript for the spam check. Email hello@wordonthewater.net and we will add you.",
  unavailable: "Sign-up is not available yet. Please check back soon.",
};

/** Where Kit sends a subscriber after they confirm their email. */
export const thankYou = {
  heading: "You're in",
  body: "Your email is confirmed. The weekly devotional lands in your inbox every Saturday at dawn. Read the latest one while you wait.",
};

export const landing = { hero, tide, about, coming, reel, start, beliefs, founder, footer, signup, thankYou };

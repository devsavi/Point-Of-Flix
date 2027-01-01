export const DEVELOPER = {
  name: "Savindu Weththasinghe",
  shortName: "Savindu",
  role: "Software Engineering Undergraduate & Full-Stack Developer",
  tagline: "Engineer by discipline, builder by passion.",
  institution: "Informatics Institute of Technology (IIT)",
  affiliation: "University of Westminster, UK",
  internship: "DigitalBee Labs",
  location: "Eheliyagoda, Sri Lanka",
  email: "savinduweththasinghe03@gmail.com",
  website: "https://savindu.site",
  github: "https://github.com/devsavi",
  githubHandle: "@devsavi",
  linkedin: "https://www.linkedin.com/in/savindu-weththasinghe-281620294/",
  linkedinHandle: "savindu-weththasinghe",
  avatar: "/developer-avatar.png",
  bio: "I'm Savindu Weththasinghe, a Software Engineering undergraduate at IIT (affiliated with the University of Westminster, UK). I focus on full-stack web apps, cross-platform mobile development, and thoughtful interfaces built for real-world reliability. I wanted to build a personal product that solves an everyday problem I care about — keeping track of movies and series without clutter, ads, or account walls.",
  favoriteGenres: ["Thriller", "Mystery", "Action"],
} as const;

export const APP_PILLARS = [
  {
    number: "01",
    title: "Curated watchlists, not endless noise",
    description:
      "Organize movies and series into color-coded collections with custom icons, statuses, notes, and quick progress updates — all in one calm workspace.",
  },
  {
    number: "02",
    title: "Realistic planning & deadlines",
    description:
      "Turn unwatched queues into achievable plans. Track episode pacing, target finish dates, and whether you're ahead, on track, or behind schedule.",
  },
  {
    number: "03",
    title: "Private, local-first by default",
    description:
      "Your library, ratings, streaks, and watch plans live right in your browser with full JSON export and import — no mandatory sign-ups or tracking profiles.",
  },
] as const;

export const APP_HIGHLIGHTS = [
  { value: "Local", label: "Storage First", desc: "Your library stays in your browser" },
  { value: "TMDB", label: "Live Catalog", desc: "Movies, series, cast & watch providers" },
  { value: "28", label: "Milestones", desc: "Badges, bonus marks & trophies to unlock" },
  { value: "0", label: "Account Walls", desc: "No login required to plan or share" },
] as const;

export const CONTACT_TOPICS = [
  "Feedback & Suggestions",
  "Bug Report",
  "Feature Request",
  "TMDB / Data Issue",
  "Collaboration & Open Source",
  "Developer Enquiry",
  "General Question",
] as const;

export const CONTACT_AREAS = [
  "Home & Hero",
  "Discover & Search",
  "Lists & Collections",
  "Planner & Deadlines",
  "Stats & Milestones",
  "Share & Export",
  "Settings & Local Data",
  "Overall Experience",
] as const;

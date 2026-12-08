const asset = (path) => `${import.meta.env.BASE_URL}${path}`;

export const SITE = {
  name: "Laish Glenberg",
  location: "Tempe, Arizona",
  github: "https://github.com/LaishGlenberg",
  linkedin: "https://www.linkedin.com/in/laish-glenberg/",
  portrait: asset("assets/images/profile-placeholder.JPG"),
};

export const HERO = {
  lines: ["Laish", "Glenberg"],
  support: "AI based development, Agentic workflows, Dev tools, Web experiments, And more",
  action: { label: "See the work", href: "#work" },
};

export const SELECTED_WORK = [
  {
    name: "exa-cli",
    kind: "TypeScript CLI",
    description: "Web search for agents, from the terminal.",
    href: "https://github.com/LaishGlenberg/exa-cli",
    image: asset("assets/gifs/exa-cli.gif"),
    thumb: asset("assets/images/work/exa-cli.png"),
    imageFit: "contain",
    imageSize: [792, 506],
    note:
      "Wraps the Exa MCP server so search, fetch and deep search run from one command, without leaving the shell.",
    stack: ["TypeScript", "MCP", "Node"],
  },
  {
    name: "pi-command-cli",
    kind: "TypeScript CLI",
    description: "Saved startup profiles for pi, without the typing.",
    href: "https://github.com/LaishGlenberg/pi-command-cli",
    image: asset("assets/gifs/pi-command-cli.gif"),
    thumb: asset("assets/images/work/pi-command-cli.png"),
    imageFit: "contain",
    imageSize: [814, 496],
    note:
      "Saves startup flags and prompts as named profiles, so a session starts with one short command instead of a long one.",
    stack: ["TypeScript", "Node", "CLI"],
  },
  {
    name: "firebase-emulator-mcp",
    kind: "Node MCP server",
    description: "Firebase emulators as tools for AI agents.",
    href: "https://github.com/LaishGlenberg/firebase-emulator-mcp",
    image: asset("assets/gifs/firebase-emulator-mcp.gif"),
    thumb: asset("assets/images/work/firebase-emulator-mcp.png"),
    imageFit: "contain",
    imageSize: [814, 498],
    note:
      "Starts the Firebase emulator suite and exposes each emulator as a tool an agent can call while it works.",
    stack: ["TypeScript", "MCP", "Firebase"],
  },
  {
    name: "find-open-seats-python",
    kind: "Python",
    description: "Watches ASU class seats and sends a notification when one opens.",
    href: "https://github.com/LaishGlenberg/find-open-seats-python",
    image: asset("assets/gifs/find-open-seats-python.gif"),
    thumb: asset("assets/images/work/find-open-seats-python.png"),
    imageFit: "contain",
    imageSize: [810, 490],
    note:
      "Polls ASU class sections every ten minutes and sends a notification the moment a seat frees up.",
    stack: ["Python", "REST API", "Notifications"],
  },
  {
    name: "termai",
    kind: "TypeScript TUI",
    description: "Keeps command output in context for in-terminal agents.",
    href: "https://github.com/LaishGlenberg/termai",
    image: asset("assets/gifs/termai.gif"),
    thumb: asset("assets/images/work/termai.png"),
    imageFit: "contain",
    imageSize: [814, 510],
    note:
      "Keeps recent command output in a context window, so an agent working in the terminal can read what just happened.",
    stack: ["TypeScript", "TUI", "Node"],
  },
];

export const ABOUT = {
  highlights: [
    "Arizona State University",
    "fullstack web development",
    "AI engineering",
    "CLIs, MCP servers and npm packages",
    "genuinely useful",
  ],
};

export const FOOTER = {
  quote: [
    "Too strong a strong vision can kill you - you'll walk right over the edge, firm in the knowledge of the path in front of you.",
    'I\'d much rather have "brownian motion", where a lot of microscopic directed improvements end up pushing the system slowly in a direction that none of the individual developers really had the vision to see on their own.',
  ],
  quoteCitation: "Linus Torvalds (2001-11-30)",
  links: [
    { label: "GitHub", href: SITE.github },
    { label: "LinkedIn", href: SITE.linkedin },
  ],
};

// /bump-counter — the workshop counter. Counters live on Abacus
// (abacus.jasoncameron.dev): free, no account, unlisted unless you know the key.
// The namespace is this site's domain, so the slug needs no setup beyond this.
//
// `last-bump` is a second counter holding the epoch ms of the latest bump, so the
// page can show time since. Writing it needs its admin key — it ships in the
// bundle and can only rewrite that one counter, so keep it scoped to this use.
export const BUMP_COUNTER = {
  namespace: "laishglenberg.github.io",
  name: "bumps",
  label: "Chair bumps",
  clockName: "last-bump",
  clockKey: "3b65ef61-f440-4e6e-80fc-5eeb76864367",
};

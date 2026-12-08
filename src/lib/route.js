// The site is a single page bundle, so /bump-counter is a pathname check rather
// than a router. GitHub Pages answers the deep link with 404.html (a copy of
// index.html, see scripts/copy-404.js) and the app renders the counter there.
const BUMP_PATH = /\/bump-counter\/?$/;
const BUMP_HASH = /^#\/?bump-counter\/?$/;

export const isBumpRoute = () =>
  BUMP_PATH.test(window.location.pathname) || BUMP_HASH.test(window.location.hash);

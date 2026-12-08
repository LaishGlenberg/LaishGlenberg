/** GitHub Pages has no SPA fallback: copy the shell to 404.html so deep links
 *  like /bump-counter load the app instead of GitHub's error page. */
import { copyFile } from "node:fs/promises";

await copyFile("dist/index.html", "dist/404.html");

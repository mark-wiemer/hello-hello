/** @file Redirects, or shows a plain 404. */
import { blogPostPath } from "./paths";

(function () {
  // If a static host serves /404.html for unknown paths (e.g. GitHub Pages),
  // we can do client-side rewrites here.
  const { pathname } = window.location;

  // Post files used to be published as bare pages too, e.g. `/blog/content/2023-04-17-who-am-i/`
  const oldPost = /^\/blog\/content\/\d{4}-\d\d-\d\d-([a-z0-9-]+)\/?$/.exec(pathname);
  if (oldPost) {
    window.location.replace(blogPostPath(oldPost[1]));
    return;
  }

  if (pathname.startsWith("/games")) {
    console.log("Redirecting to trailing slash for /games");
    const lastSegment = pathname.split("/").pop();
    const looksLikeFile = lastSegment && lastSegment.includes(".");

    if (!looksLikeFile) {
      window.location.replace((pathname + "/index.html").replace(/\/\/+/g, "/"));
      return;
    }
  }

  // Default: show a plain 404.
  document.body.textContent = "404";
})();

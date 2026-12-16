/** @file Redirects, or shows a plain 404. */
(function () {
  // If a static host serves /404.html for unknown paths (e.g. GitHub Pages),
  // we can do client-side rewrites here.
  const { pathname } = window.location;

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


// Makes this file a module, so its names stay out of the global scope
export {};

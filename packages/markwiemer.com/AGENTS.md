# markwiemer.com

Start each response with `markwiemer.com:` and any other required prefixes.

- Read [site guidelines](docs/guidelines.md) and follow their content and style
  conventions.
- Read the [test checklist](docs/tests.md) when changing pages, layout, styling,
  or interactions. Preserve its accessibility, responsive, and navigation
  expectations.
- Check the [site README](readme.md) for setup and package commands.
- Review [the shared layout](src/layouts/Layout.astro),
  [global styles](src/public/styles.css), and nearby pages or components before
  introducing visual patterns. Extend the existing theme and responsive
  conventions.
- For content that depends on client-side initialization, keep dependent
  controls and lower-page content hidden until the initial render finishes.
  Delay any loading indicator by 100 ms so instant loads do not flash it;
  reserve the loading area's height.
- Write or update a failing test before changing production behavior. Update this
  file when user feedback establishes a recurring site-specific instruction.
- Don't use repeat empty HTML elements to reserve space, instead, style a single element.
- Title every page `Specific name - markwiemer.com`, e.g. `Home - markwiemer.com` or `Sudoku - markwiemer.com`.
  Only the arcade home page uses "Katherine's Arcade" in its title.
- Use the site's favicon on every page. `npm run check:page-identity` checks titles and icons on the built site.
- Put styles in `.css` files, not in `<style>` blocks or generated CSS in `.astro` files.
- Keep code out of `<script>` tags in `.astro` files: put it in `src/scripts/` and use `src`.
  A script that must run inline passes a self-contained function to `inlineScript`.
  `npm run check:inline-scripts` enforces this.
- Style text fields once, in `src/public/styles.css`. Components only add layout and size.
- Never hardcode a z-index: add it to the z-index table in `src/public/styles.css` and use that variable.
- Take shared timings, like the loading indicator delay, from CSS variables in `src/public/styles.css`.
- Don't repeat a string literal: save it as a constant and reference it, in tests too.
  Exceptions are Markdown and plain HTML, which can't use constants, and a test that pins a published value.

## URLs

- Link to pages from code with `PATHS` or `blogPostPath` from `src/scripts/paths.ts`,
  and add short links to `src/scripts/short-links.ts`.
- Give new pages short canonical URLs at the site root,
  e.g. `/sudoku-katherine`, not `/games/katherines-arcade/sudoku`.
- Start each URL with a word no other page's URL starts with.
- Serve the page at its short URL directly,
  and add redirects in `src/scripts/short-links.ts` only for old or alternate URLs.
- End every internal link's path with a slash, e.g. `/blog/` or `/glossary/#boxel`,
  because GitHub Pages redirects `/page` to `/page/`.
  `npm run check:internal-links` enforces this on the built site, and that every linked page exists.

## Copy (user-facing text)

- Write "résumé" with accents for the document, and "resume" for continuing something.
  Keep URLs, file names, and code plain, e.g. `/resume/`.
- When copy refers to an element of the page
  (button, column heading, table, section, dialog, etc), wrap the element name
  in quotes and use sentence case, don't capitalize the first letter of the element name unless it comes at the beginning of a sentence.
- Focus on the user as the actor, not the page. e.g. `Use "edit" to change contents`, not `"Edit" changes contents`
- Prefer wrapping copy in backticks instead of double quotes or single quotes
- Avoid passive voice
- Avoid overspecifying things like "for this tab" or "for this browser."
- Prefix every displayed error with `Something went wrong: `

## Katherine's Arcade

- Pages live at `/arcade-katherine` and `/<game>-katherine`; register each game in
  `src/scripts/arcade/games.ts`.
- List games alphabetically, here and on the "Games" page.
- Keep game rules in pure TypeScript under `src/scripts/arcade/<game>/` with Vitest tests,
  and keep page scripts in `src/scripts/arcade/ui/` thin.
- Run every game reducer through `createSession` so all moves support undo and redo.
- Keep user-facing arcade text in `src/scripts/arcade/copy.ts`.
- Start every game page with the game, and add the page to `src/e2e/game-first.spec.ts`.
  Everything else (title, description, how to play, status, level, activity, help) goes below the game.
- Use vanilla HTML, CSS and TypeScript. Don't add UI frameworks.
- At the end of every turn that changes files, commit, push, merge, and deploy.

## Testing gotchas

- Filter e2e runs by path, e.g. `npm run playwright -- e2e/workout-timer`.
  A bare name can also match a worktree's folder name and run every spec.
- If `npm run build` fails with `NoImageMetadata`,
  check whether Git LFS downloaded the images in `src/assets`.

- GitHub Pages redirects `/page` to `/page/`, but `astro preview` doesn't.
  Test service worker changes with `startGitHubPagesServer` from `src/e2e/github-pages-server.ts`.

## Workout timer

- Remember settings in `localStorage`. Don't write them to the address bar;
  offer them as a session link to copy instead.
- Keep an opened session link in the address until the user changes a setting.
- The display has two columns: the phase title above the clock, then the progress pie.
  Text must never reach the pie or the border, even at 320px with `Rest 99-100`.
- The 3-2-1 countdown stays visually hidden, but screen readers still announce it.

## CI validation

- `npm run validate:ci` runs `scripts/validate.ts`, which runs package scripts in parallel.
  Add new validations to its task list, with `needs` only for the tasks they depend on.

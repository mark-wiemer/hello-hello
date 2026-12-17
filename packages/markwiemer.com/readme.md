# [markwiemer.com](https://markwiemer.com)

My personal site hosting my articles, pictures of my dog, and other stuff I like 😊 For change history earlier than 2026-01-03, see [archived markwiemer.com GitHub repo](https://github.com/mark-wiemer/markwiemer.com)

## Running locally

Pre-requisites:

- [Node.js 26](https://nodejs.org/) and npm (comes with Node)

Setup:

```sh
npm install
npm run dev
o
```

`o` while the `dev` script is running prompts Vite to **o**pen a browser tab with your page.

## End-to-end tests

`npm run e2e:ci` builds the site and serves it on a free port,
so several sessions can run e2e tests at once.
To test a server you already started, e.g. `npm run dev`,
set `E2E_PORT` to its port, e.g. `npx cross-env E2E_PORT=4321 npm run e2e`.

## Hosting tools

See [admin.md](./admin.md) for how to manage each external service.

- [GitHub Pages](../github/pages/readme.md)
- [Namecheap](https://www.namecheap.com/)

## Developer tools

- [Astro](../astro/readme.md) to build the site
- [Node.js](https://nodejs.org/) to run JavaScript and npm to manage packages
- [Git LFS](../git/readme.md) to better track changes to images
- [GitHub Actions](../github/readme.md) to automatically deploy the site
- [Prettier](https://prettier.io) to format the repo

## Console logs

- I use `console.debug` to keep things clean unless folks are really digging in!
- Edge reports some logs even though I don't want it to:
  - ```
    [Intervention] Images loaded lazily and replaced with placeholders. Load events are deferred. See https://go.microsoft.com/fwlink/?linkid=2048113
    ```

    - Any site that has `img[loading="lazy"]` will have this

  - ```
    Navigated to https://markwiemer.com
    ```

    - Edge just does this for every site

## License

This is FOSS I promise, see [docs/license.txt](./docs/license.txt) for details :)

## Resources

- [Emojipedia](https://emojipedia.org/): Source for high-res transparent-background emojis (double-check that you can re-use them!)
- [Favicon Converter](https://favicon.io/favicon-converter/): don't send copyrighted stuff here without investigating!

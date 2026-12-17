# Hello Hello!

Why use many repo when one repo do trick?

This is a monorepo of all my personal work, with minor exceptions.
AHK++ will stay its own repo for better issue tracking and stargazing.
Websites I maintain beyond markwiemer.com will stay as their own repos
because I use GitHub Pages, which only supports one site per repo.

See also [Mark Wiemer's work](https://github.com/orgs/mark-wiemer-org/projects/1)

## Index

- [AHK++ (ahkpp)](./packages/ahkpp/readme.md): IDE extension for AHK v1 and v2 language support. Includes [ahkpp.com](https://ahkpp.com)
- [Aspire](./packages/aspire/readme.md): Orchestration toolkit for distributed applications
- [Astro](./packages/astro/readme.md): Web framework for content-driven websites
- [Azure](./packages/azure/readme.md): Cloud computing platform
- [Bash](./packages/bash/readme.md): Cross-platform shell
- [Browser](./packages/browser/readme.md): Web browser extensions
- [.NET (dotnet)](./packages/dotnet/readme.md): Open-source framework for any software
  - [Roslyn](./packages/dotnet/roslyn/README.md): The .NET compiler platform, where [I work full-time](https://github.com/mwiemer-microsoft)
- [Five Dice](./packages/five-dice/readme.md): A Yahtzee-like poker dice game I created
- [Git](./packages/git/readme.md): Version control system, includes notes on Git LFS
- [GitHub](./packages/github/readme.md): DevOps platform
  - [Codespaces](./packages/github/codespaces/readme.md): Cloud-based IDE
  - [Pages](./packages/github/pages/readme.md): Personal websites
  - [REST API](./packages/github/rest/readme.md): Bulk interactions
- [Godot](./packages/godot/readme.md): Open-source game engine
- [JavaScript](./packages/javascript/readme.md): Programming language for adding interactivity to websites
  - [jq (jqlang)](./packages/javascript/jq/readme.md): CLI tool for editing JSON files
- [jj (Jujutsu)](./packages/jj/readme.md): Replacement for Git
- [Luanti](./packages/luanti/readme.md): Open-source engine, distribution platform, and client for "boxel" games
- [markwiemer.com](./packages/markwiemer.com/readme.md): My personal website!
- [Melvor Idle](./packages/melvor/readme.md): Heavily moddable RuneScape-inspired game
- [Mocha](./packages/mocha): JavaScript test framework for Node.js and the browser
- [mod.io](./packages/mod.io/readme.md): Site for hosting UGC
- [Modrinth](./packages/modrinth/readme.md): App for managing Minecraft versions and UGC
- [New machine](./packages/new-machine/readme.md): Setup steps for any new machine
- [Notes](./packages/notes/readme.md): Miscellaneous notes: Blog, Bun, Deno, JDial, security, style, web, etc.
- [ocr](./packages/ocr/readme.md): Optical character recognition for recreating searchable databases
- [pnpm](./packages/pnpm/readme.md): JavaScript package manager, alternative to npm
- [Podman](./packages/podman/readme.md): Open-source containerization platform, like Docker
- [POSIX](./packages/posix/readme.md): Set of cross-OS standards by IEEE, includes Shell language and utilities
- [Product recommendations](./packages/product/readme.md): Recommendations for products I maintain
- [React](./packages/react/readme.md): Library for creating complex interactive websites
- [Rust](./packages/rust/readme.md): Programming language emphasizing safety and performance
- [TypeScript](./packages/typescript/readme.md): Programming language that adds types to JavaScript
- [Unified](./packages/unified/readme.md): Software collective for content processing, includes MDX
- [Visual Studio Code](./packages/vscode/readme.md): Mostly open-source IDE, includes sample extension

## Glossary

Quick reference for terms on this page:

- **boxel**: Cubic voxel. Think of games like Minecraft, but not like Astroneer or A Game About Digging a Hole. (I made up this term for this context and haven't seen it in broad use, so I almost always wrap it in quotes: "boxel")
- **DevOps**: Developer operations. Includes security. DevSecOps is a mess of a term, let's stick with DevOps.
- **UGC**: User-generated content. An umbrella term for mods, texture packs, shaders, etc.
- **voxel**: Volume element. Generally refers to a game where players can permanently modify the terrain (Minecraft, Astroneer).

[Full glossary](https://markwiemer.com/glossary)

## Setting up Node.js and npm

This repo uses [Node.js](https://nodejs.org/) as its runtime and [npm](https://www.npmjs.com/) to manage packages.

Use Node.js 26, then run `npm install` at the repo root.

The root `package.json` defines the npm workspace packages and can be treated as my minimal recommendations for any JS package. Although this repo isn't limited to JS, that's where I spend a plurality of my time.

## Repository secrets

Set these in the repo's **Settings > Secrets and variables > Actions**
([GitHub docs](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)).

- `APP_ID`: ID of the GitHub App that adds new issues to [Mark Wiemer's work](https://github.com/orgs/mark-wiemer-org/projects/1),
  used by [`_global-add-to-project.yml`](./.github/workflows/_global-add-to-project.yml).
  Find it on the app's **General** settings page, under **Developer settings > GitHub Apps**
  ([GitHub docs](https://docs.github.com/en/apps/maintaining-github-apps/modifying-a-github-app-registration)).
- `APP_PRIVATE_KEY`: that app's private key (the whole `.pem` file).
  Generate one on the same page under **Private keys**
  ([GitHub docs](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps)).
- `CLOUDFLARE_API_TOKEN`: lets the `markwiemer-api` deploy workflow publish the Worker and run D1 migrations.
  Create it in the Cloudflare dashboard under **My Profile > API Tokens**
  with **Workers Scripts: Edit** and **D1: Edit**, limited to this account
  ([Cloudflare docs](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)).
- `CLOUDFLARE_ACCOUNT_ID`: copy it from **Workers & Pages > Account Details**,
  or press `Ctrl+K` and search `Copy account ID`
  ([Cloudflare docs](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/)).

## Commit messages

I follow a simple "Use imperative, keep it short" approach.

Because [Mocha](https://mochajs.org/next/) follows [Angular commit conventions](https://github.com/angular/angular/blob/26fed34e0e340166b70702d6177ad639bbfa94aa/contributing-docs/commit-message-guidelines.md) to auto-generate release logs, I used that for a while. However, it has the same "folder vs tag" problem of not being able to label a commit as, e.g. impacting both "vscode" and "new-machine". There is also the general "false categorization" problem of "is this a chore? is it a docs update? does it matter?" that is fatiguing. Keeping it simple and relying on a system to review the actual code changes and generate reports from that is more reliable. I don't have such a system, but we can all imagine one, right?

## License

Some software subpackages are restricted by their own license. All subpackages are free and open-source to the best of my knowledge. When not otherwise specified, the MIT license below applies.

MIT

Copyright (c) 2026 Mark Wiemer

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

The software is provided "as is", without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose and noninfringement. In no event shall the authors or copyright holders be liable for any claim, damages or other liability, whether in an action of contract, tort or otherwise, arising from, out of or in connection with the software or the use or other dealings in the software.

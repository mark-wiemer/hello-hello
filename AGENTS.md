- Start each message with [hello-hello] as well as other prefixes you've been instructed to use
- Most work in this repo should be handled within a relevant subfolder of `packages`, see `readme.md` for details
- Read all `AGENTS.md` files relevant to your work before beginning
- Eagerly modify any `AGENTS.md` file based on your experience and user request
- Write failing tests for your changes before writing production code, except for small setup scripts that are run by hand and checked by eye (like those in `packages/new-machine`)
- Commit each test in the same commit as the change that makes it pass,
  not in a separate earlier or later commit
- Keep a ubiquitous language (Eric Evans, Domain-Driven Design): name things the same way in UI copy, code, and tests,
  and give each user-facing app a glossary at the bottom of its page that defines its terms, mostly for users.
  Write glossary terms in lowercase unless they're proper nouns
- In docs and guides for end-users, never chain commands with `&&`.
  Suggest a single package script instead, e.g. `npm run e2e:ci`, adding one if needed
- Never use placeholder text as a label, it's bad for accessibility. Give every field a visible `<label>`

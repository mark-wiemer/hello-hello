# Alphabetize Object Keys

A VS Code extension for alphabetizing JavaScript and TypeScript object keys.

Place the cursor in an object literal and run **Alphabetize Object Keys** from
the Command Palette.

Set `objectKeysAlphabetize.sortOnSave` to `true` to alphabetize object keys
automatically when saving JavaScript and TypeScript files.

## JavaScript API

```js
const {
  alphabetizeObjectLiteralAtOffset,
  alphabetizeObjectLiterals,
} = require('object-keys-alphabetize');
```

`alphabetizeObjectLiteralAtOffset(source, offset)` sorts the smallest object
literal at the source offset.

`alphabetizeObjectLiterals(source)` sorts every outer object literal in a
source file.

## CLI

```sh
object-keys-alphabetize --write src scripts
object-keys-alphabetize --check src scripts
```

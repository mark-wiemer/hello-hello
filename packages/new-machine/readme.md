# Hello new machine

Setup steps for any new machine that I use

Most of this is already covered in the relevant package folders, like `git` and `vscode`.

## Upgrade AdBlock Plus

1. https://accounts.adblockplus.org/en/premium

## Machine-level agent instructions

[`machine-agents.md`](./machine-agents.md) holds my instructions for AI coding agents
that apply to every repo on a machine, such as message prefixes and rules for
public comments and PR descriptions. GitHub Copilot and Claude Code both read it
from their global instruction files:

- Copilot: `~/.copilot/copilot-instructions.md`
- Claude Code: `~/.claude/CLAUDE.md`

### Linux

Run [`linux/link-agent-instructions.sh`](./linux/link-agent-instructions.sh):

```bash
chmod +x ./linux/link-agent-instructions.sh
./linux/link-agent-instructions.sh
```

The script backs up any existing global instruction files to `/tmp`, then
replaces each with a symlink to `machine-agents.md`, so edits in this repo
apply to both agents right away.

### Windows

There's no script yet. Copy the contents of `machine-agents.md` into both
`%USERPROFILE%\.copilot\copilot-instructions.md` and
`%USERPROFILE%\.claude\CLAUDE.md`, creating the folders if needed. Copy it
again whenever `machine-agents.md` changes.

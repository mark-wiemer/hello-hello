# Hello new machine

Setup steps for any new machine that I use

Most of this is already covered in the relevant package folders, like `git` and `vscode`.

## Upgrade AdBlock Plus

1. https://accounts.adblockplus.org/en/premium

## Machine-level agent instructions

[`machine-agents.md`](./machine-agents.md) holds my instructions
for AI coding agents that apply to every repo on a machine.
It's meant to be synced to the "global instructions" location of relevant agents:

- Claude Code: `~/.claude/CLAUDE.md`
- GitHub Copilot: `~/.copilot/copilot-instructions.md`

### Linux

```bash
chmod +x ./linux/link-agent-instructions.sh
./linux/link-agent-instructions.sh
```

This backs up any existing global instruction files to `/tmp`, then
replaces each with a symlink to `machine-agents.md`

### Windows

There's no script (I don't use Windows for coding much), just copy-paste for now.

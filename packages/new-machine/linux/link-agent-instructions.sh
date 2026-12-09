#!/bin/bash
# Symlinks ../machine-agents.md (in packages/new-machine) to the global instruction files
# read by GitHub Copilot and Claude Code, so both agents share one set of instructions.
# Existing files are backed up to /tmp before being replaced.

# Parse flags: --verbose shows command output, --help prints usage
verbose=0
for arg in "$@"; do
    case "$arg" in
        --verbose)
            verbose=1
            ;;
        --help|-h)
            echo "Usage: $(basename "$0") [--verbose]"
            echo
            echo "Creates symlinks from ../machine-agents.md"
            echo "to ~/.copilot/copilot-instructions.md and ~/.claude/CLAUDE.md."
            exit 0
            ;;
    esac
done

# Runs a command, hiding its output unless --verbose was passed
run_cmd() {
    if [[ $verbose -eq 1 ]]; then
        "$@"
    else
        "$@" >/dev/null 2>&1
    fi
}

# Resolve paths relative to this script so it works from any working directory
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source_path="$(dirname "$script_dir")/machine-agents.md"
# Global instruction files for each agent
target_paths=(
    "$HOME/.copilot/copilot-instructions.md"
    "$HOME/.claude/CLAUDE.md"
)

# Replaces one target file with a symlink to source_path, backing up any existing file
link_instructions() {
    local target_path="$1"
    local target_name
    target_name="$(basename "$target_path")"

    echo "Target: $target_path"
    echo "Source: $source_path"

    # Create the agent's config folder if the agent was never run on this machine
    mkdir -p "$(dirname "$target_path")"

    # -L also catches symlinks, including broken ones that -f would miss
    if [ -f "$target_path" ] || [ -L "$target_path" ]; then
        local backup_path
        # Name backups after the target file so backups from one run don't overwrite each other
        backup_path="/tmp/${target_name%.md}-backup-$(date +%Y%m%d-%H%M%S)"
        echo "Backing up existing instructions to: $backup_path"
        run_cmd cp "$target_path" "$backup_path" 2>/dev/null || true
        echo "Removing existing instructions..."
        rm "$target_path"
    fi

    echo "Creating symlink..."
    if run_cmd ln -s "$source_path" "$target_path"; then
        echo "Symlink created successfully"
        ls -la "$target_path"
    else
        echo "Failed to create symlink"
        return 1
    fi
    echo
}

echo "Starting agent instructions symlink setup..."
echo

# Stop at the first failure
for target_path in "${target_paths[@]}"; do
    link_instructions "$target_path" || exit 1
done

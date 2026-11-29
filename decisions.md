# Decisions

- Added a Linux Mint Steam/Cinnamenu refresh script in `packages/new-machine/linux`.
- Steam has no automatic Linux application-menu entry setting for all newly installed games; refreshes must be run manually or scheduled.
- The refresh script filters to installed Steam game manifests, excludes runtimes/tools, and uses 512x512 square PNG logos.

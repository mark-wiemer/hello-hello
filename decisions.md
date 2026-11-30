# Decisions

- Added a Linux Mint Steam/Cinnamenu file-based C# app in `packages/new-machine/linux`.
- Steam has no automatic Linux application-menu entry setting for all newly installed games; refreshes must be run manually or scheduled.
- The refresh app filters to installed Steam game manifests, excludes runtimes/tools, and uses existing Hicolor Steam icons.

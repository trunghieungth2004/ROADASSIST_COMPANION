# Changelog

## [0.1.0] - 2026-11-29

### Added

- Initial Xiaomi Vela quick app for REDMI Watch 6.
- Turn-card-first layout with ETA and clock on the top bar.
- Next-turn, street, distance, next-next, ETA and compass UI.
- Hidden icon-only control dock from Material Symbols.
- Hazard and narrow-road line with one-shot vibration.
- Repeat, mute, end and reroute commands over `system.interconnect`.
- Detail page with remaining distance, speed, reroute, cue sheet and junction preview.
- EN/VI localization.
- Offline cache of the last navigation payload and snapshot.
- Debug/release signing layout with git-crypt.
- CLI build and emulator workflow.
- GitHub CI/release workflow.

### Changed

- Junction snapshots moved off the glance card and onto the detail page.
- End now requires a two-step confirmation.
- Controls are revealed by tapping the top bar or pressing back/crown; they auto-hide after five seconds.

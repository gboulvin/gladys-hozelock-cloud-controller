# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

### Added

- Hozelock Cloud Controller device (one per controller): `Watering` and `Schedule paused` switches, state read from the Hozelock cloud.
- Scene triggers `watering_started` and `watering_stopped`, scene actions `water_now`, `stop_watering`, `pause_schedule` and `resume_schedule`, and the `controller_status` dashboard widget.
- "Test the connection" button, and English, French, German and Spanish texts and documentation.

### Changed

- The integration is cloud only (`transports: ["cloud"]`). `@gladysassistant/integration-sdk` checked: 0.16.1 is the latest version.

### Removed

- The template demo devices, the Open-Meteo weather example and their tests, manifest entries and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-hozelock-cloud-controller/commits/main

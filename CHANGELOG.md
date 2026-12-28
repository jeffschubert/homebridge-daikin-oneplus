# Changelog

All notable changes to this project are documented here. Entries for 4.2.0
onward are written as changes land; earlier entries were reconstructed from the
version notes that used to live in the README and from the commit history
between release tags, so they summarize each release rather than list every
change — and dependency bumps, formatting and other housekeeping are left out.

This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added
- The Circulate Air fan can select Always On (Manual) or resume the saved
  circulation schedule (Auto) in Cloud and Local modes.
- Node.js 26 is now a supported version, so Homebridge no longer warns about it.

## 4.3.0 — 2026-12-06

### Added
- Local mode: set Connection Mode to Local to control thermostats directly
  on your network through the Daikin One Local API, without the Daikin cloud
  (#80). Local mode supports mode, setpoints, display units, indoor
  temperature and humidity, state switches, emergency heat and the Circulate
  Air fan (on/off). Accessories it can't support are removed.
- Switching between cloud and local mode keeps existing accessories: devices
  are matched to them by name, or by an optional per-thermostat Device ID.
- Local mode finds thermostats automatically via mDNS (Discover Thermostats
  Automatically, on by default) and follows a thermostat whose IP address
  changes. Thermostats can still be listed by address, and must be when
  discovery is off.

### Changed
- Daikin credentials are only required in cloud mode.
- The settings form groups the Daikin login and the local thermostat list into
  Cloud Connection and Local Connection sections. Both are kept when switching
  modes, and the form warns when the selected mode's settings are missing.
- A change that doesn't go through (rejected by Daikin, a network error, or
  no data yet) now shows an error in the Home app instead of appearing to
  succeed until the next refresh, and automations see it as failed (#85). A
  failed mode change no longer leaves the new mode showing.

### Fixed
- The thermostat shows as cooling, not idle, while the system overcools to
  dehumidify (#86).
- The outdoor temperature sensor keeps its last reading when Daikin reports
  no outdoor temperature (255), instead of triggering an illegal-value
  warning (#32).

## 4.2.0 — 2026-09-24

### Added
- HTTP push history consumer: readings can be POSTed as JSON to any endpoint,
  either as each one is captured (the default) or batched on an interval.
  Configured via Push History to an HTTP Endpoint, Push URL, Push Token, Push
  Authentication (`Authorization: Bearer` / `X-Api-Key` / none), Push Body
  Format, Push Interval, Push Batch Size and Push Buffer Size.

### Changed
- Dependency refresh: eslint 10.11, prettier 3.9.8, `@eslint/js` 10, globals 17.

## 4.1.1 — 2026-09-10

### Added
- History files are gzip-compressed once their day has ended, to reduce disk
  usage. Enabled by default; configurable via Compress History Files.

## 4.1.0 — 2026-09-10

### Added
- Device data is routed to pluggable history consumers, including a history file
  consumer that writes daily JSONL files with a configurable path and retention.
- Raw Daikin API data can optionally be attached to each reading, filtered to a
  chosen set of fields.

### Fixed
- `schedOverride` is cleared when the Away switch is turned off with
  Auto Resume Schedule enabled.

## 4.0.0 — 2025-12-13

### Added
- System State switches, indicating the thermostat's current state.
- Device data logging.

### Changed
- Minimum Homebridge version increased to 1.8; minimum Node version increased to 18.
- Better support for multiple thermostats.
- HTTP calls use `fetch` instead of axios.

## 3.2.3 — 2025-11-03

### Fixed
- Reverted an overly restrictive Node compatibility range.

## 3.2.2 — 2025-10-29

### Added
- Homebridge v2 support.

## 3.2.1 — 2024-09-09

### Fixed
- The heating threshold is returned as the target temperature in Auto mode.
- Accessories are no longer discovered for known but offline devices, and AQI
  discovery handles missing device data.

## 3.2.0 — 2024-01-05

### Added
- Outdoor temperature sensor, with a config option to skip loading it.
- Debug logging option.

### Changed
- Both thresholds are set at once in Auto mode, and the schedule is refreshed
  after writes.
- Threshold step size and the allowable target temperature range were updated.

### Fixed
- Token expiration is no longer always computed as being in the past.

## 3.1.2 — 2022-12-17

### Fixed
- Automations could not change the temperature
  ([#28](https://github.com/jeffschubert/homebridge-daikin-oneplus/issues/28)).

## 3.1.1 — 2022-10-29

### Changed
- Reworked how the schedule resumes after the Away switch is toggled off.

## 3.1.0 — 2022-10-11

### Added
- Schedule switch accessory, to enable/disable the thermostat's schedule.

### Changed
- The Away accessory observes the Schedule switch and ignores `geoFencingEnabled`.

## 3.0.0 — 2022-06-25

### Changed
- Minimum Node version increased to 14, along with the supported Homebridge versions.
- Credentials use an `x-schema-form` in the Homebridge config UI.
- Plugin is now Homebridge-verified.

## 2.1.0 — 2022-06-05

### Added
- Circulate Air fan accessory.

### Changed
- More reliable accessory updates, consolidated PUT requests, and improved
  error handling and logging.

## 2.0.0 — 2021-12-27

### Changed
- The Daikin API is checked every 3 minutes, or on demand while interacting with
  HomeKit, instead of every 10 seconds.
- After an update, wait up to 15 seconds before checking the API so HomeKit
  doesn't show stale data.

## 1.0.0 — 2021-06-14

Initial release.

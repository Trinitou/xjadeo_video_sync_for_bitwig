# Changelog

## 0.4.0 — Bitwig Studio 6 update

### Added

- Bitwig Studio 6.x compatibility using Controller API 18
- verified support for Bitwig Studio 6.1 Beta 4 and XJadeo 0.8.15
- Russian setup and usage guide
- macOS launcher and automatic XJadeo discovery on Windows
- one-click automatic installers for Windows, macOS, and Linux
- automated controller-script tests and reproducible ZIP build

### Fixed

- removed the unsupported `/jadeo/frame_rate` OSC message; frame rate is now used only to convert Bitwig seconds to XJadeo frames
- frame position and offset are resent when the selected frame rate changes
- fixed the missing call that prevented **Flush!** from invalidating the OSD state
- fixed the invalid OSD mode sent when the controller exits
- fixed asymmetric rounding for negative sub-frame offsets
- fixed an implicit global `frameRate` variable
- increased the maximum video path length from 256 to 1024 characters
- reduced redundant OSC messages

## 0.3.0

### Added

- Linux setup documentation
- common frame-rate presets and a custom option
- migration of the legacy **FPS** project setting

## 0.2.0

### Added

- project offset and loop settings
- timecode/frame-number overlay preference

## 0.1.1

- added changelog and license to the release
- normalized XJadeo naming

## 0.1.0

- initial controller script using XJadeo OSC on UDP port `12345`

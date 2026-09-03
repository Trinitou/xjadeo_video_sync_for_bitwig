# XJadeo Video Sync for Bitwig Studio 6

Video playback synchronized to the Bitwig Studio transport through XJadeo's OSC interface.

This update is based on [Trinitou's original project](https://github.com/Trinitou/xjadeo_video_sync_for_bitwig) and keeps its controller UUID, saved-project settings, and MIT license. Version 0.4.0 has been updated for Bitwig Studio 6.x and XJadeo 0.8.15.

## Compatibility

- Bitwig Studio 6.0 or newer; verified against 6.1 Beta 4 / Controller API 18
- XJadeo 0.8.15 or newer
- Windows 10/11, macOS, or Linux

The current stable Bitwig Studio release is 6.0.11. Bitwig Studio 6.1 is still in beta at the time of this update; the script is compatible with both.

## Install

### Option 1: One-Click Automatic Installer (Recommended)

1. Download `XJadeo_Video_Sync_Bitwig_6_1_0.4.0.zip` from [Releases](../../releases) and extract it.
2. Run the installer:
   - **Windows**: double-click `install.bat`
   - **macOS / Linux**: run `./install.sh` in Terminal
3. The installer will automatically copy all files to the Bitwig Controller Scripts folder, verify XJadeo, and create a Desktop launcher shortcut.
4. In Bitwig Studio, open **Dashboard → Settings → Controllers → Add Controller**, select **XJadeo → XJadeo Video Sync**, and click **Add**.

### Option 2: Manual Installation

1. Download or build `XJadeo_Video_Sync_Bitwig_6_1_0.4.0.zip`.
2. Extract its contents into a folder named `XJadeo` inside Bitwig's Controller Scripts folder:
   - Windows: `%USERPROFILE%\Documents\Bitwig Studio\Controller Scripts\XJadeo`
   - macOS/Linux: `~/Bitwig Studio/Controller Scripts/XJadeo`
3. In Bitwig, open **Dashboard → Settings → Controllers → Add Controller**.
4. Select vendor **XJadeo**, product **XJadeo Video Sync**, then click **Add**.
5. Use the controller's **?** button for the included guide.

Russian instructions are in [ИНСТРУКЦИЯ_RU.md](ИНСТРУКЦИЯ_RU.md).

## Development

Run the tests and build the release ZIP:

```powershell
node tests/xjadeo-video-sync.test.js
pwsh -File scripts/build.ps1
```

## License

MIT. See [LICENSE](LICENSE). Original work copyright remains with its author.

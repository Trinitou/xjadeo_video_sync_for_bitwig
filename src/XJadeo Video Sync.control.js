loadAPI(18);

host.setShouldFailOnDeprecatedUse(true);

// Keep the original UUID so existing Bitwig projects/controllers upgrade in place.
host.defineController(
   "XJadeo",
   "XJadeo Video Sync",
   "0.4.0",
   "295c10cb-b8d6-416b-9be5-dc2375936ac0",
   "Trinitou (Bitwig 6 update)"
);

var OSC_HOST = "127.0.0.1";
var OSC_PORT = 12345;

var CUSTOM_FRAME_RATE_OPTION = "Custom";
var FRAME_RATE_OPTIONS = [
   "23.976",
   "24",
   "25",
   "29.97",
   "30",
   "50",
   "59.94",
   "60",
   CUSTOM_FRAME_RATE_OPTION
];

var LEGACY_FRAME_RATE_DEFAULT = 24;
var OSD_FLAG_FRAME_NUMBER = 1;
var OSD_FLAG_TIMECODE = 16;

var oscConnection;
var playPositionSeconds;

var onTopSetting;
var timeDisplayModeSetting;
var pathSetting;
var frameRateSetting;
var customFrameRateSetting;
var legacyFrameRateSetting;
var offsetHoursSetting;
var offsetMinutesSetting;
var offsetSecondsSetting;
var loopSetting;

var legacyFrameRateHandled = false;
var activeFrameRate = null;
var lastOnTopState = null;
var lastOsdFlags = null;
var lastVideoPath = null;
var lastFrame = null;
var lastFrameOffset = null;
var lastLoopState = null;

function invalidateAll() {
   lastOnTopState = null;
   lastOsdFlags = null;
   lastVideoPath = null;
   lastFrame = null;
   lastFrameOffset = null;
   lastLoopState = null;
}

function updateOnTop(onTop) {
   if (onTop === lastOnTopState) {
      return;
   }

   oscConnection.sendMessage("/jadeo/cmd", "window ontop " + (onTop ? "on" : "off"));
   lastOnTopState = onTop;
   host.println("Sent 'Keep on top' state: " + (onTop ? "on" : "off"));
}

function osdFlagsForMode(timeDisplayMode) {
   switch (timeDisplayMode) {
      case "Timecode":
         return OSD_FLAG_TIMECODE;
      case "Frame number":
         return OSD_FLAG_FRAME_NUMBER;
      case "Off":
         return 0;
      default:
         host.errorln("Invalid Time display mode: " + timeDisplayMode);
         return 0;
   }
}

function updateTextDisplaySettings(timeDisplayMode) {
   var osdFlags = osdFlagsForMode(timeDisplayMode);
   if (osdFlags === lastOsdFlags) {
      return;
   }

   oscConnection.sendMessage("/jadeo/cmd", "osd mode " + osdFlags);
   lastOsdFlags = osdFlags;
   host.println("Sent 'Time display' setting: " + timeDisplayMode);
}

function updateVideo(path) {
   if (path === lastVideoPath) {
      return false;
   }

   // An empty path closes the current file in XJadeo.
   oscConnection.sendMessage("/jadeo/load", path);
   lastVideoPath = path;
   host.println("Sent video path: '" + path + "'");
   return true;
}

function updateFrame(frame) {
   if (frame === lastFrame) {
      return;
   }

   oscConnection.sendMessage("/jadeo/seek", frame);
   lastFrame = frame;
}

function updateFrameOffset(frameOffset) {
   if (frameOffset === lastFrameOffset) {
      return;
   }

   oscConnection.sendMessage("/jadeo/offset", frameOffset);
   lastFrameOffset = frameOffset;
   host.println("Sent frame offset: " + frameOffset);
}

function updateLoop(loop) {
   if (loop === lastLoopState) {
      return;
   }

   oscConnection.sendMessage("/jadeo/art/loop", loop ? 1 : 0);
   lastLoopState = loop;
   host.println("Sent 'Loop' state: " + (loop ? "on" : "off"));
}

function handleLegacyFrameRateSetting() {
   legacyFrameRateSetting.hide();

   if (legacyFrameRateHandled) {
      return;
   }
   legacyFrameRateHandled = true;

   var legacyFrameRate = legacyFrameRateSetting.getRaw();
   if (legacyFrameRate === LEGACY_FRAME_RATE_DEFAULT || legacyFrameRate === 0) {
      return;
   }

   var legacyAsText = String(legacyFrameRate);
   var usePreset = FRAME_RATE_OPTIONS.indexOf(legacyAsText) !== -1;
   frameRateSetting.set(usePreset ? legacyAsText : CUSTOM_FRAME_RATE_OPTION);
   customFrameRateSetting.setRaw(usePreset ? LEGACY_FRAME_RATE_DEFAULT : legacyFrameRate);
   legacyFrameRateSetting.setRaw(LEGACY_FRAME_RATE_DEFAULT);
   host.println("Transferred legacy FPS setting (" + legacyFrameRate + ") to Frame Rate");
}

function getSelectedFrameRate() {
   handleLegacyFrameRateSetting();

   var selectedOption = frameRateSetting.get();
   var useCustom = selectedOption === CUSTOM_FRAME_RATE_OPTION;
   if (useCustom) {
      customFrameRateSetting.show();
   } else {
      customFrameRateSetting.hide();
   }

   var frameRate = Number(useCustom ? customFrameRateSetting.getRaw() : selectedOption);
   if (!isFinite(frameRate) || frameRate <= 0) {
      host.errorln("Invalid frame rate; using 24 FPS");
      frameRate = 24;
   }

   if (frameRate !== activeFrameRate) {
      activeFrameRate = frameRate;
      lastFrame = null;
      lastFrameOffset = null;
      host.println("Using video frame rate: " + frameRate + " FPS");
   }

   return frameRate;
}

function addFlushButton(settings) {
   settings.getSignalSetting("Flush", "Video window", "Flush!").addSignalObserver(function () {
      invalidateAll();
   });
}

function init() {
   oscConnection = host.getOscModule().connectToUdpServer(OSC_HOST, OSC_PORT, null);

   var preferences = host.getPreferences();
   onTopSetting = preferences.getBooleanSetting("Keep on top", "Video window", true);
   onTopSetting.markInterested();
   timeDisplayModeSetting = preferences.getEnumSetting(
      "Time display",
      "Video window",
      ["Off", "Timecode", "Frame number"],
      "Off"
   );
   timeDisplayModeSetting.markInterested();

   var documentState = host.getDocumentState();
   pathSetting = documentState.getStringSetting("Path", "File", 1024, "");
   pathSetting.markInterested();

   // Hidden migration setting retained so projects made with versions 0.1/0.2 keep their FPS.
   legacyFrameRateSetting = documentState.getNumberSetting(
      "FPS",
      "File",
      24,
      60,
      0.01,
      "",
      LEGACY_FRAME_RATE_DEFAULT
   );
   legacyFrameRateSetting.markInterested();

   frameRateSetting = documentState.getEnumSetting(
      "Frame Rate",
      "File",
      FRAME_RATE_OPTIONS,
      "24"
   );
   frameRateSetting.markInterested();

   customFrameRateSetting = documentState.getNumberSetting(
      "Custom Frame Rate",
      "File",
      1,
      120,
      0.001,
      " FPS",
      24
   );
   customFrameRateSetting.markInterested();

   offsetHoursSetting = documentState.getNumberSetting("Offset (h)", "Time", -24, 24, 1, " h", 0);
   offsetHoursSetting.markInterested();
   offsetMinutesSetting = documentState.getNumberSetting("Offset (min)", "Time", -60, 60, 1, " min", 0);
   offsetMinutesSetting.markInterested();
   offsetSecondsSetting = documentState.getNumberSetting("Offset (s)", "Time", -60, 60, 0.001, " s", 0);
   offsetSecondsSetting.markInterested();

   // Enum is intentionally retained for compatibility with saved projects from older releases.
   loopSetting = documentState.getEnumSetting("Loop", "Time", ["Off", "On"], "Off");
   loopSetting.markInterested();

   addFlushButton(preferences);
   addFlushButton(documentState);

   playPositionSeconds = host.createTransport().playPositionInSeconds();
   playPositionSeconds.markInterested();

   invalidateAll();
   host.println("XJadeo Video Sync 0.4.0 initialized for Bitwig Studio 6.x");
}

function flush() {
   updateOnTop(onTopSetting.get());
   updateTextDisplaySettings(timeDisplayModeSetting.get());

   var frameRate = getSelectedFrameRate();
   var videoChanged = updateVideo(pathSetting.get());
   if (videoChanged) {
      lastFrame = null;
      lastFrameOffset = null;
   }

   var offsetSeconds =
      offsetSecondsSetting.getRaw() +
      60 * offsetMinutesSetting.getRaw() +
      3600 * offsetHoursSetting.getRaw();

   // Math.round keeps positive and negative sub-frame offsets symmetrical.
   updateFrameOffset(Math.round(offsetSeconds * frameRate));
   updateFrame(Math.floor(playPositionSeconds.get() * frameRate));
   updateLoop(loopSetting.get() === "On");
}

function exit() {
   if (!oscConnection) {
      return;
   }

   updateVideo("");
   updateTextDisplaySettings("Off");
}

loadAPI(17);

host.setShouldFailOnDeprecatedUse(true);

host.defineController("XJadeo", "XJadeo Video Sync", "0.3", "295c10cb-b8d6-416b-9be5-dc2375936ac0", "Trinitou");

var oscConnection;

var lastOnTopState;
function invalidateLastOnTopState() {
   lastOnTopState = null;
}
function updateOnTop(onTop) {
   if(onTop == lastOnTopState)
      return;
   oscConnection.sendMessage("/jadeo/cmd", "window ontop " + (onTop ? "on" : "off"));
   lastOnTopState = onTop;
   host.println("Sent 'Keep on top' state: " + (onTop ? "on" : "off"));
}

var lastOsdFlags;
function invalidateLastTextDisplaySettings() {
   lastOsdFlags = null;
}
let osdFlag_timeCode = 16;
let osdFlag_frameNunber = 1;
function updateTextDisplaySettings(timeDisplayMode) {
   let osdFlags = 0; // no flag set
   switch (timeDisplayMode) {
      case  "Timecode": // show VTC timecode
         osdFlags |= osdFlag_timeCode;
         break;
      case "Frame number": // show VTC frame number
         osdFlags |= osdFlag_frameNunber;
         break;
      case "Off":
         break; // no flag to set
      default:
         host.errorln("invalid timeDisplayMode!");
         break;
   }

   // potential other osd flags:
   // osdFlags |= 2; // show external timecode
   // osdFlags |= 4; // show text

   if(osdFlags == lastOsdFlags)
      return;
   oscConnection.sendMessage("/jadeo/cmd", "osd mode " + osdFlags);
   lastOsdFlags = osdFlags;

   var timeDisplaySettingAsText;
   if (osdFlags & osdFlag_timeCode)
      timeDisplaySettingAsText = "Timecode";
   else if (osdFlags & osdFlag_frameNunber)
      timeDisplaySettingAsText = "Frame number";
   else
      timeDisplaySettingAsText = "Off";
   host.println("Sent 'Time display' setting: " + timeDisplaySettingAsText);
}

var lastVideoPath;
function invalidateLastVideoPath() {
   lastVideoPath = null;
}
function updateVideo(path) {
   if (path === lastVideoPath)
      return false;
   oscConnection.sendMessage("/jadeo/load", path); // sending an empty path will close current video file
   host.println("Sent video path: '" + path + "'");
   lastVideoPath = path;
   return true;
}

var lastFrame;
function invalidateLastFrame() {
   lastFrame = -1;
}
function updateFrame(frame) {
   if (frame != lastFrame) {
      oscConnection.sendMessage("/jadeo/seek", frame);
      lastFrame = frame;
      // host.println("Sent frame: " + lastFrame);
   }
}

var lastFrameOffset;
function invalidateLastFrameOffset() {
   lastFrameOffset = null;
}
function updateFrameOffset(frameOffset) {
   if (frameOffset != lastFrameOffset) {
      oscConnection.sendMessage("/jadeo/offset", frameOffset);
      lastFrameOffset = frameOffset;
      host.println("Sent frame offset: " + lastFrameOffset);
   }
}

var lastFrameRate;
function invalidateLastFrameRate() {
   lastFrameRate = null;
}
function updateFrameRate(frameRate) {
   if (frameRate === lastFrameRate)
      return;
   oscConnection.sendMessage("/jadeo/frame_rate", frameRate);
   lastFrameRate = frameRate;
   host.println("Sent frame rate: " + frameRate);
}

var lastCustomFrameRateVisible;
function invalidateLastCustomFrameRateVisibility() {
   lastCustomFrameRateVisible = null;
}
function updateCustomFrameRateVisibility(visible) {
   if (visible === lastCustomFrameRateVisible)
      return;
   visible ? customFrameRateSetting.show() : customFrameRateSetting.hide();
   lastCustomFrameRateVisible = visible;
}

var lastLoopState;
function invalidateLastLoopState() {
   lastLoopState = null;
}
function updateLoop(loop) {
   if(loop == lastLoopState)
      return;
   oscConnection.sendMessage("/jadeo/art/loop", loop ? 1 : 0);
   lastLoopState = loop;
   host.println("Sent 'Loop' state: " + (loop ? "on" : "off"));
}

function invalidateAll() {
   invalidateLastOnTopState();
   invalidateLastTextDisplaySettings();
   invalidateLastVideoPath();
   invalidateLastFrame();
   invalidateLastFrameOffset();
   invalidateLastLoopState();
   invalidateLastFrameRate();
   invalidateLastCustomFrameRateVisibility();
   invalidateLegacyFrameRateSetting();
}

var onTopSetting;
var timeDisplayModeSetting;
var pathSetting;
var frameRateSetting;
var customFrameRateSetting;
var offsetHoursSetting;
var offsetMinutesSetting;
var offsetSecondsSetting;
var loopSetting;
var pos;

const customFrameRateOption = "Custom";
const frameRateOptions = ["23.976", "24", "25", "29.97", "30", "50", "59.94", "60", customFrameRateOption];

var legacyFrameRateSetting;
const legacyFrameRateDefault = 24;
var legacyFrameRateSettingChanged = true; // set by value observer, so the migration only runs when needed instead of on every flush
function invalidateLegacyFrameRateSetting() {
   legacyFrameRateSettingChanged = true;
}
function handleLegacyFrameRateSetting()
{
   if (!legacyFrameRateSettingChanged)
      return;
   legacyFrameRateSettingChanged = false;
   legacyFrameRateSetting.hide(); // always hidden. Use .show() for debugging if necessary
   const legacyFrameRate = legacyFrameRateSetting.getRaw();
   if (legacyFrameRate !== legacyFrameRateDefault && legacyFrameRate !== 0)
   {
      const useOption = frameRateOptions.includes(legacyFrameRate.toString());
      frameRateSetting.set(useOption ? legacyFrameRate.toString() : customFrameRateOption);
      customFrameRateSetting.setRaw(useOption ? legacyFrameRateDefault : legacyFrameRate);
      legacyFrameRateSetting.setRaw(legacyFrameRateDefault);
      println(`Transferred old legacy \"FPS\" setting (${legacyFrameRate}) over to new framerate options`);
   }
}

function init() {
   oscConnection = host.getOscModule().connectToUdpServer("localhost", 12345, null);

   let prefs = host.getPreferences();

   onTopSetting = prefs.getBooleanSetting("Keep on top", "Video window", true);
   onTopSetting.markInterested();
   timeDisplayModeSetting = prefs.getEnumSetting("Time display", "Video window", ["Off", "Timecode", "Frame number"], "Off");
   timeDisplayModeSetting.markInterested();

   let docState = host.getDocumentState();

   pathSetting = docState.getStringSetting("Path", "File", 256, "");
   pathSetting.markInterested();

   legacyFrameRateSetting = docState.getNumberSetting("FPS", "File", 24, 60, 0.01, "", legacyFrameRateDefault);
   legacyFrameRateSetting.markInterested();
   legacyFrameRateSetting.addValueObserver(function () {
      invalidateLegacyFrameRateSetting();
   });

   frameRateSetting = docState.getEnumSetting("Frame Rate", "File", frameRateOptions, "24");
   frameRateSetting.markInterested();

   customFrameRateSetting = docState.getNumberSetting("Custom Frame Rate", "File", 1, 120, 0.01, "", 24);
   customFrameRateSetting.markInterested();

   offsetHoursSetting = docState.getNumberSetting("Offset (h)", "Time", -24, 24, 1, "", 0.0);
   offsetHoursSetting.markInterested();
   offsetMinutesSetting = docState.getNumberSetting("Offset (min)", "Time", -60, 60, 1, "", 0.0);
   offsetMinutesSetting.markInterested();
   offsetSecondsSetting = docState.getNumberSetting("Offset (s)", "Time", -60, 60, 0.001, "", 0.0); // step resolution: 0.001 -> milliseconds precision
   offsetSecondsSetting.markInterested();

   // loopSetting = docState.getBooleanSetting("Loop", "Time", false); // seemingly a bug in Bitwig Studio 4.4.8: Boolean settings not displayed in documentState, sent to support
   loopSetting = docState.getEnumSetting("Loop", "Time", ["Off", "On"], "Off"); // workaround: enum setting
   loopSetting.markInterested();

   // add flush command to both the preferences and document state for easy access:
   let settings = [prefs, docState];
   for(var i = 0; i < settings.length; i++) {
      settings[i].getSignalSetting("Flush", "Video window", "Flush!").addSignalObserver(function () {
         invalidateAll();
      });
   }

   pos = host.createTransport().playPositionInSeconds();
   pos.markInterested();

   invalidateAll();

   println("XJadeo Video Sync initialized!");
}

function flush() {
   updateOnTop(onTopSetting.get());
   updateTextDisplaySettings(timeDisplayModeSetting.get());

   handleLegacyFrameRateSetting();
   const useCustomFramerate = frameRateSetting.get() === customFrameRateOption;
   frameRate = useCustomFramerate ? customFrameRateSetting.getRaw() : frameRateSetting.get();

   if (updateVideo(pathSetting.get())) {
      invalidateLastFrame();
      invalidateLastFrameOffset();
      invalidateLastFrameRate(); // re-send the frame rate after (re)loading a video
      invalidateLastCustomFrameRateVisibility(); // video change usually means a project switch
   }
   updateCustomFrameRateVisibility(useCustomFramerate);
   updateFrameRate(frameRate);

   const offsetSeconds = offsetSecondsSetting.getRaw() + 60 * offsetMinutesSetting.getRaw() + 3600 * offsetHoursSetting.getRaw();
   updateFrameOffset(Math.floor(offsetSeconds * frameRate));
   updateFrame(Math.floor(pos.get() * frameRate));
   updateLoop(loopSetting.get() === "On");
}

function exit() {
   updateVideo("");
   updateTextDisplaySettings("");
}

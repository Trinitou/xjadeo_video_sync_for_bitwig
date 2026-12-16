loadAPI(17);

host.setShouldFailOnDeprecatedUse(true);

host.defineController("XJadeo", "XJadeo Video Sync", "0.3", "295c10cb-b8d6-416b-9be5-dc2375936ac0", "Trinitou");

const oscPorts = [12345, 12346, 12347];
var oscConnectionsByPort = {};
var activeOscPort = oscPorts[0];
var oscConnection;

function selectOscPort(port) {
   if (!oscConnectionsByPort[port])
      return false;
   if (activeOscPort === port && oscConnection === oscConnectionsByPort[port])
      return true;
   oscConnection = oscConnectionsByPort[port];
   activeOscPort = port;
   invalidateAll();
   host.println("Using OSC port: " + port);
   return true;
}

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
var autoLaunchSetting;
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

var filePickerProcess = null;

function buildFilePickerCommand(currentPath) {
   if (host.platformIsLinux()) {
      const script =
         'if command -v zenity >/dev/null 2>&1; then ' +
            'if [ -n "$1" ]; then ' +
               'exec zenity --file-selection --title="Select video file" ' +
                  '--file-filter="Video files | *.mp4 *.mov *.mkv *.avi *.webm *.m4v *.mpg *.mpeg *.wmv *.flv *.ogv" ' +
                  '--file-filter="All files | *" --filename="$1"; ' +
            'else ' +
               'exec zenity --file-selection --title="Select video file" ' +
                  '--file-filter="Video files | *.mp4 *.mov *.mkv *.avi *.webm *.m4v *.mpg *.mpeg *.wmv *.flv *.ogv" ' +
                  '--file-filter="All files | *"; ' +
            'fi; ' +
         'elif command -v kdialog >/dev/null 2>&1; then ' +
            'exec kdialog --getopenfilename "${1:-$HOME}" "Video files (*.mp4 *.mov *.mkv *.avi *.webm *.m4v *.mpg *.mpeg *.wmv *.flv *.ogv)|All files (*)" --title "Select video file"; ' +
         'else exit 127; fi';
      return ["sh", "-c", script, "_", currentPath || ""];
   }
   if (host.platformIsMac()) {
      return ["osascript", "-e", 'POSIX path of (choose file with prompt "Select video file")'];
   }
   if (host.platformIsWindows()) {
      const ps =
         "Add-Type -AssemblyName System.Windows.Forms; " +
         "$d = New-Object System.Windows.Forms.OpenFileDialog; " +
         "$d.Title = 'Select video file'; " +
         "$d.Filter = 'Video files|*.mp4;*.mov;*.mkv;*.avi;*.webm;*.m4v;*.mpg;*.mpeg;*.wmv|All files|*.*'; " +
         "if ($d.ShowDialog() -eq 'OK') { [Console]::Out.Write($d.FileName) }";
      return ["powershell", "-NoProfile", "-STA", "-Command", ps];
   }
   return null;
}

function closeFilePickerProcess() {
   if (filePickerProcess === null)
      return;
   try {
      if (filePickerProcess.isAlive())
         filePickerProcess.destroy();
   } catch (e) {
      // ignore cleanup errors on shutdown
   }
   filePickerProcess = null;
}

function openVideoFilePicker() {
   if (filePickerProcess !== null) {
      host.println("File picker is already open.");
      return;
   }
   if (typeof Java === "undefined" || typeof Java.type !== "function") {
      host.errorln("File picker unavailable: Java.type is not exposed in this Bitwig runtime.");
      host.showPopupNotification("File picker unavailable (Java.type blocked)");
      return;
   }

   const cmd = buildFilePickerCommand(pathSetting.get());
   if (!cmd) {
      host.errorln("File picker unsupported on this platform.");
      return;
   }

   let ProcessBuilder, ArrayList, BufferedReader, InputStreamReader, Redirect;
   try {
      ProcessBuilder = Java.type("java.lang.ProcessBuilder");
      ArrayList = Java.type("java.util.ArrayList");
      BufferedReader = Java.type("java.io.BufferedReader");
      InputStreamReader = Java.type("java.io.InputStreamReader");
      Redirect = Java.type("java.lang.ProcessBuilder$Redirect");
   } catch (e) {
      host.errorln("File picker unavailable: Java class access blocked (" + e + ")");
      host.showPopupNotification("File picker unavailable (Java access blocked)");
      return;
   }

   try {
      const args = new ArrayList();
      for (var i = 0; i < cmd.length; i++)
         args.add(cmd[i]);
      const pb = new ProcessBuilder(args);
      if (Redirect && Redirect.DISCARD)
         pb.redirectError(Redirect.DISCARD);
      filePickerProcess = pb.start();
   } catch (e) {
      filePickerProcess = null;
      host.errorln("Failed to launch file picker: " + e);
      return;
   }

   function pollPicker() {
      const proc = filePickerProcess;
      if (proc === null)
         return;
      if (proc.isAlive()) {
         host.scheduleTask(pollPicker, 150);
         return;
      }
      filePickerProcess = null;

      const exitCode = proc.exitValue();
      let selectedPath = "";
      let reader = null;
      try {
         reader = new BufferedReader(new InputStreamReader(proc.getInputStream(), "UTF-8"));
         const line = reader.readLine();
         if (line !== null)
            selectedPath = String(line).trim();
      } catch (e) {
         host.errorln("Failed to read file picker output: " + e);
      } finally {
         if (reader !== null) {
            try { reader.close(); } catch (e) {}
         }
      }

      if (exitCode === 127) {
         host.errorln("File picker unavailable: install zenity or kdialog.");
         host.showPopupNotification("Install zenity or kdialog to use the file picker");
         return;
      }
      if (exitCode !== 0 || selectedPath.length === 0)
         return; // user cancelled

      if (selectedPath.length > 256)
         host.errorln("Selected path exceeds 256 characters and may be truncated by Bitwig.");

      pathSetting.set(selectedPath);
      if (selectedPath === lastVideoPath && autoLaunchSetting.get())
         ensureXjadeoRunning(false);
      host.requestFlush();
      host.println("Selected video path: '" + selectedPath + "'");
   }

   host.scheduleTask(pollPicker, 150);
}

var xjadeoProcess = null;
var xjadeoLaunching = false;

function isJavaInteropAvailable() {
   return typeof Java !== "undefined" && typeof Java.type === "function";
}

function isUdpPortFree(port) {
   if (!isJavaInteropAvailable())
      return false;
   let DatagramSocket;
   try {
      DatagramSocket = Java.type("java.net.DatagramSocket");
   } catch (e) {
      return false;
   }
   let sock = null;
   try {
      sock = new DatagramSocket(port);
      return true;
   } catch (e) {
      return false;
   } finally {
      if (sock !== null) {
         try { sock.close(); } catch (e) {}
      }
   }
}

function findFreeOscPort() {
   for (var i = 0; i < oscPorts.length; i++) {
      if (isUdpPortFree(oscPorts[i]))
         return oscPorts[i];
   }
   return null;
}

function findRunningXjadeoPort() {
   if (xjadeoProcess !== null) {
      try {
         if (xjadeoProcess.isAlive())
            return activeOscPort;
      } catch (e) {}
      xjadeoProcess = null;
   }
   if (!isJavaInteropAvailable())
      return null;

   let ProcessHandle;
   try {
      ProcessHandle = Java.type("java.lang.ProcessHandle");
   } catch (e) {
      return null;
   }

   let stream = null;
   let sawJadeoWithoutArgs = false;
   try {
      stream = ProcessHandle.allProcesses();
      const it = stream.iterator();
      while (it.hasNext()) {
         const ph = it.next();
         const info = ph.info();
         const cmdOpt = info.command();
         if (!cmdOpt || !cmdOpt.isPresent())
            continue;
         const cmd = String(cmdOpt.get()).toLowerCase();
         const base = cmd.replace(/^.*[\/\\]/, "");
         if (base !== "xjadeo" && base !== "xjadeo.exe" && base !== "jadeo")
            continue;

         const argsOpt = info.arguments();
         if (argsOpt && argsOpt.isPresent()) {
            const args = argsOpt.get();
            for (var i = 0; i < args.length; i++) {
               const arg = String(args[i]);
               let portNum = null;
               if ((arg === "-O" || arg === "--osc") && i + 1 < args.length)
                  portNum = parseInt(String(args[i + 1]), 10);
               else if (arg.indexOf("-O") === 0 && arg.length > 2)
                  portNum = parseInt(arg.substring(2), 10);
               else if (arg.indexOf("--osc=") === 0)
                  portNum = parseInt(arg.substring(6), 10);

               if (portNum !== null && oscPorts.indexOf(portNum) !== -1)
                  return portNum;
            }
         } else {
            sawJadeoWithoutArgs = true;
         }
      }
   } catch (e) {
      // ProcessHandle inspection not permitted; fall back to port checks
   } finally {
      if (stream !== null) {
         try { stream.close(); } catch (e) {}
      }
   }

   if (sawJadeoWithoutArgs) {
      for (var j = 0; j < oscPorts.length; j++) {
         if (!isUdpPortFree(oscPorts[j]))
            return oscPorts[j];
      }
   }
   return null;
}

function resolveXjadeoExecutable() {
   let File = null;
   let System = null;
   try {
      File = Java.type("java.io.File");
      System = Java.type("java.lang.System");
   } catch (e) {}

   if (host.platformIsMac()) {
      const home = System ? String(System.getProperty("user.home")) : "";
      const candidates = [
         "/Applications/Jadeo.app/Contents/MacOS/Jadeo",
         home ? (home + "/Applications/Jadeo.app/Contents/MacOS/Jadeo") : ""
      ];
      if (File) {
         for (var i = 0; i < candidates.length; i++) {
            if (candidates[i] && new File(candidates[i]).canExecute())
               return candidates[i];
         }
      }
      return "xjadeo";
   }
   if (host.platformIsWindows()) {
      const candidates = [
         "C:\\Program Files\\xjadeo\\xjadeo.exe",
         "C:\\Program Files (x86)\\xjadeo\\xjadeo.exe"
      ];
      if (File) {
         for (var j = 0; j < candidates.length; j++) {
            if (new File(candidates[j]).exists())
               return candidates[j];
         }
      }
      return "xjadeo.exe";
   }
   return "xjadeo";
}

function ensureXjadeoRunning(userInitiated) {
   if (xjadeoLaunching)
      return;
   if (!isJavaInteropAvailable()) {
      if (userInitiated) {
         host.errorln("Cannot launch XJadeo: Java.type is not exposed in this Bitwig runtime.");
         host.showPopupNotification("Cannot launch XJadeo (Java.type blocked)");
      }
      return;
   }

   const runningPort = findRunningXjadeoPort();
   if (runningPort !== null) {
      const portChanged = (activeOscPort !== runningPort);
      selectOscPort(runningPort);
      if (portChanged || userInitiated) {
         invalidateAll();
         host.requestFlush();
      }
      if (userInitiated)
         host.println("XJadeo is already running on OSC port " + runningPort);
      return;
   }

   const port = findFreeOscPort();
   if (port === null) {
      const msg = "Cannot launch XJadeo: OSC ports " + oscPorts.join(", ") + " are all in use.";
      host.errorln(msg);
      host.showPopupNotification("XJadeo: ports " + oscPorts.join("/") + " all in use");
      return;
   }

   let ProcessBuilder, ArrayList, Redirect;
   try {
      ProcessBuilder = Java.type("java.lang.ProcessBuilder");
      ArrayList = Java.type("java.util.ArrayList");
      Redirect = Java.type("java.lang.ProcessBuilder$Redirect");
   } catch (e) {
      host.errorln("Cannot launch XJadeo: Java class access blocked (" + e + ")");
      if (userInitiated)
         host.showPopupNotification("Cannot launch XJadeo (Java access blocked)");
      return;
   }

   const executable = resolveXjadeoExecutable();
   let proc;
   try {
      const args = new ArrayList();
      args.add(executable);
      args.add("-O");
      args.add(String(port));
      const pb = new ProcessBuilder(args);
      if (Redirect && Redirect.DISCARD) {
         pb.redirectOutput(Redirect.DISCARD);
         pb.redirectError(Redirect.DISCARD);
      }
      proc = pb.start();
   } catch (e) {
      host.errorln("Failed to launch XJadeo ('" + executable + "'): " + e);
      host.showPopupNotification("Failed to launch XJadeo — is it installed?");
      return;
   }

   xjadeoProcess = proc;
   xjadeoLaunching = true;
   selectOscPort(port);
   host.println("Launched XJadeo on OSC port " + port);

   let attempts = 0;
   const maxAttempts = 25; // up to 2.5s
   function waitUntilReady() {
      if (!xjadeoLaunching)
         return;
      try {
         if (!proc.isAlive()) {
            xjadeoLaunching = false;
            if (xjadeoProcess === proc)
               xjadeoProcess = null;
            host.errorln("XJadeo exited immediately (code " + proc.exitValue() + ").");
            return;
         }
      } catch (e) {
         xjadeoLaunching = false;
         return;
      }

      attempts++;
      if (!isUdpPortFree(port) || attempts >= maxAttempts) {
         xjadeoLaunching = false;
         invalidateAll();
         host.requestFlush();
         return;
      }
      host.scheduleTask(waitUntilReady, 100);
   }
   host.scheduleTask(waitUntilReady, 100);
}

function init() {
   const oscModule = host.getOscModule();
   for (var p = 0; p < oscPorts.length; p++) {
      oscConnectionsByPort[oscPorts[p]] = oscModule.connectToUdpServer("localhost", oscPorts[p], null);
   }
   oscConnection = oscConnectionsByPort[activeOscPort];

   let prefs = host.getPreferences();

   onTopSetting = prefs.getBooleanSetting("Keep on top", "Video window", true);
   onTopSetting.markInterested();
   timeDisplayModeSetting = prefs.getEnumSetting("Time display", "Video window", ["Off", "Timecode", "Frame number"], "Off");
   timeDisplayModeSetting.markInterested();
   autoLaunchSetting = prefs.getBooleanSetting("Auto-launch XJadeo", "Video window", true);
   autoLaunchSetting.markInterested();

   let docState = host.getDocumentState();

   pathSetting = docState.getStringSetting("Path", "File", 256, "");
   pathSetting.markInterested();

   docState.getSignalSetting("Browse", "File", "Select video...").addSignalObserver(function () {
      openVideoFilePicker();
   });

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

   // add launch and flush commands to both the preferences and document state for easy access:
   let settings = [prefs, docState];
   for(var i = 0; i < settings.length; i++) {
      settings[i].getSignalSetting("XJadeo", "Video window", "Launch XJadeo").addSignalObserver(function () {
         ensureXjadeoRunning(true);
      });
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

   const videoPath = pathSetting.get();
   if (updateVideo(videoPath)) {
      invalidateLastFrame();
      invalidateLastFrameOffset();
      invalidateLastFrameRate(); // re-send the frame rate after (re)loading a video
      invalidateLastCustomFrameRateVisibility(); // video change usually means a project switch
      if (videoPath && autoLaunchSetting.get())
         ensureXjadeoRunning(false);
   }
   updateCustomFrameRateVisibility(useCustomFramerate);
   updateFrameRate(frameRate);

   const offsetSeconds = offsetSecondsSetting.getRaw() + 60 * offsetMinutesSetting.getRaw() + 3600 * offsetHoursSetting.getRaw();
   updateFrameOffset(Math.floor(offsetSeconds * frameRate));
   updateFrame(Math.floor(pos.get() * frameRate));
   updateLoop(loopSetting.get() === "On");
}

function exit() {
   xjadeoLaunching = false;
   xjadeoProcess = null;
   closeFilePickerProcess();
   updateVideo("");
   updateTextDisplaySettings("");
}

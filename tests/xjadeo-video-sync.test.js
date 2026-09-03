#!/usr/bin/env node

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class MockSetting {
  constructor(value) {
    this.value = value;
    this.visible = true;
    this.observers = [];
  }

  markInterested() {}
  get() { return this.value; }
  getRaw() { return this.value; }
  set(value) { this.value = value; }
  setRaw(value) { this.value = value; }
  show() { this.visible = true; }
  hide() { this.visible = false; }
  addSignalObserver(observer) { this.observers.push(observer); }
  trigger() { this.observers.forEach((observer) => observer()); }
}

class MockSettingsContainer {
  constructor() {
    this.settings = new Map();
  }

  key(name, category) { return `${category}/${name}`; }

  setting(name, category, defaultValue) {
    const key = this.key(name, category);
    if (!this.settings.has(key)) this.settings.set(key, new MockSetting(defaultValue));
    return this.settings.get(key);
  }

  getBooleanSetting(name, category, defaultValue) { return this.setting(name, category, defaultValue); }
  getEnumSetting(name, category, _options, defaultValue) { return this.setting(name, category, defaultValue); }
  getStringSetting(name, category, _length, defaultValue) { return this.setting(name, category, defaultValue); }
  getNumberSetting(name, category, _min, _max, _step, _unit, defaultValue) {
    return this.setting(name, category, defaultValue);
  }
  getSignalSetting(name, category) { return this.setting(name, category, null); }
}

const messages = [];
const logs = [];
const errors = [];
const preferences = new MockSettingsContainer();
const documentState = new MockSettingsContainer();
const playPosition = new MockSetting(0);
let loadedApi = null;
let controllerDefinition = null;

const host = {
  setShouldFailOnDeprecatedUse() {},
  defineController(...args) { controllerDefinition = args; },
  getOscModule() {
    return {
      connectToUdpServer(hostname, port) {
        assert.equal(hostname, "127.0.0.1");
        assert.equal(port, 12345);
        return { sendMessage(address, value) { messages.push([address, value]); } };
      }
    };
  },
  getPreferences() { return preferences; },
  getDocumentState() { return documentState; },
  createTransport() { return { playPositionInSeconds() { return playPosition; } }; },
  println(message) { logs.push(message); },
  errorln(message) { errors.push(message); }
};

const context = vm.createContext({
  host,
  loadAPI(version) { loadedApi = version; },
  isFinite,
  Math,
  Number,
  String
});

const scriptPath = path.join(__dirname, "..", "src", "XJadeo Video Sync.control.js");
vm.runInContext(fs.readFileSync(scriptPath, "utf8"), context, { filename: scriptPath });

assert.equal(loadedApi, 18);
assert.deepEqual(controllerDefinition.slice(0, 4), [
  "XJadeo",
  "XJadeo Video Sync",
  "0.4.0",
  "295c10cb-b8d6-416b-9be5-dc2375936ac0"
]);

context.init();
context.flush();

assert.deepEqual(messages, [
  ["/jadeo/cmd", "window ontop on"],
  ["/jadeo/cmd", "osd mode 0"],
  ["/jadeo/load", ""],
  ["/jadeo/offset", 0],
  ["/jadeo/seek", 0],
  ["/jadeo/art/loop", 0]
]);

documentState.setting("Path", "File", "").set("D:\\Video\\scene.mp4");
documentState.setting("Frame Rate", "File", "24").set("25");
documentState.setting("Offset (s)", "Time", 0).setRaw(-0.04);
playPosition.set(2.5);
context.flush();

assert.deepEqual(messages.slice(-3), [
  ["/jadeo/load", "D:\\Video\\scene.mp4"],
  ["/jadeo/offset", -1],
  ["/jadeo/seek", 62]
]);
assert.equal(messages.some(([address]) => address === "/jadeo/frame_rate"), false);

documentState.setting("Frame Rate", "File", "24").set("30");
context.flush();
assert.deepEqual(messages.slice(-2), [
  ["/jadeo/offset", -1],
  ["/jadeo/seek", 75]
]);

const messageCountBeforeNoopFlush = messages.length;
context.flush();
assert.equal(messages.length, messageCountBeforeNoopFlush, "unchanged flush must not resend OSC data");

preferences.setting("Time display", "Video window", "Off").set("Timecode");
context.flush();
assert.deepEqual(messages.at(-1), ["/jadeo/cmd", "osd mode 16"]);

preferences.setting("Flush", "Video window", null).trigger();
context.flush();
assert.ok(messages.slice(-6).some(([address, value]) => address === "/jadeo/cmd" && value === "osd mode 16"));

context.exit();
assert.deepEqual(messages.slice(-2), [
  ["/jadeo/load", ""],
  ["/jadeo/cmd", "osd mode 0"]
]);
assert.deepEqual(errors, []);
assert.ok(logs.some((line) => line.includes("Bitwig Studio 6.x")));

console.log("All XJadeo Video Sync tests passed.");

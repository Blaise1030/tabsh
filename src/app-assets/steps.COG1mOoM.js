// src/app/sound/packs.ts
var SOUND_PACKS = {
	"mx-black-pbt": {
		release: null,
		special: [
			"space",
			"enter",
			"back"
		]
	},
	"mx-blue": {
		release: "release",
		special: []
	},
	"holy-panda": {
		release: "release_key",
		special: [
			"space",
			"enter",
			"back"
		]
	},
	"gateron-black-ink": {
		release: "release_key",
		special: [
			"space",
			"enter",
			"back"
		]
	}
};
var SPECIAL_KEYS = {
	" ": "space",
	Enter: "enter",
	Backspace: "back",
	Delete: "back"
};
var audio = null;
var sampleGain = null;
var packLoads = {};
var loadedPacks = {};
function loadPack(id) {
	if (id in packLoads) return packLoads[id];
	audio ??= new AudioContext();
	const ctx = audio;
	const { release, special } = SOUND_PACKS[id];
	const buffer = (name) => fetch(`/sounds/${id}/${name}.mp3`).then((res) => {
		if (!res.ok) throw new Error(res.statusText);
		return res.arrayBuffer();
	}).then((data) => ctx.decodeAudioData(data));
	const keyRelease = release ? buffer(release) : null;
	const sample = async (press, rel) => ({
		press: await buffer(press),
		release: await rel
	});
	packLoads[id] = Promise.all([Promise.all([
		1,
		2,
		3,
		4,
		5
	].map((n) => sample(`press_key${n}`, keyRelease))), ...special.map((s) => sample(`press_${s}`, release ? buffer(`release_${s}`) : null))]).then(([keys, ...rest]) => {
		loadedPacks[id] = {
			keys,
			...Object.fromEntries(special.map((s, i) => [s, rest[i]]))
		};
		return loadedPacks[id];
	}).catch((err) => {
		delete packLoads[id];
		throw err;
	});
	return packLoads[id];
}
var SLEEP_GAP_MS = 3e4;
var lastTick = Date.now();
var slept = false;
var watching = false;
function watchForSleep() {
	if (watching) return;
	watching = true;
	setInterval(() => {
		const now = Date.now();
		if (now - lastTick > SLEEP_GAP_MS) slept = true;
		lastTick = now;
	}, 5e3);
}
function playSample(buf) {
	if (!audio) return;
	watchForSleep();
	if (slept) {
		slept = false;
		audio.close().catch(() => {});
		audio = new AudioContext();
		sampleGain = null;
	}
	if (audio.state !== "running") audio.resume().catch(() => {});
	if (!sampleGain) {
		sampleGain = audio.createGain();
		sampleGain.gain.value = .6;
		sampleGain.connect(audio.destination);
	}
	const src = audio.createBufferSource();
	src.buffer = buf;
	src.playbackRate.value = .95 + Math.random() * .1;
	src.connect(sampleGain);
	src.start();
}
function sampleFor(id, key) {
	const pack = loadedPacks[id];
	if (!pack) {
		loadPack(id).catch(() => {});
		return null;
	}
	return pack[SPECIAL_KEYS[key]] ?? pack.keys[Math.floor(Math.random() * pack.keys.length)];
}
function previewSound(setting) {
	if (SOUND_PACKS[setting] && !loadedPacks[setting]) {
		loadPack(setting).then(() => previewSound(setting), () => {});
		return;
	}
	const release = keySound(setting, "a");
	if (release) setTimeout(() => playSample(release), 90);
}
function keySound(setting, key) {
	const sample = SOUND_PACKS[setting] ? sampleFor(setting, key) : null;
	if (!sample) return null;
	playSample(sample.press);
	return sample.release;
}
// src/app/welcome/steps.ts
var WELCOME_SCREENS = [
	{
		id: "intro",
		title: "Welcome to Tabsh.",
		body: "Close the tab, reload, or shut the laptop. Your shells keep running, and tabsh reattaches when you come back.",
		skip: true,
		setup: false
	},
	{
		id: "view",
		title: "Choose your workspace.",
		body: "A kanban for the cards, or the same cards as a list.",
		skip: true,
		setup: false
	},
	{
		id: "theme",
		title: "Theme.",
		body: "The colours of the terminal and the page.",
		skip: true,
		setup: false
	},
	{
		id: "font",
		title: "Font.",
		body: "The face the terminal draws in.",
		skip: true,
		setup: false
	},
	{
		id: "sound",
		title: "Typing sound.",
		body: "Put on your headphone and never bother your girlfriend/boyfriend again.",
		skip: true,
		setup: false
	},
	{
		id: "agents",
		title: "Connect your agents.",
		body: "Cards move on their own when your coding agent reports what it is doing. Pick one and let it wire up its own hooks.",
		skip: false,
		setup: true
	}
];
function clampStep(index) {
	return Math.min(Math.max(index, 0), WELCOME_SCREENS.length - 1);
}
function viewSettings(choice) {
	return { boardLayout: choice === "kanban" ? "columns" : "list" };
}
function viewChoice(boardLayout) {
	return boardLayout === "columns" ? "kanban" : "list";
}
function agentSetupPatch(providerName) {
	return {
		welcomeSeen: true,
		boardOnboarded: true,
		agentProvider: providerName
	};
}
function dismissWelcome() {
	return { welcomeSeen: true };
}
function welcomeFromQuery(q) {
	return q.get("welcome") === "1";
}
function closesAfterSetup(opened) {
	return opened;
}
var PREVIEW_COMMAND = "cargo test";
function typingBeats(command, outputLines) {
	const beats = [];
	for (let i = 1; i <= command.length; i++) beats.push({
		key: command[i - 1],
		chars: i,
		lines: 0
	});
	beats.push({
		key: "Enter",
		chars: command.length,
		lines: 0
	});
	for (let n = 1; n <= outputLines; n++) beats.push({
		key: null,
		chars: command.length,
		lines: n
	});
	return beats;
}
export { closesAfterSetup as a, viewChoice as c, SOUND_PACKS as d, keySound as f, previewSound as h, clampStep as i, viewSettings as l, playSample as m, WELCOME_SCREENS as n, dismissWelcome as o, loadPack as p, agentSetupPatch as r, typingBeats as s, PREVIEW_COMMAND as t, welcomeFromQuery as u };

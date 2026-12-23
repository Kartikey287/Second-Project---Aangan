import {
  HandLandmarker,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18";

// DOM Elements
const video = document.getElementById("webcam");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const liveDot = document.getElementById("liveDot");
const statusText = document.getElementById("statusText");
const noteReadout = document.getElementById("noteReadout");
const stringCountEl = document.getElementById("stringCount");
const handCountEl = document.getElementById("handCount");
const fpsReadout = document.getElementById("fpsReadout");

const startBtn = document.getElementById("startBtn");
const panelToggleBtn = document.getElementById("panelToggleBtn");
const controlPanel = document.getElementById("controlPanel");

const scaleSelect = document.getElementById("scaleSelect");
const timbreSelect = document.getElementById("timbreSelect");
const volumeSlider = document.getElementById("volumeSlider");
const volVal = document.getElementById("volVal");
const decaySlider = document.getElementById("decaySlider");
const decayVal = document.getElementById("decayVal");
const pinchSlider = document.getElementById("pinchSlider");
const pinchVal = document.getElementById("pinchVal");

const skeletonToggle = document.getElementById("skeletonToggle");
const labelsToggle = document.getElementById("labelsToggle");
const octaveColorToggle = document.getElementById("octaveColorToggle");

const undoBtn = document.getElementById("undoBtn");
const clearBtn = document.getElementById("clearBtn");
const muteBtn = document.getElementById("muteBtn");

// --- 1. STATE & SCALES ---
const SCALES = {
  cMajPent: [
    { name: "C3", freq: 130.81, oct: 3 }, { name: "D3", freq: 146.83, oct: 3 },
    { name: "E3", freq: 164.81, oct: 3 }, { name: "G3", freq: 196.00, oct: 3 },
    { name: "A3", freq: 220.00, oct: 3 }, { name: "C4", freq: 261.63, oct: 4 },
    { name: "D4", freq: 293.66, oct: 4 }, { name: "E4", freq: 329.63, oct: 4 },
    { name: "G4", freq: 392.00, oct: 4 }, { name: "A4", freq: 440.00, oct: 4 },
    { name: "C5", freq: 523.25, oct: 5 }, { name: "D5", freq: 587.33, oct: 5 },
    { name: "E5", freq: 659.25, oct: 5 }, { name: "G5", freq: 783.99, oct: 5 },
    { name: "A5", freq: 880.00, oct: 5 }, { name: "C6", freq: 1046.50, oct: 6 }
  ],
  aMinPent: [
    { name: "A2", freq: 110.00, oct: 3 }, { name: "C3", freq: 130.81, oct: 3 },
    { name: "D3", freq: 146.83, oct: 3 }, { name: "E3", freq: 164.81, oct: 3 },
    { name: "G3", freq: 196.00, oct: 3 }, { name: "A3", freq: 220.00, oct: 3 },
    { name: "C4", freq: 261.63, oct: 4 }, { name: "D4", freq: 293.66, oct: 4 },
    { name: "E4", freq: 329.63, oct: 4 }, { name: "G4", freq: 392.00, oct: 4 },
    { name: "A4", freq: 440.00, oct: 4 }, { name: "C5", freq: 523.25, oct: 5 },
    { name: "D5", freq: 587.33, oct: 5 }, { name: "E5", freq: 659.25, oct: 5 },
    { name: "G5", freq: 783.99, oct: 5 }, { name: "A5", freq: 880.00, oct: 5 }
  ],
  cMajor: [
    { name: "C3", freq: 130.81, oct: 3 }, { name: "D3", freq: 146.83, oct: 3 },
    { name: "E3", freq: 164.81, oct: 3 }, { name: "F3", freq: 174.61, oct: 3 },
    { name: "G3", freq: 196.00, oct: 3 }, { name: "A3", freq: 220.00, oct: 3 },
    { name: "B3", freq: 246.94, oct: 3 }, { name: "C4", freq: 261.63, oct: 4 },
    { name: "D4", freq: 293.66, oct: 4 }, { name: "E4", freq: 329.63, oct: 4 },
    { name: "F4", freq: 349.23, oct: 4 }, { name: "G4", freq: 392.00, oct: 4 },
    { name: "A4", freq: 440.00, oct: 4 }, { name: "B4", freq: 493.88, oct: 4 },
    { name: "C5", freq: 523.25, oct: 5 }, { name: "D5", freq: 587.33, oct: 5 }
  ],
  dMinor: [
    { name: "D3", freq: 146.83, oct: 3 }, { name: "E3", freq: 164.81, oct: 3 },
    { name: "F3", freq: 174.61, oct: 3 }, { name: "G3", freq: 196.00, oct: 3 },
    { name: "A3", freq: 220.00, oct: 3 }, { name: "Bb3", freq: 233.08, oct: 3 },
    { name: "C4", freq: 261.63, oct: 4 }, { name: "D4", freq: 293.66, oct: 4 },
    { name: "E4", freq: 329.63, oct: 4 }, { name: "F4", freq: 349.23, oct: 4 },
    { name: "G4", freq: 392.00, oct: 4 }, { name: "A4", freq: 440.00, oct: 4 },
    { name: "Bb4", freq: 466.16, oct: 4 }, { name: "C5", freq: 523.25, oct: 5 },
    { name: "D5", freq: 587.33, oct: 5 }
  ]
};

const OCTAVE_COLORS = {
  3: "168, 130, 255", // Purple
  4: "108, 229, 255", // Cyan
  5: "125, 255, 179", // Mint
  6: "255, 224, 130"  // Soft gold
};

const settings = {
  scale: "cMajPent",
  timbre: "harp",
  volume: 0.75,
  decay: 1.4,
  pinchThreshold: 42,
  showSkeleton: true,
  showLabels: true,
  octaveColors: true,
  muted: false
};

// --- 2. WEB AUDIO SYNTHESIZER ---
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function lengthToNote(lengthPx, minPx = 45, maxPx = 700) {
  const clamped = Math.max(minPx, Math.min(maxPx, lengthPx));

  // Real string physics: frequency is inversely proportional to length (f = k / L)
  const minFreq = 110;  // Long bass string (A2)
  const maxFreq = 880;  // Short treble string (A5)
  const invMin = 1 / maxPx;
  const invMax = 1 / minPx;
  const ratio = ((1 / clamped) - invMin) / (invMax - invMin);
  const continuousFreq = minFreq + ratio * (maxFreq - minFreq);

  const list = SCALES[settings.scale];
  const nearest = list.reduce((best, curr) =>
    Math.abs(curr.freq - continuousFreq) < Math.abs(best.freq - continuousFreq)
      ? curr
      : best
  );

  const lengthNorm = (clamped - minPx) / (maxPx - minPx); // 0 = short, 1 = long
  const sustainMult = 0.45 + lengthNorm * 1.0;

  return {
    name: `${nearest.name} (${Math.round(clamped)}px)`,
    freq: continuousFreq,
    oct: nearest.oct,
    length: clamped,
    lengthNorm,
    sustainMult
  };
}

function playPluck(noteObj, intensity = 1.0) {
  noteReadout.textContent = `${Math.round(noteObj.freq)} Hz`;
  if (!audioCtx || settings.muted || settings.volume <= 0.01) return;

  const now = audioCtx.currentTime;
  const dur = settings.decay * (noteObj.sustainMult || 1);
  const vol = settings.volume * Math.max(0.25, Math.min(1.25, intensity));
  const brightness = 1 - (noteObj.lengthNorm ?? 0.5);

  let partials;
  if (settings.timbre === "warm") {
    partials = [
      { type: "triangle", mult: 1, gain: 0.28 * vol, decay: dur },
      { type: "sine", mult: 0.5, gain: (0.18 - 0.08 * brightness) * vol, decay: dur * 0.9 }
    ];
  } else if (settings.timbre === "bell") {
    partials = [
      { type: "sine", mult: 1, gain: 0.24 * vol, decay: dur },
      { type: "sine", mult: 2.756, gain: (0.06 + 0.09 * brightness) * vol, decay: dur * 0.55 },
      { type: "sine", mult: 4, gain: (0.02 + 0.07 * brightness) * vol, decay: dur * 0.35 }
    ];
  } else if (settings.timbre === "sine") {
    partials = [
      { type: "sine", mult: 1, gain: 0.32 * vol, decay: dur }
    ];
  } else {
    partials = [
      { type: "sine", mult: 1, gain: 0.26 * vol, decay: dur },
      { type: "sine", mult: 2, gain: (0.06 + 0.10 * brightness) * vol, decay: dur * 0.55 },
      { type: "sine", mult: 3, gain: (0.02 + 0.08 * brightness) * vol, decay: dur * 0.35 }
    ];
  }

  for (const p of partials) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(noteObj.freq * p.mult, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(p.gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + p.decay + 0.02);
  }
}

// --- 3. HAND SKELETON & GEOMETRY ---
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

function drawSkeleton(pts) {
  ctx.save();
  ctx.strokeStyle = "rgba(56, 242, 162, 0.72)";
  ctx.lineWidth = 2;
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[b].x, pts[b].y);
    ctx.stroke();
  }
  ctx.fillStyle = "#ff5f6d";
  for (const pt of pts) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getPinch(pts) {
  const t = pts[4];
  const i = pts[8];
  const dist = Math.hypot(t.x - i.x, t.y - i.y);
  return {
    pinching: dist < settings.pinchThreshold,
    mid: { x: (t.x + i.x) / 2, y: (t.y + i.y) / 2 }
  };
}

function getClosestPointInfo(pt, p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { t: 0.5, x: p1.x, y: p1.y, dist: Math.hypot(pt.x - p1.x, pt.y - p1.y) };
  const t = Math.max(0.08, Math.min(0.92, ((pt.x - p1.x) * dx + (pt.y - p1.y) * dy) / lenSq));
  const x = p1.x + t * dx;
  const y = p1.y + t * dy;
  return { t, x, y, dist: Math.hypot(pt.x - x, pt.y - y) };
}

// --- 4. PARTICLES & GLOWING STRINGS ---
const sparks = [];
const placedStrings = [];
let wasCreating = false;
let activePair = null;

function getRgb(oct) {
  return settings.octaveColors ? (OCTAVE_COLORS[oct] || "108, 229, 255") : "150, 230, 255";
}

function spawnSparks(p1, p2, rgb = "200, 240, 255", count = 18) {
  for (let i = 0; i < count; i++) {
    const t = Math.random();
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.8 + Math.random() * 4.0;
    sparks.push({
      x: p1.x + t * (p2.x - p1.x) + (Math.random() - 0.5) * 10,
      y: p1.y + t * (p2.y - p1.y) + (Math.random() - 0.5) * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.0,
      decay: 0.025 + Math.random() * 0.03,
      size: Math.random() < 0.7 ? 1.6 : 2.6,
      rgb
    });
  }
}

function drawString(p1, p2, noteObj, energy = 0, bend = 0, tParam = 0.5) {
  const rgb = getRgb(noteObj?.oct || 4);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;

  const nx = -dy / len;
  const ny = dx / len;

  const cx = p1.x + dx * tParam + nx * bend * 1.8;
  const cy = p1.y + dy * tParam + ny * bend * 1.8;

  ctx.save();

  ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  for (const pt of [p1, p2]) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (energy > 0.02 || Math.abs(bend) > 1.5) {
    const glow = Math.max(energy, Math.min(1, Math.abs(bend) / 45));
    ctx.globalCompositeOperation = "lighter";
    ctx.shadowColor = `rgba(${rgb}, ${glow})`;
    ctx.shadowBlur = 18 + 26 * glow;

    ctx.strokeStyle = `rgba(${rgb}, ${0.85 * glow})`;
    ctx.lineWidth = 3 + 7 * glow;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${glow})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
    ctx.stroke();
  }

  if (settings.showLabels && noteObj) {
    const mx = (p1.x + p2.x) / 2 + nx * bend * 0.6;
    const my = (p1.y + p2.y) / 2 + ny * bend * 0.6 - 14;
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    ctx.font = "600 12px system-ui, sans-serif";
    const text = noteObj.name;
    const padX = 7;
    const w = ctx.measureText(text).width + padX * 2;
    ctx.fillStyle = "rgba(7, 10, 16, 0.78)";
    ctx.strokeStyle = `rgba(${rgb}, 0.65)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx - w / 2, my - 10, w, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#eef6ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, mx, my);
  }

  ctx.restore();
}

function updateAndDrawSparks() {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.vx *= 0.95;
    sp.vy *= 0.95;
    sp.life -= sp.decay;

    if (sp.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }

    ctx.fillStyle = `rgba(${sp.rgb}, ${sp.life})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- 5. MEDIAPIPE & RENDER LOOP ---
let handLandmarker = null;
let lastVideoTime = -1;
let running = false;
let frames = 0;
let fpsLastTime = performance.now();

async function setupHandLandmarker() {
  statusText.textContent = "Loading Model…";
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
  );
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.6
  });
}

function renderLoop() {
  if (!running) return;

  frames++;
  const now = performance.now();
  if (now - fpsLastTime >= 500) {
    fpsReadout.textContent = Math.round((frames * 1000) / (now - fpsLastTime));
    frames = 0;
    fpsLastTime = now;
  }

  if (video.readyState >= 2) {
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const w = canvas.width;
    const h = canvas.height;

    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    let pinchPoints = [];
    let fingertips = [];
    let handsDetected = 0;

    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const results = handLandmarker.detectForVideo(video, performance.now());

      if (results.landmarks) {
        handsDetected = results.landmarks.length;
        for (const handLms of results.landmarks) {
          const pts = handLms.map((lm) => ({
            x: (1 - lm.x) * w,
            y: lm.y * h
          }));
          if (settings.showSkeleton) drawSkeleton(pts);

          const pinch = getPinch(pts);
          if (pinch.pinching) pinchPoints.push(pinch.mid);
          fingertips.push(pts[8]);
        }
      }
      handCountEl.textContent = `${handsDetected}/2`;
    }

    // Pinch both hands to preview & drop a string
    if (pinchPoints.length === 2) {
      activePair = [pinchPoints[0], pinchPoints[1]];
      wasCreating = true;
      const previewLen = Math.hypot(activePair[1].x - activePair[0].x, activePair[1].y - activePair[0].y);
      const previewNote = lengthToNote(previewLen);
      drawString(activePair[0], activePair[1], previewNote, 0.9);
      spawnSparks(activePair[0], activePair[1], getRgb(previewNote.oct), 3);
    } else {
      if (wasCreating && activePair) {
        const [p1, p2] = activePair;
        const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const note = lengthToNote(length);
        playPluck(note);
        placedStrings.push({
          p1,
          p2,
          note,
          energy: 1.0,
          bend: 0,
          bendVel: 0,
          tParam: 0.5,
          grabbed: false,
          grabHand: -1
        });
        stringCountEl.textContent = placedStrings.length;
        spawnSparks(p1, p2, getRgb(note.oct), 24);
      }
      wasCreating = false;
      activePair = null;
    }

    // Draw, pull & pluck placed strings
    const GRAB_RADIUS = 26;
    const MAX_PULL = 95;
    const SPRING_K = 0.28;
    const DAMPING = 0.84;

    for (const s of placedStrings) {
      const dx = s.p2.x - s.p1.x;
      const dy = s.p2.y - s.p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      if (s.grabbed && fingertips[s.grabHand]) {
        const tip = fingertips[s.grabHand];
        const info = getClosestPointInfo(tip, s.p1, s.p2);
        const signedDist = (tip.x - info.x) * nx + (tip.y - info.y) * ny;

        if (Math.abs(signedDist) > MAX_PULL) {
          const strength = Math.min(1.25, Math.abs(signedDist) / 70);
          s.grabbed = false;
          s.grabHand = -1;
          s.bendVel = -Math.sign(signedDist) * 18 * strength;
          s.energy = 1.0;
          playPluck(s.note, strength);
          spawnSparks(s.p1, s.p2, getRgb(s.note.oct), Math.round(16 + 14 * strength));
        } else {
          s.tParam = info.t;
          s.bend = signedDist;
          s.bendVel = 0;
          s.energy = Math.max(s.energy, Math.min(0.85, Math.abs(signedDist) / 60));
        }
      } else {
        if (s.grabbed) {
          const strength = Math.max(0.35, Math.abs(s.bend) / 70);
          s.grabbed = false;
          s.grabHand = -1;
          s.energy = 1.0;
          playPluck(s.note, strength);
          spawnSparks(s.p1, s.p2, getRgb(s.note.oct), 18);
        }

        for (let hIdx = 0; hIdx < fingertips.length; hIdx++) {
          const info = getClosestPointInfo(fingertips[hIdx], s.p1, s.p2);
          if (info.dist < GRAB_RADIUS && Math.abs(s.bend) < 18) {
            s.grabbed = true;
            s.grabHand = hIdx;
            s.tParam = info.t;
            break;
          }
        }

        s.bendVel += -s.bend * SPRING_K;
        s.bendVel *= DAMPING;
        s.bend += s.bendVel;
        if (Math.abs(s.bend) < 0.15 && Math.abs(s.bendVel) < 0.15) {
          s.bend = 0;
          s.bendVel = 0;
        }
      }

      drawString(s.p1, s.p2, s.note, s.energy, s.bend, s.tParam);
      s.energy *= 0.9;
    }

    updateAndDrawSparks();
  }

  requestAnimationFrame(renderLoop);
}

// --- 6. DASHBOARD CONTROLS ---
function undoString() {
  if (placedStrings.length > 0) {
    placedStrings.pop();
    stringCountEl.textContent = placedStrings.length;
  }
}

function clearStrings() {
  placedStrings.length = 0;
  stringCountEl.textContent = "0";
}

function toggleMute() {
  settings.muted = !settings.muted;
  muteBtn.textContent = settings.muted ? "Unmute Audio (M)" : "Mute Audio (M)";
}

startBtn.addEventListener("click", async () => {
  initAudio();
  startBtn.disabled = true;

  try {
    if (!handLandmarker) await setupHandLandmarker();
    statusText.textContent = "Requesting Camera…";

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720, facingMode: "user" },
      audio: false
    });

    video.srcObject = stream;
    await video.play();

    running = true;
    liveDot.classList.add("live");
    statusText.textContent = "Live";
    startBtn.textContent = "Camera On";
    renderLoop();
  } catch (err) {
    statusText.textContent = "Camera Error";
    alert(`Could not start camera: ${err.message}`);
    startBtn.disabled = false;
  }
});

panelToggleBtn.addEventListener("click", () => {
  controlPanel.classList.toggle("hidden");
});

scaleSelect.addEventListener("change", (e) => { settings.scale = e.target.value; });
timbreSelect.addEventListener("change", (e) => { settings.timbre = e.target.value; });

volumeSlider.addEventListener("input", (e) => {
  settings.volume = e.target.value / 100;
  volVal.textContent = `${e.target.value}%`;
});

decaySlider.addEventListener("input", (e) => {
  settings.decay = parseFloat(e.target.value);
  decayVal.textContent = `${settings.decay.toFixed(1)}s`;
});

pinchSlider.addEventListener("input", (e) => {
  settings.pinchThreshold = parseInt(e.target.value, 10);
  pinchVal.textContent = `${settings.pinchThreshold}px`;
});

skeletonToggle.addEventListener("change", (e) => { settings.showSkeleton = e.target.checked; });
labelsToggle.addEventListener("change", (e) => { settings.showLabels = e.target.checked; });
octaveColorToggle.addEventListener("change", (e) => { settings.octaveColors = e.target.checked; });

undoBtn.addEventListener("click", undoString);
clearBtn.addEventListener("click", clearStrings);
muteBtn.addEventListener("click", toggleMute);

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "c") clearStrings();
  if (key === "z") undoString();
  if (key === "m") toggleMute();
});
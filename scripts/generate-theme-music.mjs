import fs from 'fs';
import path from 'path';

// Synthesizes "Amor no Coração (Canção Tema da ONG)"
// 44.1 kHz, 16-bit Stereo PCM WAV, 64 seconds @ 75 BPM (80 beats = 64s)
const SAMPLE_RATE = 44100;
const BPM = 75;
const BEAT_SEC = 60 / BPM; // 0.8s per beat
const TOTAL_BEATS = 80; // 20 bars of 4/4 = 64 seconds
const DURATION = TOTAL_BEATS * BEAT_SEC;
const NUM_SAMPLES = Math.floor(SAMPLE_RATE * DURATION);

const left = new Float64Array(NUM_SAMPLES);
const right = new Float64Array(NUM_SAMPLES);

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Add a warm piano/harp-like tone with gentle harmonics
function addPianoNote(startBeat, durationBeats, midi, velocity = 0.22, pan = 0.5) {
  const startSample = Math.floor(startBeat * BEAT_SEC * SAMPLE_RATE);
  const lenSamples = Math.floor(durationBeats * BEAT_SEC * SAMPLE_RATE);
  const freq = midiToFreq(midi);
  const gainL = Math.cos(pan * Math.PI * 0.5) * velocity;
  const gainR = Math.sin(pan * Math.PI * 0.5) * velocity;

  for (let i = 0; i < lenSamples; i++) {
    const idx = startSample + i;
    if (idx >= NUM_SAMPLES) break;
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.015);
    const decay = Math.exp(-t * 1.45);
    const release = i > lenSamples - 2200 ? (lenSamples - i) / 2200 : 1;
    const env = attack * decay * release;

    // Warm fundamental + 2nd & 3rd soft harmonics
    const wave =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.21 * Math.exp(-t * 2.5) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.07 * Math.exp(-t * 4.0);

    left[idx] += wave * env * gainL;
    right[idx] += wave * env * gainR;
  }
}

// Add warm plucked nylon guitar arpeggio
function addGuitarPluck(startBeat, durationBeats, midi, velocity = 0.14, pan = 0.35) {
  const startSample = Math.floor(startBeat * BEAT_SEC * SAMPLE_RATE);
  const lenSamples = Math.floor(durationBeats * BEAT_SEC * SAMPLE_RATE);
  const freq = midiToFreq(midi);
  const gainL = Math.cos(pan * Math.PI * 0.5) * velocity;
  const gainR = Math.sin(pan * Math.PI * 0.5) * velocity;

  for (let i = 0; i < lenSamples; i++) {
    const idx = startSample + i;
    if (idx >= NUM_SAMPLES) break;
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.008);
    const decay = Math.exp(-t * 2.3);
    const release = i > lenSamples - 1500 ? (lenSamples - i) / 1500 : 1;
    const env = attack * decay * release;

    const wave =
      Math.sin(2 * Math.PI * freq * t) * 0.65 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.25 * Math.exp(-t * 3.5) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.1 * Math.exp(-t * 5.0);

    left[idx] += wave * env * gainL;
    right[idx] += wave * env * gainR;
  }
}

// Add soft lush string pad chord
function addStringPad(startBeat, durationBeats, midis, velocity = 0.06) {
  const startSample = Math.floor(startBeat * BEAT_SEC * SAMPLE_RATE);
  const lenSamples = Math.floor(durationBeats * BEAT_SEC * SAMPLE_RATE);
  const fadeSamples = Math.floor(0.65 * SAMPLE_RATE);

  for (let i = 0; i < lenSamples; i++) {
    const idx = startSample + i;
    if (idx >= NUM_SAMPLES) break;
    const t = i / SAMPLE_RATE;
    let env = 1.0;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > lenSamples - fadeSamples) env = (lenSamples - i) / fadeSamples;

    let sumL = 0;
    let sumR = 0;
    for (let n = 0; n < midis.length; n++) {
      const f = midiToFreq(midis[n]);
      // Subtle chorus detune left/right
      const wL = Math.sin(2 * Math.PI * (f * 0.9985) * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * t);
      const wR = Math.sin(2 * Math.PI * (f * 1.0015) * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * t);
      sumL += wL;
      sumR += wR;
    }

    left[idx] += (sumL / midis.length) * env * velocity;
    right[idx] += (sumR / midis.length) * env * velocity;
  }
}

// Add expressive bell/celesta melody voice
function addMelodyVoice(startBeat, durationBeats, midi, velocity = 0.19) {
  const startSample = Math.floor(startBeat * BEAT_SEC * SAMPLE_RATE);
  const lenSamples = Math.floor(durationBeats * BEAT_SEC * SAMPLE_RATE);
  const freq = midiToFreq(midi);

  for (let i = 0; i < lenSamples; i++) {
    const idx = startSample + i;
    if (idx >= NUM_SAMPLES) break;
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.03);
    const decay = Math.exp(-t * 1.15);
    const release = i > lenSamples - 3000 ? (lenSamples - i) / 3000 : 1;
    const vibrato = 1 + 0.0025 * Math.sin(2 * Math.PI * 5.0 * t) * Math.min(1, t / 0.3);
    const env = attack * decay * release;

    const wave =
      Math.sin(2 * Math.PI * freq * vibrato * t) * 0.78 +
      Math.sin(2 * Math.PI * freq * 2 * vibrato * t) * 0.16 * Math.exp(-t * 2.0) +
      Math.sin(2 * Math.PI * freq * 4 * t) * 0.06 * Math.exp(-t * 8.0);

    left[idx] += wave * env * velocity * 0.74;
    right[idx] += wave * env * velocity * 0.67;
  }
}

// 20-bar progression (4 beats each = 80 beats)
// Warm hopeful progression in C Major:
// Intro (4 bars): Cmaj9 - G/B - Am7 - Fmaj7
// Verse/Theme A (8 bars): C - G/B - Am7 - Em7 - Fmaj7 - C/E - Dm7 - Gsus4/G
// Chorus/Theme B (8 bars): Fmaj7 - G6 - Em7 - Am7 - Dm7 - G7 - Cmaj7 - G/B (loops back to C)
const chords = [
  // Intro (bars 0..3)
  { bass: 48, arp: [60, 64, 67, 74], pad: [60, 64, 67, 71] }, // Cmaj9
  { bass: 47, arp: [59, 62, 67, 71], pad: [59, 62, 67, 71] }, // G/B
  { bass: 45, arp: [57, 60, 64, 67], pad: [57, 60, 64, 67] }, // Am7
  { bass: 41, arp: [53, 57, 60, 64], pad: [53, 57, 60, 64] }, // Fmaj7

  // Theme A (bars 4..11)
  { bass: 48, arp: [60, 64, 67, 72], pad: [60, 64, 67, 72] }, // C
  { bass: 47, arp: [59, 62, 67, 71], pad: [59, 62, 67, 71] }, // G/B
  { bass: 45, arp: [57, 60, 64, 67], pad: [57, 60, 64, 67] }, // Am7
  { bass: 40, arp: [55, 59, 64, 67], pad: [55, 59, 64, 67] }, // Em7
  { bass: 41, arp: [53, 57, 60, 64], pad: [53, 57, 60, 64] }, // Fmaj7
  { bass: 40, arp: [52, 60, 64, 67], pad: [52, 60, 64, 67] }, // C/E
  { bass: 38, arp: [50, 57, 60, 65], pad: [50, 57, 60, 65] }, // Dm7
  { bass: 43, arp: [55, 59, 62, 67], pad: [55, 59, 62, 67] }, // G

  // Theme B - Emotional Chorus (bars 12..19)
  { bass: 41, arp: [53, 57, 60, 64], pad: [53, 57, 60, 64] }, // Fmaj7
  { bass: 43, arp: [55, 59, 62, 64], pad: [55, 59, 62, 64] }, // G6
  { bass: 40, arp: [55, 59, 62, 64], pad: [55, 59, 62, 64] }, // Em7
  { bass: 45, arp: [57, 60, 64, 67], pad: [57, 60, 64, 67] }, // Am7
  { bass: 38, arp: [53, 57, 60, 64], pad: [53, 57, 60, 64] }, // Dm9
  { bass: 43, arp: [55, 59, 62, 65], pad: [55, 59, 62, 65] }, // G7
  { bass: 48, arp: [60, 64, 67, 71], pad: [60, 64, 67, 71] }, // Cmaj7
  { bass: 43, arp: [55, 59, 62, 67], pad: [55, 59, 62, 67] }, // G (resolving back to C)
];

for (let bar = 0; bar < chords.length; bar++) {
  const b = bar * 4;
  const c = chords[bar];
  // Warm piano bass note + gentle octave
  addPianoNote(b, 4.0, c.bass, 0.2, 0.45);
  addPianoNote(b + 2, 2.0, c.bass + 12, 0.11, 0.48);

  // String pad across bar
  addStringPad(b, 4.1, c.pad, bar >= 4 ? 0.085 : 0.055);

  // Fingerpicked acoustic guitar arpeggio (8 eighth notes)
  const pattern = [0, 1, 2, 3, 2, 1, 2, 3];
  for (let step = 0; step < 8; step++) {
    const note = c.arp[pattern[step]];
    addGuitarPluck(b + step * 0.5, 1.4, note, 0.12, step % 2 === 0 ? 0.3 : 0.7);
  }
}

// Uplifting vocal-style melody across Theme A (bars 4..11) and Theme B (bars 12..19)
const melody = [
  // Bar 4-5: "Com amor no coração..."
  [16, 1.0, 72], [17, 0.5, 74], [17.5, 0.5, 76], [18, 1.5, 79], [19.5, 0.5, 76],
  [20, 1.5, 74], [21.5, 0.5, 72], [22, 2.0, 71],
  // Bar 6-7: "...estendemos nossa mão..."
  [24, 1.0, 69], [25, 0.5, 71], [25.5, 0.5, 72], [26, 1.5, 76], [27.5, 0.5, 74],
  [28, 1.5, 72], [29.5, 0.5, 71], [30, 2.0, 71],
  // Bar 8-9: "...cada passo, cada lar..."
  [32, 1.0, 69], [33, 0.5, 72], [33.5, 0.5, 76], [34, 1.5, 77], [35.5, 0.5, 76],
  [36, 1.5, 76], [37.5, 0.5, 74], [38, 2.0, 72],
  // Bar 10-11: "...volta a sorrir e caminhar."
  [40, 1.0, 69], [41, 0.5, 71], [41.5, 0.5, 72], [42, 1.5, 74], [43.5, 0.5, 76],
  [44, 3.5, 74],

  // Bar 12-13 (Chorus): "Amor que acolhe, amor que cura..."
  [48, 1.0, 77], [49, 0.5, 76], [49.5, 0.5, 77], [50, 1.5, 81], [51.5, 0.5, 79],
  [52, 1.5, 79], [53.5, 0.5, 76], [54, 2.0, 74],
  // Bar 14-15: "...força viva, luz mais pura..."
  [56, 1.0, 76], [57, 0.5, 74], [57.5, 0.5, 76], [58, 1.5, 79], [59.5, 0.5, 76],
  [60, 1.5, 74], [61.5, 0.5, 72], [62, 2.0, 72],
  // Bar 16-17: "...juntos somos esperança..."
  [64, 1.0, 69], [65, 0.5, 72], [65.5, 0.5, 74], [66, 1.5, 77], [67.5, 0.5, 76],
  [68, 1.5, 74], [69.5, 0.5, 72], [70, 2.0, 74],
  // Bar 18-19: "...no projeto amor no coração."
  [72, 2.5, 72], [74.5, 0.5, 74], [75, 1.0, 76],
  [76, 3.5, 72],
];

for (const [beat, dur, midi] of melody) {
  addMelodyVoice(beat, dur, midi, 0.21);
}

// Gentle stereo studio reverb (multi-tap delay network)
const taps = [
  { delay: Math.floor(0.037 * SAMPLE_RATE), gain: 0.22 },
  { delay: Math.floor(0.071 * SAMPLE_RATE), gain: 0.16 },
  { delay: Math.floor(0.119 * SAMPLE_RATE), gain: 0.11 },
  { delay: Math.floor(0.183 * SAMPLE_RATE), gain: 0.07 },
];

const wetL = new Float64Array(NUM_SAMPLES);
const wetR = new Float64Array(NUM_SAMPLES);

for (let i = 0; i < NUM_SAMPLES; i++) {
  let l = left[i];
  let r = right[i];
  for (const tap of taps) {
    if (i >= tap.delay) {
      // Cross-feed slightly for warm stereo width
      l += right[i - tap.delay] * tap.gain;
      r += left[i - tap.delay] * tap.gain;
    }
  }
  wetL[i] = l;
  wetR[i] = r;
}

// Soft limiter + smooth loop fade (0.15s at start and end)
const loopFade = Math.floor(0.15 * SAMPLE_RATE);
let peak = 0.001;
for (let i = 0; i < NUM_SAMPLES; i++) {
  if (i < loopFade) {
    const f = i / loopFade;
    wetL[i] *= f;
    wetR[i] *= f;
  } else if (i > NUM_SAMPLES - loopFade) {
    const f = (NUM_SAMPLES - i) / loopFade;
    wetL[i] *= f;
    wetR[i] *= f;
  }
  peak = Math.max(peak, Math.abs(wetL[i]), Math.abs(wetR[i]));
}

const norm = 0.85 / peak;
const dataSize = NUM_SAMPLES * 4; // 2 channels * 2 bytes
const buffer = Buffer.alloc(44 + dataSize);

// WAV Header
buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16); // PCM
buffer.writeUInt16LE(1, 20); // Linear PCM
buffer.writeUInt16LE(2, 22); // Stereo
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 4, 28); // Byte rate
buffer.writeUInt16LE(4, 32); // Block align
buffer.writeUInt16LE(16, 34); // Bits per sample
buffer.write('data', 36);
buffer.writeUInt32LE(dataSize, 40);

for (let i = 0; i < NUM_SAMPLES; i++) {
  const sL = Math.max(-1, Math.min(1, wetL[i] * norm));
  const sR = Math.max(-1, Math.min(1, wetR[i] * norm));
  buffer.writeInt16LE(Math.round(sL * 32767), 44 + i * 4);
  buffer.writeInt16LE(Math.round(sR * 32767), 44 + i * 4 + 2);
}

const outDir = path.resolve(process.cwd(), 'public/audio');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'tema-amor-no-coracao.wav');
fs.writeFileSync(outFile, buffer);
console.log(`Generated ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB, ${DURATION}s)`);

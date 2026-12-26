// Generates the bundled sounds and app icons from code, so their license is simply this project's
// (recorded in docs/CREDITS.md). Run with: npx tsx scripts/generate-assets.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const publicDir = join(import.meta.dirname, '..', 'public');
const sampleRate = 22050;

/** Small deterministic random numbers, so the files are the same on every run. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function wav(samples: Float32Array): Buffer {
  const data = Buffer.alloc(samples.length * 2);
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const scale = peak > 0 ? 0.85 / peak : 1;
  samples.forEach((sample, index) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample * scale)) * 32767), index * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

/** Soft filtered noise, like wind or a quiet room. */
function addNoise(samples: Float32Array, level: number, smoothing: number, seed: number): void {
  const next = random(seed);
  let low = 0;
  for (let index = 0; index < samples.length; index += 1) {
    low += ((next() * 2 - 1) - low) * smoothing;
    samples[index] = (samples[index] ?? 0) + low * level;
  }
}

function night(): Float32Array {
  const seconds = 12;
  const samples = new Float32Array(seconds * sampleRate);
  addNoise(samples, 0.5, 0.02, 7);
  const next = random(11);
  // Crickets: short bursts of a high tone, in groups of three, at random times.
  for (let group = 0; group < 26; group += 1) {
    const start = next() * (seconds - 1);
    const pitch = 4200 + next() * 600;
    const level = 0.08 + next() * 0.08;
    for (let pulse = 0; pulse < 3; pulse += 1) {
      const pulseStart = Math.floor((start + pulse * 0.06) * sampleRate);
      const length = Math.floor(0.035 * sampleRate);
      for (let offset = 0; offset < length; offset += 1) {
        const envelope = Math.sin((Math.PI * offset) / length);
        const index = pulseStart + offset;
        if (index < samples.length) samples[index] = (samples[index] ?? 0) + Math.sin((2 * Math.PI * pitch * offset) / sampleRate) * envelope * level;
      }
    }
  }
  return samples;
}

function day(): Float32Array {
  const seconds = 12;
  const samples = new Float32Array(seconds * sampleRate);
  addNoise(samples, 0.25, 0.05, 3);
  const next = random(5);
  // Birds: quick rising and falling whistles.
  for (let call = 0; call < 34; call += 1) {
    const start = next() * (seconds - 0.6);
    const notes = 1 + Math.floor(next() * 4);
    const base = 2200 + next() * 1600;
    const level = 0.12 + next() * 0.12;
    for (let note = 0; note < notes; note += 1) {
      const noteStart = Math.floor((start + note * 0.13) * sampleRate);
      const length = Math.floor((0.08 + next() * 0.06) * sampleRate);
      const sweep = (next() - 0.4) * 1400;
      let phase = 0;
      for (let offset = 0; offset < length; offset += 1) {
        const progress = offset / length;
        const frequency = base + sweep * Math.sin(Math.PI * progress);
        phase += (2 * Math.PI * frequency) / sampleRate;
        const envelope = Math.sin(Math.PI * progress) ** 2;
        const index = noteStart + offset;
        if (index < samples.length) samples[index] = (samples[index] ?? 0) + Math.sin(phase) * envelope * level;
      }
    }
  }
  return samples;
}

function bell(): Float32Array {
  const seconds = 4;
  const samples = new Float32Array(seconds * sampleRate);
  const partials = [
    { ratio: 0.5, level: 0.5, decay: 1.2 },
    { ratio: 1, level: 1, decay: 1.6 },
    { ratio: 1.19, level: 0.5, decay: 2.2 },
    { ratio: 1.5, level: 0.35, decay: 2.6 },
    { ratio: 2, level: 0.3, decay: 3.2 },
    { ratio: 2.74, level: 0.2, decay: 4 },
    { ratio: 3.76, level: 0.12, decay: 5 },
  ];
  const fundamental = 523.25;
  for (let index = 0; index < samples.length; index += 1) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.004);
    let value = 0;
    for (const partial of partials) value += Math.sin(2 * Math.PI * fundamental * partial.ratio * time) * partial.level * Math.exp(-time * partial.decay);
    samples[index] = value * attack;
  }
  return samples;
}

// ---- Icons -----------------------------------------------------------------------------------------------

type Rgb = [number, number, number];
const desk: Rgb = [0x2c, 0x1f, 0x1a];
const parchment: Rgb = [0xef, 0xe2, 0xc4];
const red: Rgb = [0x7b, 0x1d, 0x23];
const ink: Rgb = [0x2b, 0x1d, 0x14];

/** The icon as shapes in a 0..1 square: an open book on the desk with a red ribbon. */
function iconColor(x: number, y: number): Rgb {
  const corner = 0.18;
  const dx = Math.max(corner - x, 0, x - (1 - corner));
  const dy = Math.max(corner - y, 0, y - (1 - corner));
  if (dx * dx + dy * dy > corner * corner) return [0, 0, 0];
  const pageTop = 0.27 + Math.abs(x - 0.5) * -0.12;
  const pageBottom = 0.76 + Math.abs(x - 0.5) * -0.08;
  const inBook = x > 0.14 && x < 0.86 && y > pageTop && y < pageBottom;
  if (Math.abs(x - 0.5) < 0.012 && inBook) return ink;
  const ribbon = x > 0.56 && x < 0.66 && y > 0.2 && y < 0.86 - Math.abs(x - 0.61) * 1.4;
  if (ribbon) return red;
  if (inBook) {
    const line = (y - pageTop) % 0.07 < 0.012 && y > pageTop + 0.08 && y < pageBottom - 0.06 && Math.abs(x - 0.5) > 0.06 && Math.abs(x - 0.5) < 0.3;
    return line ? [0xc4, 0xad, 0x7f] : parchment;
  }
  return desk;
}

function png(size: number): Buffer {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const samplesPerAxis = 3;
  for (let row = 0; row < size; row += 1) {
    raw[row * (size * 4 + 1)] = 0;
    for (let column = 0; column < size; column += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let alpha = 0;
      for (let sy = 0; sy < samplesPerAxis; sy += 1) {
        for (let sx = 0; sx < samplesPerAxis; sx += 1) {
          const x = (column + (sx + 0.5) / samplesPerAxis) / size;
          const y = (row + (sy + 0.5) / samplesPerAxis) / size;
          const corner = 0.18;
          const ddx = Math.max(corner - x, 0, x - (1 - corner));
          const ddy = Math.max(corner - y, 0, y - (1 - corner));
          if (ddx * ddx + ddy * ddy > corner * corner) continue;
          const color = iconColor(x, y);
          r += color[0];
          g += color[1];
          b += color[2];
          alpha += 1;
        }
      }
      const offset = row * (size * 4 + 1) + 1 + column * 4;
      raw[offset] = alpha ? Math.round(r / alpha) : 0;
      raw[offset + 1] = alpha ? Math.round(g / alpha) : 0;
      raw[offset + 2] = alpha ? Math.round(b / alpha) : 0;
      raw[offset + 3] = Math.round((alpha / (samplesPerAxis * samplesPerAxis)) * 255);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const typed = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(typed));
    return Buffer.concat([length, typed, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="18" fill="#2C1F1A"/>
  <path d="M14 21 L50 27 L86 21 L86 72 L50 76 L14 72 Z" fill="#EFE2C4"/>
  <g stroke="#C4AD7F" stroke-width="1.2">
    <path d="M22 36 H44 M22 43 H44 M22 50 H44 M22 57 H44 M56 36 H78 M56 43 H78 M56 50 H78 M56 57 H78"/>
  </g>
  <path d="M49 27 H51 V76 H49 Z" fill="#2B1D14"/>
  <path d="M56 20 H66 V86 L61 80 L56 86 Z" fill="#7B1D23"/>
</svg>
`;

mkdirSync(join(publicDir, 'sounds'), { recursive: true });
writeFileSync(join(publicDir, 'sounds', 'night.wav'), wav(night()));
writeFileSync(join(publicDir, 'sounds', 'day.wav'), wav(day()));
writeFileSync(join(publicDir, 'sounds', 'bell.wav'), wav(bell()));
writeFileSync(join(publicDir, 'app-icon.svg'), svg);
writeFileSync(join(publicDir, 'app-icon-192.png'), png(192));
writeFileSync(join(publicDir, 'app-icon-512.png'), png(512));
console.log('Wrote public/sounds/{day,night,bell}.wav and public/app-icon{.svg,-192.png,-512.png}');

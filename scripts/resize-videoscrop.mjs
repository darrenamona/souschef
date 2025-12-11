#!/usr/bin/env node
// Resize + crop + pad videos to a square 390x390 (default) using local FFmpeg binary.
// Crops 100px from the TOP and 100px from the BOTTOM before resizing.
// Pads with WHITE when aspect ratios don't match.
// Usage examples:
//   node scripts/resize-videos2.mjs apps/app/assets/EggsCup.mp4
//   node scripts/resize-videos2.mjs --size 390 --suffix _390 apps/app/assets/WhiskEggs.mp4

import { spawnSync } from 'node:child_process';
import { basename, dirname, join, extname } from 'node:path';
import { existsSync } from 'node:fs';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

function parseArgs(argv) {
  const args = { size: 390, suffix: '_390', overwrite: false, inputs: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--size' || a === '-s') args.size = parseInt(argv[++i], 10) || 390;
    else if (a === '--suffix') args.suffix = String(argv[++i] ?? '_390');
    else if (a === '--overwrite' || a === '-y') args.overwrite = true;
    else if (!a.startsWith('-')) args.inputs.push(a);
  }
  return args;
}

function getFfmpegPath() {
  return ffmpegInstaller.path;
}

function outPathFor(input, suffix) {
  const dir = dirname(input);
  const ext = extname(input) || '.mp4';
  const base = basename(input, ext);
  return join(dir, `${base}${suffix}${ext}`);
}

function resize(input, { size, suffix, overwrite }) {
  if (!existsSync(input)) {
    console.error(`❌ Input not found: ${input}`);
    return 1;
  }

  const out = outPathFor(input, suffix);
  const ffmpegPath = getFfmpegPath();

  // ✅ Crop 100px from top & bottom → scale → pad with white → square 800, 400 for pan, 200, 100 for eggs cup
  const vf = `
    crop=in_w:in_h-0:0:0,
    scale=${size}:${size}:force_original_aspect_ratio=decrease,
    pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=white,
    setsar=1
  `.replace(/\s+/g, '');

  const args = [
    overwrite ? '-y' : '-n',
    '-i', input,
    '-vf', vf,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '23',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-movflags', '+faststart',
    out,
  ];

  console.log(`🎬 Running ffmpeg ${args.join(' ')}`);
  const r = spawnSync(ffmpegPath, args, { stdio: 'inherit' });

  if (r.status !== 0) {
    console.error(`❌ ffmpeg failed for ${input}`);
    return r.status || 1;
  }

  console.log(`✅ Wrote ${out}`);
  return 0;
}

function main() {
  const opts = parseArgs(process.argv);

  if (!opts.inputs.length) {
    console.log('No inputs provided. Pass one or more video file paths.');
    console.log('Example: node scripts/resize-videos2.mjs -s 390 apps/app/assets/EggsCup.mp4');
    process.exit(1);
  }

  let code = 0;
  for (const input of opts.inputs) {
    code |= resize(input, opts);
  }

  process.exit(code);
}

main();
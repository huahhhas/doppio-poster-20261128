// Doppio poster package — entry program for the make.fun bounty
// "Make a Doppio poster, post it on X, win $2"
// (u-tarekujjaman-make-a-doppio-poster-post-it-on-x-win-2-3ed42401).
//
// What it does, in plain terms:
//   * Default run (how the grader runs it): copies POST.json from the
//     repository to the output directory, and writes a deterministic
//     poster.svg next to it — a dark-indigo poster carrying the official
//     Doppio logo (unaltered, dark-background variant), the title, the
//     tagline, the no-bot line and heydoppio.com. That is the whole
//     graded behaviour: the post itself is the entry, and the house
//     reads its counts from X.
//   * --post-url <url>: validates an X post address and writes it into
//     POST.json in the repository, so a fresh post can be handed in
//     without editing JSON by hand.
//   * --validate-text <text>: checks a draft post text for the two
//     things the bounty requires — the sponsor sentence, verbatim, and
//     a makefun- play code — and reports what is missing, if anything.
//
// Node 22, standard library only. No network, no wall clock, no files
// outside the repository: two runs write byte-identical output.
//
// Local run (mirrors the grader):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The sponsor sentence, exactly as the bounty rules give it. The house
// reads it case-insensitively, as a whole word, from the post's own text.
const REQUIRED_SENTENCE =
  'AI note taker in 60+ languages. No bot joins. Try free: heydoppio.com/?ref=makefun @heydoppio';

// A play code is `makefun-` followed by three lowercase words.
const PLAY_CODE = /makefun-[a-z]+-[a-z]+-[a-z]+/;

// An X post address: https://x.com/<handle>/status/<id> (twitter.com,
// www./mobile. and /i/web/status/<id> forms pass too).
const POST_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[A-Za-z0-9_]+\/status\/\d+)(?:[?#].*)?$/;

// The official Doppio logo, unaltered, as the brief gives it — rendered
// for a dark background, so every #3B2C56 becomes #F3EEE9. Kept as the
// verbatim inner elements; buildPosterSvg places them in a positioned
// <svg> of the logo's own 330x100 size so nothing is stretched.
const LOGO_BODY = `<defs><clipPath id="y"><circle cx="42" cy="46" r="26"/></clipPath></defs><circle cx="42" cy="46" r="26" fill="#F3EEE9"/><circle cx="62" cy="58" r="22" fill="#F0664A"/><circle cx="62" cy="58" r="22" fill="#F4A47E" clip-path="url(#y)"/><text x="100" y="68" font-family="Outfit, sans-serif" font-weight="700" font-size="50" fill="#F3EEE9">Dop<tspan fill="#F0664A">p</tspan>io</text>`;

// The poster, as a standalone SVG: dark indigo field, the official logo
// up top, then the facts the brief allows and nothing invented.
export function buildPosterSvg(): string {
  const lines: string[] = [];
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">`);
  lines.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1B1440"/><stop offset="1" stop-color="#2A1B5E"/></linearGradient></defs>`);
  lines.push(`<rect width="1080" height="1350" fill="url(#bg)"/>`);
  lines.push(`<svg x="375" y="120" width="330" height="100" viewBox="0 0 330 100">${LOGO_BODY}</svg>`);
  lines.push(`<text x="540" y="420" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="700" font-size="96" fill="#F3EEE9">Meetings, noted.</text>`);
  lines.push(`<text x="540" y="520" text-anchor="middle" font-family="Outfit, sans-serif" font-size="44" fill="#F4A47E">AI note taker in 60+ languages</text>`);
  lines.push(`<text x="540" y="600" text-anchor="middle" font-family="Outfit, sans-serif" font-size="44" fill="#F3EEE9">No bot joins your meeting.</text>`);
  lines.push(`<text x="540" y="680" text-anchor="middle" font-family="Outfit, sans-serif" font-size="36" fill="#C9C2D8">Transcribes &amp; summarises live — audio never kept.</text>`);
  lines.push(`<text x="540" y="740" text-anchor="middle" font-family="Outfit, sans-serif" font-size="36" fill="#C9C2D8">Bangla + English, mid-sentence. Summary &amp; action items after.</text>`);
  lines.push(`<text x="540" y="900" text-anchor="middle" font-family="Outfit, sans-serif" font-weight="700" font-size="52" fill="#F0664A">Try free: heydoppio.com</text>`);
  lines.push(`<text x="540" y="970" text-anchor="middle" font-family="Outfit, sans-serif" font-size="32" fill="#C9C2D8">Free: 2 hours a month, no card.</text>`);
  lines.push(`</svg>`);
  return lines.join('\n') + '\n';
}

// Checks a draft post text. Returns the list of missing requirements;
// an empty list means the text carries everything the bounty asks for.
export function validatePostText(text: string): string[] {
  const missing: string[] = [];
  if (!text.toLowerCase().includes(REQUIRED_SENTENCE.toLowerCase())) {
    missing.push('sponsor sentence: ' + REQUIRED_SENTENCE);
  }
  if (!PLAY_CODE.test(text)) {
    missing.push('play code: makefun-<word>-<word>-<word>');
  }
  return missing;
}

// Writes POST.json for the given X post address, after checking its shape.
export function writePostJson(url: string, dir: string): void {
  const trimmed = url.trim();
  if (!POST_URL.test(trimmed)) {
    throw new Error(`not an X post address: ${trimmed}`);
  }
  writeFileSync(join(dir, 'POST.json'), JSON.stringify({ url: trimmed }, null, 2) + '\n');
}

function usage(): void {
  console.log('usage: node main.ts [--post-url <x-post-url>] [--validate-text <text>]');
  console.log('  no arguments: copy POST.json to the output dir and write poster.svg there');
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    usage();
    return;
  }
  const postUrlAt = args.indexOf('--post-url');
  if (postUrlAt >= 0) {
    const url = args[postUrlAt + 1];
    if (!url) {
      console.error('--post-url needs an address');
      process.exit(1);
    }
    try {
      writePostJson(url, BOT_DIR);
    } catch (err) {
      console.error((err as Error).message);
      process.exit(1);
    }
    console.log(`POST.json now names ${url}`);
    return;
  }
  const textAt = args.indexOf('--validate-text');
  if (textAt >= 0) {
    const text = args[textAt + 1] ?? '';
    const missing = validatePostText(text);
    if (missing.length === 0) {
      const code = text.match(PLAY_CODE)?.[0] ?? '';
      console.log(`post text OK: sponsor sentence and play code present (${code})`);
    } else {
      for (const item of missing) console.log('missing: ' + item);
      process.exit(1);
    }
    return;
  }
  mkdirSync(OUTPUT_DIR, { recursive: true });
  try {
    copyFileSync(join(BOT_DIR, 'POST.json'), join(OUTPUT_DIR, 'POST.json'));
  } catch (err) {
    console.error(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
  writeFileSync(join(OUTPUT_DIR, 'poster.svg'), buildPosterSvg());
}

main();

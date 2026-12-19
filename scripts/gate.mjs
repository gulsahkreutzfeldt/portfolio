#!/usr/bin/env node
/*
 * Password gate build step for case studies.
 *
 * Reads a plaintext source page (NAME.src.html, never committed), encrypts the part between
 * <!-- GATE:START --> and <!-- GATE:END --> and writes NAME.html with only the ciphertext in it.
 *
 *   AES-256-GCM, key from PBKDF2-SHA256 with a random 16-byte salt and a fresh 12-byte IV per build.
 *   The browser side is js/gate.js. The gate's markup and copy are in scripts/gate-template.html.
 *
 * Usage (from the repository root):
 *
 *   node scripts/gate.mjs                     builds every *.src.html in the root
 *   node scripts/gate.mjs aviv-case-study     builds one page
 *   node scripts/gate.mjs --new-password      sets a new password (old shared passwords and
 *                                             remembered devices stop working)
 *
 * The password is asked for, hidden. For scripts, set GATE_PASSWORD instead.
 *
 * Images: any src, srcset, href, poster or url() in the gated part that points into private/
 * is inlined into the encrypted payload, so confidential images never exist as public files.
 */

import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ITERATIONS = 600_000; // OWASP's 2023 recommendation for PBKDF2-HMAC-SHA256
const MIN_PASSWORD_LENGTH = 16;
const START = '<!-- GATE:START -->';
const END = '<!-- GATE:END -->';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(join(root, 'scripts', 'gate-template.html'), 'utf8');

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/* ---------- Arguments ---------- */

const args = process.argv.slice(2);
const newPassword = args.includes('--new-password');
const names = args.filter((arg) => !arg.startsWith('--')).map((arg) => arg.replace(/(\.src)?\.html$/, ''));
const pages = names.length
  ? names
  : readdirSync(root)
      .filter((file) => file.endsWith('.src.html'))
      .map((file) => file.replace(/\.src\.html$/, ''));

if (!pages.length) fail('No *.src.html found in the repository root.');

/* ---------- Helpers ---------- */

function fail(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

const b64 = (buffer) => Buffer.from(buffer).toString('base64');

function deriveKey(password, salt, iterations) {
  return pbkdf2Sync(password.normalize('NFC'), salt, iterations, 32, 'sha256');
}

/** Ciphertext with the 16-byte tag at the end, the layout WebCrypto expects. */
function encrypt(key, plaintext) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return { iv, ct };
}

function canDecrypt(key, payload) {
  try {
    const data = Buffer.from(payload.ct, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(payload.iv, 'base64'));
    decipher.setAuthTag(data.subarray(data.length - 16));
    decipher.update(data.subarray(0, data.length - 16));
    decipher.final();
    return true;
  } catch {
    return false;
  }
}

function readPayload(html) {
  const match = html.match(/<script type="application\/json" id="gate-payload">([^<]*)<\/script>/);
  return match ? JSON.parse(match[1]) : null;
}

/** Refuses to run when a plaintext source is tracked by git. */
function assertNotTracked(file) {
  let tracked = '';
  try {
    tracked = execFileSync('git', ['ls-files', '--', file], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return; // no git here, nothing to check
  }
  if (tracked) {
    fail(
      `${file} is tracked by git, so its plaintext is public. Run "git rm --cached ${file}", ` +
        'commit, and treat everything in it as already published.',
    );
  }
}

/** Inlines every reference into private/ as a data URI. */
function inlinePrivateAssets(html) {
  return html.replace(/(["'(\s,])(\.?\/?private\/[^"')\s,]+)/g, (whole, lead, ref) => {
    const path = normalize(join(root, ref));
    if (relative(join(root, 'private'), path).startsWith('..')) fail(`Refusing to inline ${ref}`);
    if (!existsSync(path)) fail(`Missing file referenced in the gated part: ${ref}`);
    const type = MIME[extname(path).toLowerCase()];
    if (!type) fail(`Unknown file type for ${ref}. Add it to MIME in scripts/gate.mjs.`);
    return `${lead}data:${type};base64,${b64(readFileSync(path))}`;
  });
}

/** Sentences from the gated part, used to prove none of them reached the public file. */
function sampleSentences(html) {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  return text.split(/(?<=[.?:])\s/).filter((sentence) => sentence.length > 40);
}

function askHidden(question) {
  if (process.env.GATE_PASSWORD) return Promise.resolve(process.env.GATE_PASSWORD);
  if (!process.stdin.isTTY) fail('No terminal to ask in. Set GATE_PASSWORD instead.');
  return new Promise((done) => {
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off('data', onData);
          process.stdout.write('\n');
          return done(value);
        }
        if (char === '\u0003') process.exit(130); // Ctrl+C
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else value += char;
      }
    };
    process.stdin.on('data', onData);
  });
}

/* ---------- Build ---------- */

const password = await askHidden('Case study password: ');
if (password !== password.trim()) fail('The password starts or ends with a space. Remove it.');
if (password.length < MIN_PASSWORD_LENGTH) {
  fail(
    `Use at least ${MIN_PASSWORD_LENGTH} characters, ideally 4 or more random words from a ` +
      'password manager. Anyone can copy the page and guess offline, so length is the only defence.',
  );
}
if (newPassword && !process.env.GATE_PASSWORD) {
  if ((await askHidden('Type it again: ')) !== password) fail('The two passwords differ.');
}

for (const page of pages) {
  const sourceFile = `${page}.src.html`;
  const outputFile = `${page}.html`;
  const sourcePath = join(root, sourceFile);
  const outputPath = join(root, outputFile);

  if (!existsSync(sourcePath)) fail(`Missing ${sourceFile}`);
  assertNotTracked(sourceFile);

  const source = readFileSync(sourcePath, 'utf8');
  const start = source.indexOf(START);
  const end = source.indexOf(END);
  if (start < 0 || end < start) fail(`${sourceFile} needs ${START} before ${END}.`);
  if (!source.includes('js/gate.js')) fail(`${sourceFile} does not load js/gate.js.`);

  const gated = source.slice(start + START.length, end);

  // Keep the salt while the password stays the same, so remembered devices keep working.
  const previous = existsSync(outputPath) ? readPayload(readFileSync(outputPath, 'utf8')) : null;
  let salt = randomBytes(16);
  if (previous && !newPassword) {
    const previousSalt = Buffer.from(previous.salt, 'base64');
    if (!canDecrypt(deriveKey(password, previousSalt, previous.iter), previous)) {
      fail(
        `That is not the current password of ${outputFile}. To change it on purpose, run again ` +
          'with --new-password. Everyone you sent the old one to will need the new one.',
      );
    }
    salt = previousSalt;
  }

  const key = deriveKey(password, salt, ITERATIONS);
  const { iv, ct } = encrypt(key, inlinePrivateAssets(gated));
  const payload = JSON.stringify({ v: 1, iter: ITERATIONS, salt: b64(salt), iv: b64(iv), ct: b64(ct) });

  const gate = template.replace('{{PAYLOAD}}', () => payload);
  const note = `<!-- Built by scripts/gate.mjs from ${sourceFile}. Edit that file, not this one. -->`;
  const before = source.slice(0, start).replace(/^(<!doctype html>\s*)?/i, (doctype) => `${doctype}${note}\n`);
  const after = source.slice(end + END.length);
  const output = `${before}${START}\n${gate}\n${END}${after}`;

  // Last line of defence: no gated sentence and no private path may reach the public file.
  const leaked = sampleSentences(gated).find((sentence) => output.includes(sentence));
  if (leaked) fail(`Plaintext found outside the gate, nothing written: "${leaked.slice(0, 60)}..."`);
  if (/["'(\s,]\.?\/?private\//.test(before + after)) {
    fail(`${sourceFile} points into private/ outside the gated part, nothing written.`);
  }

  writeFileSync(outputPath, output);
  const size = (Buffer.byteLength(output) / 1024).toFixed(0);
  console.log(`  ${outputFile}: encrypted ${sampleSentences(gated).length} sentences, ${size} KB`);
}

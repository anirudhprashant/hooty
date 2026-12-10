#!/usr/bin/env node
// Minify what a child's phone actually downloads, at publish time, without touching the repository.
//
// The deployed copy of the app is what this works on (default ~/agent-workspace/learning-game/public, or the first
// argument). publish.py rsyncs the repo over it and then runs this, so the repo keeps readable sources and the phone
// gets one bundled engine file instead of 41 module requests:
//
//   engine/app.js   162 KB of source + 40 modules   ->  ~170 KB minified, imports inlined
//   engine/chunks/  the two genuinely lazy modules (explorables, pdf) stay separate, as esbuild splits them
//   css/ui.css      135 KB                          ->  ~100 KB minified
//
// Measured on this box: 43 engine requests / 465 KB became 4 requests / 278 KB (76 KB gzipped). If esbuild is
// missing or fails, the originals are restored untouched and the publish goes on: a slow site beats a broken one.
import { existsSync, mkdirSync, copyFileSync, renameSync, rmSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.argv[2] || '/home/ubuntu/agent-workspace/learning-game/public';
const ENGINE = join(ROOT, 'engine');
const CSS = join(ROOT, 'css');
const BACKUP = join(ROOT, '.asset-backup');

// The deployed tree and the repository can share inodes (some publishes leave hard links), and writing in place
// would edit the repository's own file through the link. Every write here lands in a temp file and is renamed over
// the target, which always breaks the link first.
const writeAtomic = (from, to) => { copyFileSync(from, `${to}.asset-tmp`); renameSync(`${to}.asset-tmp`, to); };
const writeText = (text, to) => { writeFileSync(`${to}.asset-tmp`, text); renameSync(`${to}.asset-tmp`, to); };

function fail(message) {
  console.error(`build-assets: ${message}`);
  process.exit(1);
}

if (!existsSync(join(ENGINE, 'app.js'))) fail(`no ${join(ENGINE, 'app.js')}`);

// A publish that changed no engine file still runs this after rsync, and rsync leaves the already-bundled app.js in
// place, so a second build would bundle the bundle. The marker records the hash of what was written: if the file on
// disk is exactly that, the work is already done.
// Outside the served directory: everything under ROOT is a file a browser can ask for.
const MARKER = join(homedir(), '.hermes', 'state', 'hooty-asset-build.json');
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
mkdirSync(join(homedir(), '.hermes', 'state'), { recursive: true });
let needsBundle = true;
if (existsSync(MARKER)) {
  try {
    const done = JSON.parse(readFileSync(MARKER, 'utf8'));
    if (done.bundleHash && done.bundleHash === sha(join(ENGINE, 'app.js'))) needsBundle = false;
  } catch { /* a bad marker just means build again */ }
}
// Belt and braces: a lost marker must not turn today's bundle into tomorrow's bundle of a bundle. Only the bundling
// is skipped: index.html, css and the service worker are still brought up to date on every run.
if (needsBundle) {
  const head = readFileSync(join(ENGINE, 'app.js'), 'utf8').slice(0, 400);
  if (head.startsWith('import{') && head.includes('./chunks/')) needsBundle = false;
}
if (!needsBundle) console.log('build-assets: app.js is already a bundle; refreshing index.html, css and sw.js');

const esbuild = (args) => spawnSync('npx', ['--no-install', 'esbuild', ...args], { encoding: 'utf8', timeout: 180000 });

// The deployed files are replaced in place, so keep the originals for the length of this run and put them back if
// anything goes wrong. rsync rewrites them at the next publish anyway; this is only about this deploy.
if (needsBundle) {
rmSync(BACKUP, { recursive: true, force: true });
mkdirSync(BACKUP, { recursive: true });
copyFileSync(join(ENGINE, 'app.js'), join(BACKUP, 'app.js'));
if (existsSync(join(CSS, 'ui.css'))) copyFileSync(join(CSS, 'ui.css'), join(BACKUP, 'ui.css'));

const restore = (why) => {
  writeAtomic(join(BACKUP, 'app.js'), join(ENGINE, 'app.js'));
  if (existsSync(join(BACKUP, 'ui.css'))) writeAtomic(join(BACKUP, 'ui.css'), join(CSS, 'ui.css'));
  for (const dir of [join(ENGINE, 'chunks')]) if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  rmSync(MARKER, { force: true });
  console.error(`build-assets: ${why}: originals restored`);
  process.exit(1);
};

// esbuild refuses to write its output over its own input, so it builds into .build next to the engine and the two
// pieces are moved into place: app.js at engine/app.js and its lazy chunks at engine/chunks/, which keeps the
// relative "./chunks/..." import it writes correct.
const OUT = join(ENGINE, '.build');
rmSync(OUT, { recursive: true, force: true });
const bundle = esbuild([
  join(ENGINE, 'app.js'),
  '--bundle', '--minify', '--format=esm', '--splitting', '--target=es2020',
  `--outdir=${OUT}`, '--entry-names=app', '--chunk-names=chunks/[name]-[hash]', '--log-level=warning',
]);
if (bundle.status !== 0) restore(`esbuild failed: ${(bundle.stderr || '').trim().split('\n').slice(0, 3).join(' ')}`);
writeAtomic(join(OUT, 'app.js'), join(ENGINE, 'app.js'));
rmSync(join(ENGINE, 'chunks'), { recursive: true, force: true });
if (existsSync(join(OUT, 'chunks'))) copyDir(join(OUT, 'chunks'), join(ENGINE, 'chunks'));
rmSync(OUT, { recursive: true, force: true });
}

if (existsSync(join(CSS, 'ui.css'))) {
  const css = esbuild([join(CSS, 'ui.css'), '--minify', '--outfile=' + join(CSS, 'ui.min.css'), '--log-level=warning']);
  if (css.status === 0) writeAtomic(join(CSS, 'ui.min.css'), join(CSS, 'ui.css'));
  else console.error('build-assets: css minify skipped, keeping the original');
}

// index.html modulepreloads every engine module by name, which the publish stamps in. With one bundle those are forty
// requests for files the app no longer asks for, and the parser starts them before anything else. Keep the marker and
// one preload: the bundle. Its two static chunks are discovered the moment it parses.
const INDEX = join(ROOT, 'index.html');
if (existsSync(INDEX)) {
  const html = readFileSync(INDEX, 'utf8');
  // content/index.json is what tells the app which book to ask for, so it is worth starting at parse time rather
  // than after the engine has parsed and booted. Same origin, so no crossorigin dance beyond the fetch flag.
  const out = html.replace(/<!--PRELOAD-->[\s\S]*?(?=<link rel="preload")/,
    '<!--PRELOAD--><link rel="modulepreload" href="./engine/app.js">\n' +
    '<link rel="preload" as="fetch" href="./content/index.json">\n');
  if (out !== html) { writeText(out, INDEX); console.log('build-assets: index.html preloads the bundle, not 40 modules'); }
}

// The service worker precached every engine module by name, which is how a bundle could still cost 45 requests on a
// first visit: the shell list fetched all of them itself. Point it at what now exists (the bundle and its lazy
// chunks) and stamp a new cache name, so every installed worker throws its old module copies away.
const SW = join(ROOT, 'sw.js');
if (existsSync(SW)) {
  const src = readFileSync(SW, 'utf8');
  const m = src.match(/const SHELL = \[([\s\S]*?)\];/);
  if (m) {
    const keep = m[1].split('\n').map((l) => l.trim()).filter((l) => l && !l.includes("'./engine/"));
    const chunkNames = existsSync(join(ENGINE, 'chunks')) ? readdirSync(join(ENGINE, 'chunks')).sort() : [];
    const shell = [...keep, "  './engine/app.js',", ...chunkNames.map((f) => `  './engine/chunks/${f}',`)].join('\n');
    const hash = createHash('sha256').update(readFileSync(join(ENGINE, 'app.js'))).update(chunkNames.join(','))
      .digest('hex').slice(0, 10);
    const out = src
      .replace(/const CACHE = '[^']*';/, `const CACHE = 'sparkle-${hash}';`)
      .replace(/const SHELL = \[[\s\S]*?\];/, `const SHELL = [\n${shell}\n];`);
    writeText(out, SW);
    console.log(`build-assets: sw.js shell is ${keep.length + 1 + chunkNames.length} files, cache sparkle-${hash}`);
  }
}

writeText(JSON.stringify({ bundleHash: sha(join(ENGINE, 'app.js')), builtAt: new Date().toISOString() }, null, 1), MARKER);
rmSync(BACKUP, { recursive: true, force: true });

function copyDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) copyDir(src, dst); else copyFileSync(src, dst);
  }
}

const size = (p) => (existsSync(p) ? statSync(p).size : 0);
const chunks = existsSync(join(ENGINE, 'chunks')) ? readdirSync(join(ENGINE, 'chunks')).length : 0;
console.log(`build-assets: engine/app.js ${(size(join(ENGINE, 'app.js')) / 1024).toFixed(0)}KB + ${chunks} lazy chunk(s), ` +
            `css/ui.css ${(size(join(CSS, 'ui.css')) / 1024).toFixed(0)}KB`);

const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const mobileRoot = path.resolve(__dirname, '..');
const webRoot = path.resolve(mobileRoot, '../westlake-3d');
const releaseDir = path.join(mobileRoot, '.web-build');
const distDir = path.join(webRoot, 'dist');
const outDir = path.join(mobileRoot, 'www');

function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDirFiltered(srcDir, dstDir, filter = () => true) {
  if (!fs.existsSync(srcDir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirFiltered(s, d, filter);
    } else if (filter(entry.name)) {
      copyFile(s, d);
      count++;
    }
  }
  return count;
}

// Compile current sources into an isolated app build, preserving Pages output.
const built = spawnSync(process.execPath, [path.join(webRoot,'data/prepare-pages-v31.cjs')], {
  cwd:webRoot, encoding:'utf8', env:{...process.env,
    WESTLAKE_RELEASE_DIR:releaseDir,
    WESTLAKE_RELEASE_MANIFEST:path.join(releaseDir,'manifest.json')}
});
if (built.status !== 0 || built.error) throw new Error(built.error?.message || built.stderr || built.stdout);
if (path.dirname(outDir) !== mobileRoot || path.basename(outDir) !== 'www') throw new Error('Unexpected mobile asset directory');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// 1. Read built checkin.html from pages-v31-release and extract every referenced hashed asset
const rawHtml = fs.readFileSync(path.join(releaseDir, 'checkin.html'), 'utf8');
const referenced = new Set();
const attrRe = /(?:href|src|content|data-scenery|data-buildings)="([^"]+)"/g;
let m;
while ((m = attrRe.exec(rawHtml))) {
  const val = m[1];
  if (!val || val.startsWith('http') || val.startsWith('data:') || val.startsWith('#') || val.startsWith('./checkin-before')) continue;
  referenced.add(val.replace(/^\.\//, ''));
}

// Also grab dynamic chunks emitted by esbuild metafile
const metaPath = path.join(releaseDir, 'metafile.json');
if (fs.existsSync(metaPath)) {
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  for (const outFile of Object.keys(meta.outputs)) {
    referenced.add(path.basename(outFile));
  }
}

// Always include visual thumbs manifest & sheets + worker + icons
const thumbsManifestPath = path.join(distDir, 'westlake-visual-thumbs.json');
if (fs.existsSync(thumbsManifestPath)) {
  referenced.add('westlake-visual-thumbs.json');
  const thumbs = JSON.parse(fs.readFileSync(thumbsManifestPath, 'utf8'));
  for (const { file } of thumbs.sheets || []) referenced.add(file);
}
for (const extra of ['westlake-ui-worker.js', 'westlake.webmanifest', 'westlake-icon-192.png', 'westlake-icon-512.png', 'SOURCES.txt']) {
  referenced.add(extra);
}

let copied = 0;
for (const rel of referenced) {
  const fromRelease = path.join(releaseDir, rel);
  const fromDist = path.join(distDir, rel);
  const src = fs.existsSync(fromRelease) ? fromRelease : fs.existsSync(fromDist) ? fromDist : null;
  if (src && fs.statSync(src).isFile()) {
    copyFile(src, path.join(outDir, rel));
    copied++;
  }
}

// 2. Copy required static asset folders (fonts, nature, vendor, checkin+major real photos)
copied += copyDirFiltered(path.join(distDir, 'fonts'), path.join(outDir, 'fonts'), n => /\.(woff2|txt)$/.test(n));
copied += copyDirFiltered(path.join(distDir, 'nature'), path.join(outDir, 'nature'), n => /\.webp$/.test(n));
copied += copyDirFiltered(path.join(distDir, 'vendor'), path.join(outDir, 'vendor'), n => /\.(css|js)$/.test(n));
copied += copyDirFiltered(path.join(distDir, 'photos'), path.join(outDir, 'photos'), n => /\.(webp|jpg|jpeg|png)$/.test(n));

// 3. Copy native bridge files & privacy policy page
copyFile(path.join(mobileRoot, 'src/capacitor-bridge.css'), path.join(outDir, 'capacitor-bridge.css'));
copyFile(path.join(mobileRoot, 'src/capacitor-bridge.js'), path.join(outDir, 'capacitor-bridge.js'));
copyFile(path.join(mobileRoot, 'src/privacy.html'), path.join(outDir, 'privacy.html'));
copied += 3;

// 4. Patch checkin.html -> www/index.html (inject native bridge + remove legacy "前一版" link)
const indexHtml = rawHtml
  .replace(/<div class="render-actions">.*?<\/div>/g, '')
  .replace('</head>', '<link rel="stylesheet" href="capacitor-bridge.css">\n<script src="capacitor-bridge.js"></script>\n</head>')
  .replace(/href="\.\/checkin\.html"/g, 'href="./index.html"')
  .replace(/<a\b[^>]*href="\.\/checkin-before-[^"]*"[^>]*>[^<]*<\/a>/g, '<a href="./privacy.html">用户协议与隐私政策</a>');

fs.writeFileSync(path.join(outDir, 'index.html'), indexHtml, 'utf8');
copied++;

// Calculate total bundle size
let totalBytes = 0;
function sumDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) sumDir(p);
    else totalBytes += fs.statSync(p).size;
  }
}
sumDir(outDir);
console.log(`Synced ${copied} offline files to www/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);

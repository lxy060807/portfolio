/**
 * 导出中国版权保护中心《软件著作权登记》标准源程序鉴别材料（前 30 页 + 后 30 页，每页 50 行，共 3000 行）
 * 用法：bun scripts/export-copyright-code.cjs
 */
const fs = require('node:fs');
const path = require('node:path');

const mobileRoot = path.resolve(__dirname, '..');
const webDist = path.resolve(mobileRoot, '../westlake-3d/dist');
const outDir = path.join(mobileRoot, 'store-assets/copyright');
fs.mkdirSync(outDir, { recursive: true });

// 按核心原创模块顺序汇总代码（排除第三方库 three.js / photoswipe）
const sourceFiles = [
  path.join(mobileRoot, 'src/capacitor-bridge.js'),
  path.join(mobileRoot, 'src/capacitor-bridge.css'),
  path.join(webDist, 'atlas-v3.js'),
  path.join(webDist, 'atlas-lightscape.js'),
  path.join(webDist, 'app.js'),
  path.join(webDist, 'atlas-geometry.js'),
  path.join(webDist, 'atlas-lighting.js'),
  path.join(webDist, 'atlas-water-mask.js'),
  path.join(webDist, 'atlas-trip-network.js'),
  path.join(webDist, 'atlas-screen-light.js'),
  path.join(webDist, 'westlake-v3.css'),
];

const allLines = [];
for (const file of sourceFiles) {
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    // 软著规范：去除纯空行，保留有效代码行
    if (!trimmed) continue;
    allLines.push(line.slice(0, 120));
  }
}

const LINES_PER_PAGE = 50;
const PAGES_HALF = 30;
const HALF_LINES = LINES_PER_PAGE * PAGES_HALF; // 1500 lines each half

const firstHalf = allLines.slice(0, HALF_LINES);
const lastHalf = allLines.slice(-HALF_LINES);

function formatPages(lines, startPage) {
  let out = '';
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) {
    const pageNum = startPage + Math.floor(i / LINES_PER_PAGE);
    out += `=== 西湖光景 V1.0.0 源程序鉴别材料  第 ${pageNum} 页 ===\n`;
    out += lines.slice(i, i + LINES_PER_PAGE).join('\n') + '\n\n';
  }
  return out;
}

const fullDoc = formatPages(firstHalf, 1) + formatPages(lastHalf, 31);
const outPath = path.join(outDir, '西湖光景-V1.0.0-软著源程序前后各30页.txt');
fs.writeFileSync(outPath, fullDoc, 'utf8');
console.log(`Total valid source lines: ${allLines.length}`);
console.log(`Exported 60 pages (3000 lines) to: ${outPath}`);

// Run with Node after rebuilding the Pages assets. Keep all CSS in cascade order.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name));
const write = (name, data) => fs.writeFileSync(path.join(__dirname, name), data);
const css = ['style-9f5ddbd64d.css', 'vendor/photoswipe.css', 'gallery.css',
  'lightscape-f01ed8603b.css', 'edition-bf1e2a6810.css', 'checkin-4d17687442.css',
  'westlake-v2-fa315f7b24.css', 'westlake-v3-6f4f08d281.css', 'westlake-ui-3668bc62d4.css'];
write('checkin-layout-v1.css', css.map(name =>
  '/* ' + name + ' */\n' + read(name).toString().trim().replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '')
).join('\n') + '\n');

// Keep JSON as text so the city and route workers can parse their parts off-thread.
const json = ['checkin-map-detail-a919c0bf41.json', 'westlake-horizon-ad3324f765.json',
  'context-building-footprints-e787047efe.json', 'building-height-estimates-7d752a9403.json'];
write('checkin-layers-v1.json', JSON.stringify(Object.fromEntries(
  json.map(name => [name, read(name).toString().trim()])
)) + '\n');

// Lossless archive: a 4-byte index length, UTF-8 [path, byteCount] pairs, then raw files.
function pack(filename, names) {
  const buffers = names.map(name => read('nature/' + name));
  const index = Buffer.from(JSON.stringify(names.map((name, i) => [name, buffers[i].byteLength])));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(index.byteLength);
  write('nature/' + filename, Buffer.concat([length, index, ...buffers]));
}
pack('checkin-forest-v1.bin', ['groves-v1.bin', 'groves-rim.bin', 'groves-mobile-v1.png', 'crowns-v1.png']);
pack('checkin-surfaces-v1.bin', ['woodland-floor-mobile-v1.webp', 'weathered-rock-mobile-v1.webp',
  'ground-relief-v1.webp', 'green-canopy-mobile-v1.webp', 'canopy-relief-v1.webp', 'woodland-bark-v1.webp']);

// node mobile/route.cjs      (no dependencies)
// Change the storage layout only. Both JS modules use the same graph builder.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {gzipSync} = require('node:zlib');
const file = name => path.join(__dirname, name);
const read = name => fs.readFileSync(file(name), 'utf8');
const source = read('../trip-network-packed-74b302b292.json');
const worker = read('routes-v1.js');
const core = worker.slice(worker.indexOf('var S='), worker.indexOf('self.onmessage='));
assert(core.startsWith('var S=') && core.includes('function U('));
const original = vm.runInNewContext(worker.split('self.onmessage=')[0] + ';({unpack:v,build:U,distance:S})', {atob});
const network = original.unpack(JSON.parse(source));
const {vertices, roads} = network;
const names = [...new Set(roads.map(r => r[1]))];
const types = [...new Set(roads.map(r => r[2]))];

// Step is measured in 1e-7 degrees. At West Lake the worst error is 0.442 m.
// Store exact residuals for short links, footprint collisions and cell boundaries.
const step = 60;
const origin = [1200000000, 300000000];
const rounded = vertices.map(v => origin.map((n, d) => Math.round((Math.round(v[d] * 1e7) - n) / step)));
const exact = new Set(), seen = new Map();
for (const [index, v] of vertices.entries()) {
  const key = rounded[index].join(',');
  if (seen.has(key)) { exact.add(index); exact.add(seen.get(key)); }
  seen.set(key, index);
  for (let d = 0; d < 2; d++) {
    const q = (origin[d] + rounded[index][d] * step) / 1e7;
    if (Math.floor(q / .002) !== Math.floor(v[d] / .002)) exact.add(index);
  }
}
for (const [,,,,nodes] of roads) {
  for (let i = 1; i < nodes.length; i++) {
    if (original.distance(vertices[nodes[i-1]], vertices[nodes[i]]) < 1) {
      exact.add(nodes[i-1]);
      exact.add(nodes[i]);
    }
  }
}

// The source numbers a vertex on its first use. Encode the usual next vertex
// with one bit and keep a stream of backward offsets for shared junctions.
const mask = Buffer.alloc(Math.ceil(roads.reduce((n, road) => n + road[4].length, 0) / 8));
const offsets = [];
let next = 0, cursor = 0, bias = 0;
for (const [,,,,nodes] of roads) for (const index of nodes) {
  if (index !== next) {
    mask[cursor >>> 3] |= 1 << (cursor & 7);
    offsets.push(next - index);
    bias = Math.max(bias, index - next);
  }
  next = Math.max(next, index + 1);
  cursor++;
}
const header = Buffer.from(JSON.stringify([2, network.source, network.date, vertices.length, roads.length, names, types, step, bias]));
const size = Buffer.alloc(4);
size.writeUInt32LE(header.length);
const bytes = [];
function uint(n) {
  assert(Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff);
  while (n >= 128) {
    bytes.push((n & 127) | 128);
    n >>>= 7;
  }
  bytes.push(n);
}
function signed(n) { uint(n < 0 ? -2*n-1 : 2*n); }
for (let d = 0; d < 2; d++) {
  let before = 0;
  for (const xy of rounded) {
    signed(xy[d] - before);
    before = xy[d];
  }
}
function sparse(indices, write) {
  uint(indices.length);
  let prev = 0;
  for (const index of indices) {
    uint(index - prev);
    prev = index;
    write(index);
  }
}
sparse([...exact].sort((a,b) => a-b), i => {
  for (let d = 0; d < 2; d++) signed(Math.round(vertices[i][d] * 1e7) - origin[d] - rounded[i][d] * step);
});
sparse(vertices.flatMap((v, i) => v[2] ? [i] : []), i => uint(vertices[i][2]));
let last = 0;
for (const [id] of roads) { uint(id - last); last = id; }
for (const road of roads) uint(names.indexOf(road[1]));
for (const road of roads) uint(types.indexOf(road[2]));
for (const road of roads) uint(road[3]);
for (const road of roads) uint(road[4].length);
for (const byte of mask) bytes.push(byte);
for (const offset of offsets) uint(offset + bias);
const binary = Buffer.concat([size, header, Buffer.from(bytes)]);
const moduleCode = read('routes-v2.js').replace(/(\/\/ BEGIN shared graph builder[^\n]*\n)[\s\S]*?(\/\/ END shared graph builder)/,
  (_, start, end) => start + core + '\n' + end);

// Test the exact worker module and all transferred tensors before publishing.
const routeSource = binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.length);
const shim = {TextDecoder, WorkerGlobalScope: class {}};
shim.self = new shim.WorkerGlobalScope();
let output;
shim.self.postMessage = (graph, transfer) => { output = structuredClone(graph, {transfer}); };
const api = vm.runInNewContext(moduleCode.replace('export function', 'function') + ';({unpackRoads, buildRoute})', shim);
const decoded = api.unpackRoads(routeSource);
assert.deepStrictEqual(structuredClone(decoded.roads), structuredClone(roads));
assert.equal(decoded.vertices.length, vertices.length);
let maxError = 0;
for (const [i, v] of vertices.entries()) {
  const w = decoded.vertices[i];
  assert.equal(v[2], w[2]);
  maxError = Math.max(maxError, original.distance(v, w));
}
assert(maxError < .45);
shim.self.onmessage({data:{routeSource}});
assert(!output.buildError, output.buildError);
const reference = structuredClone(original.build(network));
assert.deepStrictEqual(output.access, reference.access);
let edges = 0;
for (const [name, graph] of Object.entries(reference.graphs)) {
  const test = output.graphs[name];
  for (const key of ['roads', 'offset', 'from', 'to', 'roadId']) assert.deepStrictEqual(test[key], graph[key]);
  edges += test.to.length;
  for (let i = 0; i < test.to.length; i++) {
    assert(Math.abs(test.distance[i] - graph.distance[i]) < .9);
    assert(Math.abs(test.cost[i] / test.distance[i] - graph.cost[i] / graph.distance[i]) < 1e-8);
  }
}
assert.deepStrictEqual(output, structuredClone(api.buildRoute({routeSource})));
fs.writeFileSync(file('route-v2.bin'), binary);
fs.writeFileSync(file('routes-v2.js'), moduleCode);
console.log({vertices: vertices.length, roads: roads.length, directedEdges: edges, maxError, exact: exact.size});
for (const [name, body] of Object.entries({source,binary,moduleCode})) {
  console.log(name, Buffer.byteLength(body), 'gzip', gzipSync(body).length);
}

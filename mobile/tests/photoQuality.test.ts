import assert from 'node:assert/strict';
import { test } from 'node:test';

import { assessQuality } from '../src/lib/photoQuality';

const W = 400;
const H = 300;

/** A fictional "page": grey paper with dark pen strokes, like a phone photo. */
function page(paper = 200) {
  const g = new Uint8Array(W * H).fill(paper);
  let seed = 3;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let line = 30; line < H - 20; line += 28) {
    for (let x = 20; x < W - 20; x++) {
      if (rand() < 0.55) continue;
      const top = line + Math.floor(rand() * 10);
      for (let y = top; y < top + 2 + Math.floor(rand() * 8); y++) g[y * W + x] = 40;
    }
  }
  return g;
}

function boxBlur(src: Uint8Array, radius: number) {
  let cur = src;
  for (let pass = 0; pass < 3; pass++) {
    const next = new Uint8Array(cur.length);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let sum = 0;
        let n = 0;
        for (let k = -radius; k <= radius; k++) {
          const xx = x + (pass === 1 ? 0 : k);
          const yy = y + (pass === 1 ? k : 0);
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          sum += cur[yy * W + xx];
          n++;
        }
        next[y * W + x] = sum / n;
      }
    }
    cur = next;
  }
  return cur;
}

test('a sharp photo of a page gets no advice', () => {
  assert.deepEqual(assessQuality(page(), W, H).issues, []);
});

test('a strongly blurred photo is flagged as blurry, a slightly soft one is not', () => {
  assert.deepEqual(assessQuality(boxBlur(page(), 1), W, H).issues, []);
  assert.deepEqual(assessQuality(boxBlur(page(), 4), W, H).issues, ['blurry']);
});

test('a blown-out patch on a grey page is flagged as glare', () => {
  const g = page();
  for (let y = 100; y < 160; y++) for (let x = 150; x < 260; x++) g[y * W + x] = 255;
  assert.deepEqual(assessQuality(g, W, H).issues, ['glare']);
});

test('a clean white scan is not mistaken for glare, and a blank image is not judged for blur', () => {
  assert.deepEqual(assessQuality(page(255), W, H).issues, []);
  const blank = assessQuality(new Uint8Array(W * H).fill(180), W, H);
  assert.equal(blank.blur, null);
  assert.deepEqual(blank.issues, []);
});

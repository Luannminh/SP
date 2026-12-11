/**
 * Chạy smoke test giao diện trong jsdom.
 *
 * Yêu cầu: dev server đang chạy (npm run dev, mặc định http://localhost:5173).
 * Chạy: npm run test:smoke
 */

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const smokeDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(smokeDir, '..', '..');

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://localhost:5173';

const { JSDOM } = require('jsdom');
const esbuild = require('esbuild');

// ---------- 1. Môi trường jsdom ----------

const dom = new JSDOM(
    '<!DOCTYPE html><html><head></head><body><div id="root"></div></body></html>',
    {
        url: `${BASE_URL}/`,
        pretendToBeVisual: true,
    },
);

const { window } = dom;

function defineGlobal(key, value) {
    Object.defineProperty(globalThis, key, {
        value,
        configurable: true,
        writable: true,
    });
}

defineGlobal('window', window);
defineGlobal('document', window.document);
defineGlobal('navigator', window.navigator);
defineGlobal('self', window);
defineGlobal('location', window.location);
defineGlobal('history', window.history);
defineGlobal('localStorage', window.localStorage);
defineGlobal('XMLHttpRequest', window.XMLHttpRequest);
defineGlobal('HTMLElement', window.HTMLElement);
defineGlobal('Element', window.Element);
defineGlobal('Node', window.Node);
defineGlobal('Event', window.Event);
defineGlobal('CustomEvent', window.CustomEvent);
defineGlobal('PopStateEvent', window.PopStateEvent);
defineGlobal('getComputedStyle', window.getComputedStyle.bind(window));
defineGlobal('requestAnimationFrame', window.requestAnimationFrame.bind(window));
defineGlobal('cancelAnimationFrame', window.cancelAnimationFrame.bind(window));

if (!window.matchMedia) {
    window.matchMedia = () => ({
        matches: false,
        media: '',
        onchange: null,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() {
            return false;
        },
    });
}

defineGlobal('matchMedia', window.matchMedia);

class ObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
        return [];
    }
}

window.ResizeObserver = window.ResizeObserver || ObserverStub;
window.IntersectionObserver = window.IntersectionObserver || ObserverStub;
defineGlobal('ResizeObserver', window.ResizeObserver);
defineGlobal('IntersectionObserver', window.IntersectionObserver);

// ---------- 2. Bundle entry.jsx bằng esbuild ----------

const outfile = path.join(os.tmpdir(), `dt-food-smoke-${process.pid}.cjs`);

await esbuild.build({
    entryPoints: [path.join(smokeDir, 'entry.jsx')],
    bundle: true,
    outfile,
    format: 'cjs',
    platform: 'browser',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
    define: { 'process.env.NODE_ENV': '"development"' },
    logLevel: 'warning',
});

// ---------- 3. Chạy và thu kết quả ----------

let results;

try {
    require(outfile);
    results = await globalThis.__SMOKE_DONE__;
} finally {
    fs.rmSync(outfile, { force: true });
}

const failed = results.filter((item) => !item.ok);

for (const item of results) {
    const mark = item.ok ? 'PASS' : 'FAIL';
    const extra = item.ok ? '' : `  ← ${item.extra}`;
    console.log(`${mark}  ${item.name}${extra}`);
}

console.log(`\n${results.length - failed.length}/${results.length} kiểm tra đạt.`);

process.exit(failed.length > 0 ? 1 : 0);

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// The LOAD TEST button and index.html point at root-relative URLs ("/test.mp3").
// Vite serves those from public/ (or from the project root in dev), so a moved or
// deleted file only shows up as a 404 in the browser. Catch it here instead.

const root = fileURLToPath(new URL('..', import.meta.url));

const AUDIO_EXT = /\.(?:mp3|wav|ogg|m4a)$/;
const SOURCE_LITERAL = /(['"`])\/([\w.\-/]+\.(?:mp3|wav|ogg|m4a|svg|png|jpe?g|gif|webp|ico))\1/g;
const HTML_URL = /\b(?:href|src)="\/([^"#?]+)"/g;

function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return walk(path);
        return /\.tsx?$/.test(name) ? [path] : [];
    });
}

function scan(file, pattern, group) {
    const text = readFileSync(file, 'utf8');
    return [...text.matchAll(pattern)].map((m) => ({ file: relative(root, file), url: m[group] }));
}

function references() {
    const fromSource = walk(join(root, 'src')).flatMap((file) => scan(file, SOURCE_LITERAL, 2));
    const fromHtml = scan(join(root, 'index.html'), HTML_URL, 1);
    return [...fromSource, ...fromHtml];
}

const resolves = (url) => existsSync(join(root, 'public', url)) || existsSync(join(root, url));

test('every root-relative asset URL used by src/ and index.html resolves to a file', () => {
    const missing = references().filter(({ url }) => !resolves(url));
    assert.deepEqual(
        missing.map(({ file, url }) => `${file}: /${url}`),
        [],
        'referenced asset is not in public/',
    );
});

test('src/ still references a bundled audio clip (the scan is not blind)', () => {
    const clips = references().filter(({ file, url }) => file.startsWith('src') && AUDIO_EXT.test(url));
    assert.ok(clips.length > 0, 'no audio asset reference found in src/; update SOURCE_LITERAL');
});

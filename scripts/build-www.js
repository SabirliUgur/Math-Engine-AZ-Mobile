/**
 * Clean webDir ('www/') build script for Capacitor Android packaging (Mobile v1.0.0).
 * Copies only runtime web assets so dev files, tests, and node_modules stay out of the APK.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');

const FILES_TO_COPY = [
    'index.html',
    'style.css',
    'app.js',
    'manifest.json',
    'sw.js',
    'icon-192.png',
    'icon-512.png'
];

const DIRS_TO_COPY = ['js'];

function copyRecursive(src, dest) {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src)) {
            copyRecursive(path.join(src, entry), path.join(dest, entry));
        }
    } else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
    }
}

if (fs.existsSync(OUT)) {
    fs.rmSync(OUT, { recursive: true, force: true });
}
fs.mkdirSync(OUT, { recursive: true });

for (const file of FILES_TO_COPY) {
    const src = path.join(ROOT, file);
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(OUT, file));
    }
}

for (const dir of DIRS_TO_COPY) {
    const src = path.join(ROOT, dir);
    if (fs.existsSync(src)) {
        copyRecursive(src, path.join(OUT, dir));
    }
}

console.log('[build-www] Packed standalone Mobile v1.0.0 runtime assets into www/');

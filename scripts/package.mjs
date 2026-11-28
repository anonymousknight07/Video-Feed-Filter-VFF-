// Builds the production bundle and zips it for the Chrome Web Store.
// Usage: npm run package   ->  releases/video-feed-filter-<version>.zip (manifest.json at the zip root)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });

run(process.execPath, ['build.mjs', '--production']);

const { version } = JSON.parse(fs.readFileSync('dist/manifest.json', 'utf8'));
fs.mkdirSync('releases', { recursive: true });
const zip = path.resolve('releases', `video-feed-filter-${version}.zip`);
fs.rmSync(zip, { force: true });

// bsdtar (built into Windows 10+ and macOS) writes a zip when given -a and a .zip name.
// On Windows use the system tar explicitly: Git Bash's GNU tar cannot write zips.
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\Windows', 'System32', 'tar.exe') : 'tar';
run(tar, ['-a', '-c', '-f', zip, '-C', 'dist', ...fs.readdirSync('dist')]);

console.log(`\nCreated ${zip}`);
console.log('Upload this file in the Chrome Web Store Developer Dashboard.');

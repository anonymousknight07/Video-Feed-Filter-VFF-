import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const watch = process.argv.includes('--watch');
const DIST = 'dist';

function copyStatic() {
  fs.mkdirSync(path.join(DIST, 'popup'), { recursive: true });
  fs.mkdirSync(path.join(DIST, 'content'), { recursive: true });
  fs.cpSync('manifest.json', path.join(DIST, 'manifest.json'));
  fs.cpSync('src/popup/popup.html', path.join(DIST, 'popup/popup.html'));
  fs.cpSync('src/popup/popup.css', path.join(DIST, 'popup/popup.css'));
  fs.cpSync('src/content/styles.css', path.join(DIST, 'content/styles.css'));
  fs.cpSync('assets/icons', path.join(DIST, 'icons'), { recursive: true });
}

const options = {
  entryPoints: ['src/background/index.ts', 'src/content/index.ts', 'src/popup/popup.ts'],
  outbase: 'src',
  outdir: DIST,
  bundle: true,
  format: 'iife', // content scripts are classic scripts, so everything is bundled
  target: 'chrome120',
  sourcemap: watch,
  logLevel: 'info',
};

fs.rmSync(DIST, { recursive: true, force: true });
copyStatic();

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  for (const dir of ['src', 'assets']) {
    fs.watch(dir, { recursive: true }, (_event, name) => {
      if (name && !name.endsWith('.ts')) copyStatic();
    });
  }
  fs.watch('manifest.json', copyStatic);
  console.log('watching for changes...');
} else {
  await esbuild.build(options);
}

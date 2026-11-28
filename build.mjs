import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const watch = process.argv.includes('--watch');
const firefox = process.argv.includes('--firefox');
const production = process.argv.includes('--production');
const DIST = firefox ? 'dist-firefox' : 'dist';

function copyStatic() {
  fs.mkdirSync(path.join(DIST, 'popup'), { recursive: true });
  fs.mkdirSync(path.join(DIST, 'content'), { recursive: true });
  const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
  if (!firefox) {
    // Chrome listing ships desktop YouTube only; mobile web is covered by the Firefox build.
    for (const cs of manifest.content_scripts) cs.matches = cs.matches.filter((m) => !m.includes('//m.'));
  }
  if (firefox) {
    // Firefox MV3 uses an event page (background.scripts) and needs an add-on id.
    manifest.background = { scripts: [manifest.background.service_worker] };
    delete manifest.minimum_chrome_version;
    manifest.browser_specific_settings = {
      gecko: { id: 'video-feed-filter@example.invalid', strict_min_version: '121.0' },
      gecko_android: { strict_min_version: '121.0' },
    };
  }
  fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2));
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
  target: firefox ? 'firefox121' : 'chrome120',
  sourcemap: watch && !production,
  minify: production,
  pure: production ? ['console.log', 'console.info', 'console.debug'] : [],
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

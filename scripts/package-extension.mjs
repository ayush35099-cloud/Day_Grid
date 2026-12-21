import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const extSrcDir = path.join(rootDir, 'extension');
const extOutDir = path.join(rootDir, 'dist-extension');
const releaseDir = path.join(rootDir, 'release');

const shouldZip = process.argv.includes('--zip');

console.log('Building DayGrid Chrome Extension...');
execSync('npx vite build --config vite.extension.config.js', {
  cwd: rootDir,
  stdio: 'inherit',
});

// Copy MV3 manifest, background service worker, and icons into build output root
fs.copyFileSync(
  path.join(extSrcDir, 'manifest.json'),
  path.join(extOutDir, 'manifest.json')
);
fs.copyFileSync(
  path.join(extSrcDir, 'background.js'),
  path.join(extOutDir, 'background.js')
);
fs.cpSync(path.join(extSrcDir, 'icons'), path.join(extOutDir, 'icons'), {
  recursive: true,
});

// Verify required files exist in dist-extension root
const requiredFiles = [
  'manifest.json',
  'background.js',
  'popup.html',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
];

for (const rel of requiredFiles) {
  const full = path.join(extOutDir, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required extension build file: ${rel}`);
  }
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(extOutDir, 'manifest.json'), 'utf8')
);
console.log(
  `Verified extension output in dist-extension/ (v${manifest.version}, MV${manifest.manifest_version}).`
);

if (shouldZip) {
  fs.mkdirSync(releaseDir, { recursive: true });
  const zipPath = path.join(
    releaseDir,
    `daygrid-extension-v${manifest.version}.zip`
  );
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  if (process.platform === 'win32') {
    execSync(
      `powershell -NoProfile -Command "Compress-Archive -Path '${extOutDir}\\*' -DestinationPath '${zipPath}' -Force"`,
      { stdio: 'inherit' }
    );
  } else {
    execSync(`cd "${extOutDir}" && zip -r "${zipPath}" .`, {
      stdio: 'inherit',
    });
  }
  console.log(`Created Chrome Web Store ZIP package: ${zipPath}`);
}

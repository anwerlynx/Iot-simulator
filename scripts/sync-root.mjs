import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const rootAssets = path.join(root, 'assets');
const rootModels = path.join(root, 'models');

// Remove old hashed JS/CSS in root assets while keeping img-*.js
if (fs.existsSync(rootAssets)) {
  for (const f of fs.readdirSync(rootAssets)) {
    if (!/^img-\d+\.js$/.test(f)) {
      fs.rmSync(path.join(rootAssets, f), { recursive: true, force: true });
    }
  }
} else {
  fs.mkdirSync(rootAssets, { recursive: true });
}

fs.copyFileSync(path.join(distDir, 'index.html'), path.join(root, 'index.html'));

const distAssets = path.join(distDir, 'assets');
if (fs.existsSync(distAssets)) {
  for (const f of fs.readdirSync(distAssets)) {
    fs.copyFileSync(path.join(distAssets, f), path.join(rootAssets, f));
  }
}

const distModels = path.join(distDir, 'models');
if (fs.existsSync(distModels)) {
  fs.mkdirSync(rootModels, { recursive: true });
  for (const f of fs.readdirSync(distModels)) {
    fs.copyFileSync(path.join(distModels, f), path.join(rootModels, f));
  }
}

console.log('Synced dist/ to repo root (index.html + assets/ + models/).');

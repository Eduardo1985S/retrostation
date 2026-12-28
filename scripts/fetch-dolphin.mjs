// Baixa o motor Wii/GameCube (wasm-dolphin, GPLv2+) numa versão pinada e
// coloca só o runtime em public/dolphin/. O binário .wasm (15 MB) não entra
// no repositório: ele é buscado no build, direto do projeto de origem.
// Fonte correspondente: https://github.com/dougchansan/wasm-dolphin
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHA = '4fe49bcd645d7af01affa45efe1fd0987b25e636';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(root, 'public', 'dolphin');
const marker = join(dest, '.pinned-sha');

if (existsSync(marker)) {
  const { readFileSync } = await import('node:fs');
  if (readFileSync(marker, 'utf8').trim() === SHA && existsSync(join(dest, 'index.html'))) {
    console.log(`[dolphin] runtime ${SHA.slice(0, 7)} já presente, pulando download`);
    process.exit(0);
  }
}

const url = `https://codeload.github.com/dougchansan/wasm-dolphin/tar.gz/${SHA}`;
console.log(`[dolphin] baixando runtime pinado ${SHA.slice(0, 7)}…`);
const res = await fetch(url);
if (!res.ok) throw new Error(`[dolphin] download falhou: HTTP ${res.status}`);
const tarball = Buffer.from(await res.arrayBuffer());
console.log(`[dolphin] ${(tarball.length / 1024 / 1024).toFixed(1)} MB baixados`);

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
const prefix = `wasm-dolphin-${SHA}`;
execFileSync('tar', [
  '-xzf', '-', '-C', dest, '--strip-components=1',
  `${prefix}/index.html`,
  `${prefix}/LICENSE`,
  `${prefix}/src`,
  `${prefix}/cores`,
], { input: tarball, stdio: ['pipe', 'inherit', 'inherit'] });

writeFileSync(marker, `${SHA}\n`);
console.log('[dolphin] runtime pronto em public/dolphin/');

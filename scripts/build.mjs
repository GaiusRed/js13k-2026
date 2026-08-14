import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { deflateAsync } from '@gfx/zopfli';
import { build } from 'esbuild';

const limit = 13312;
const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

export function validateEntry(names, bytes) {
  const errors = [];

  if (names.length !== 1 || names[0] !== 'index.html') {
    errors.push('index.html must be at ZIP root');
  }

  if (bytes > limit) {
    errors.push('ZIP exceeds 13,312 bytes');
  }

  return errors;
}

export async function compressRaw(content) {
  const compressed = await deflateAsync(content, { numiterations: 15 });
  return Buffer.from(compressed);
}

async function zipEntry(name, content) {
  const nameBytes = Buffer.from(name);
  const source = Buffer.from(content);
  const compressed = await compressRaw(source);
  let checksum = 0xffffffff;
  for (const byte of source) {
    checksum = crcTable[(checksum ^ byte) & 255] ^ (checksum >>> 8);
  }
  checksum = (checksum ^ 0xffffffff) >>> 0;
  const local = Buffer.alloc(30 + nameBytes.length);
  const central = Buffer.alloc(46 + nameBytes.length);

  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(checksum, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(source.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  local.writeUInt16LE(0, 28);
  nameBytes.copy(local, 30);

  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(checksum, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(source.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  central.writeUInt32LE(0, 42);
  nameBytes.copy(central, 46);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(local.length + compressed.length, 16);

  return Buffer.concat([local, compressed, central, end]);
}

async function main() {
  const [html, css, result] = await Promise.all([
    readFile('index.html', 'utf8'),
    readFile('src/style.css', 'utf8'),
    build({
      entryPoints: ['src/main.js'],
      bundle: true,
      minify: true,
      drop: ['console'],
      write: false,
      format: 'iife',
      target: 'es2020',
      define: { DEBUG: 'false' },
      plugins: [{
        name: 'remove-development-diagnostics',
        setup(context) {
          context.onLoad({ filter: /src[\\/]debug\.js$/ }, () => ({
            contents: 'export const playerState=()=>{};export const gameState=()=>{};export const debugEvent=()=>{};'
          }));
        }
      }]
    })
  ]);
  const script = result.outputFiles[0].text;
  const entry = html
    .replace(/\s*<link rel="stylesheet" href="\/src\/style.css" \/>/, `<style>${css}</style>`)
    .replace(/\s*<script type="module" src="\/src\/main.js"><\/script>/, `<script>${script}</script>`);
  const archive = await zipEntry('index.html', entry);
  const errors = validateEntry(['index.html'], archive.length);

  if (errors.length) {
    throw new Error(errors.join('\n'));
  }

  await mkdir('dist', { recursive: true });
  await Promise.all([
    writeFile('dist/index.html', entry),
    writeFile('dist/entry.zip', archive)
  ]);
  console.log(`Created dist/entry.zip: ${archive.length} / ${limit} bytes`);
}

if (import.meta.url === `file:///${process.argv[1].replaceAll('\\', '/')}`) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

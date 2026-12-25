const esbuild = require('esbuild');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

/* GSAP is installed from npm and copied next to the site so GitHub Pages serves it itself (no third-party requests). */
function copyVendor() {
  const root = path.resolve(__dirname, '..');
  const out = path.join(root, 'assets', 'vendor');
  fs.mkdirSync(out, { recursive: true });
  for (const file of ['gsap.min.js', 'ScrollTrigger.min.js']) {
    fs.copyFileSync(path.join(root, 'node_modules', 'gsap', 'dist', file), path.join(out, file));
  }
}

/* Put each file's content hash in its URL, so a returning device never runs a cached old script against a new page. */
function stampVersions() {
  const root = path.resolve(__dirname, '..');
  const page = path.join(root, 'index.html');
  const html = fs.readFileSync(page, 'utf8');
  fs.writeFileSync(page, html.replace(/((?:href|src)=")(assets\/[\w.-]+\.(?:css|js))(?:\?v=\w+)?"/g, (_, attr, file) => {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 8);
    return `${attr}${file}?v=${hash}"`;
  }));
}

async function build() {
  await Promise.all([
    esbuild.build({ entryPoints: ['assets/liquid.css'], outfile: 'assets/liquid.min.css', minify: true, legalComments: 'none' }),
    esbuild.build({ entryPoints: ['assets/liquid.js'], outfile: 'assets/liquid.min.js', minify: true, target: ['chrome90', 'edge90', 'firefox90', 'safari15'], legalComments: 'none' })
  ]);
  copyVendor();
  stampVersions();
}

build().catch(error => { console.error(error); process.exit(1); });

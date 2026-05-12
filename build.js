import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, 'dist');

if (!fs.existsSync(dist)) fs.mkdirSync(dist, { recursive: true });

const css = fs.readFileSync(path.join(__dirname, 'src', 'style.css'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'src', 'index.html'), 'utf8');

const result = await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'main.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  minify: false,
});

const js = result.outputFiles[0].text;
const output = html.replace('${CSS}', css).replace('${JS}', js);

fs.writeFileSync(path.join(dist, 'index.html'), output);

const copyDir = (src, dst) => {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else if (entry.name.endsWith('.json')) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
};

copyDir(path.join(__dirname, 'public', 'config'), path.join(dist, 'config'));
copyDir(path.join(__dirname, 'public', 'maps'), path.join(dist, 'maps'));

console.log(`Built dist/index.html: ${output.length} bytes`);

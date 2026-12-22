// 將 src/ 與 three.js 打包成單一、可離線執行的 index.html
//   npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const js = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'inline' });
const css = await build({ entryPoints: ['src/style.css'], minify: true, write: false });
const html = readFileSync('src/template.html', 'utf8').replace('/*CSS*/', () => css.outputFiles[0].text.trim()).replace('/*JS*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script').trim());
writeFileSync('index.html', html); console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);

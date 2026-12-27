import { build } from 'esbuild'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const bundle = async (minify, sourcemap, define = {}) => (await build({ entryPoints: [path.join(ROOT, 'src/main.js')], bundle: true, format: 'iife', target: 'es2022', minify, sourcemap: sourcemap ? 'inline' : false, write: false, legalComments: 'none', define })).outputFiles[0].text;

// Puts the production build and the launcher together: node desktop/pack.js [build folder] [output folder]
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.dirname(__dirname);
const build = path.resolve(process.argv[2] || path.join(root, 'build'));
const out = path.resolve(process.argv[3] || path.join(root, 'build-desktop'), 'Lumiere');

if (!fs.existsSync(path.join(build, 'index.html'))) throw new Error(`No build in ${build}`);
if (fs.existsSync(out)) throw new Error(`${out} already exists`);
fs.cpSync(build, path.join(out, 'web'), { recursive: true, filter: (file) => !file.endsWith('.map') });
for (const file of ['Lumiere.cmd', 'launch.js', 'allow-lumiere.js', 'README.txt']) fs.copyFileSync(path.join(__dirname, file), path.join(out, file));
fs.copyFileSync(path.join(root, 'LICENSE.md'), path.join(out, 'LICENSE.md'));
console.log(out);

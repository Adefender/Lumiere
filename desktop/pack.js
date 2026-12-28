// Makes the Windows installer from the production build: node desktop/pack.js <version> [build folder] [output folder]
// Runs on Windows, with the C# compiler that is part of it. shell/build.js makes Lumiere.exe first.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const buildShell = require('./shell/build');

const root = path.dirname(__dirname);
const version = process.argv[2];
const build = path.resolve(process.argv[3] || path.join(root, 'build'));
const out = path.resolve(process.argv[4] || path.join(root, 'build-desktop'));
const files = path.join(out, 'files');
const zip = path.join(out, 'files.zip');
const setup = path.join(out, `Lumiere-Setup-${version}.exe`);
const CSC = path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');

if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error('Give a version, such as 1.2.0');
if (!fs.existsSync(path.join(build, 'index.html'))) throw new Error(`No build in ${build}`);
if (fs.existsSync(out) && fs.readdirSync(out).length > 0) throw new Error(`${out} isn't empty`);

fs.cpSync(build, path.join(files, 'web'), { recursive: true, filter: (file) => !file.endsWith('.map') });
fs.copyFileSync(path.join(__dirname, 'web-server.js'), path.join(files, 'web-server.js'));
const shell = buildShell(version);
fs.copyFileSync(shell.program, path.join(files, 'Lumiere.exe'));
fs.copyFileSync(shell.license, path.join(files, 'LICENSE-shell.md'));
fs.copyFileSync(path.join(root, 'LICENSE.md'), path.join(files, 'LICENSE.md'));

const info = path.join(out, 'Info.cs');
fs.writeFileSync(info, `using System.Reflection;
[assembly: AssemblyTitle("Lumière")]
[assembly: AssemblyProduct("Lumière")]
[assembly: AssemblyCompany("Adefender")]
[assembly: AssemblyVersion("${version}.0")]
[assembly: AssemblyFileVersion("${version}.0")]
`);
const compile = (target, sources, ...options) => execFileSync(CSC, [
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001', `/out:${target}`,
    `/win32icon:${path.join(root, 'assets', 'favicons', 'favicon.ico')}`, `/win32manifest:${path.join(__dirname, 'app.manifest')}`,
    ...options, info, ...['Common.cs', 'Installation.cs', ...sources].map((file) => path.join(__dirname, file)),
], { stdio: 'inherit' });

compile(path.join(files, 'Uninstall.exe'), ['Uninstall.cs']);
// Windows' own tar writes zip files with ordinary paths.
execFileSync(path.join(process.env.WINDIR, 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', files, ...fs.readdirSync(files)]);
compile(setup, ['Setup.cs'], `/resource:${zip},files.zip`, '/reference:System.IO.Compression.dll', '/reference:System.IO.Compression.FileSystem.dll');
console.log(setup);

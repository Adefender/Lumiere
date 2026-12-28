// Lumiere.exe is Stremio's own window program for Windows (stremio-shell-ng, GPL-3.0) with lumiere.patch: its own name, icon,
// settings and updates, and the player and streaming server of the installed Stremio. Needs git and Rust.
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPOSITORY = 'https://github.com/Stremio/stremio-shell-ng.git';
const COMMIT = '350cdae74970df904709547fda0206296eb48f56';
const TARGET = 'x86_64-pc-windows-msvc';

const root = path.resolve(__dirname, '..', '..');
const source = path.join(root, 'build-shell', 'source');

module.exports = (version) => {
    const run = (command, ...args) => execFileSync(command, args, {
        cwd: source, stdio: 'inherit',
        // Without the static runtime it needs Microsoft's redistributable, which Windows doesn't have by itself.
        env: { ...process.env, LUMIERE_VERSION: version, CARGO_TARGET_DIR: path.join(root, 'build-shell', 'target'), RUSTFLAGS: '-C target-feature=+crt-static' },
    });
    if (!fs.existsSync(path.join(source, '.git'))) {
        fs.mkdirSync(source, { recursive: true });
        run('git', 'init', '-q');
        run('git', 'config', 'core.autocrlf', 'false');
        run('git', 'remote', 'add', 'origin', REPOSITORY);
    }
    run('git', 'fetch', '-q', '--depth', '1', 'origin', COMMIT);
    run('git', 'checkout', '-q', '-f', COMMIT);
    run('git', 'clean', '-fdq');
    // Git may have given the patch Windows line endings, and some of the source files have them.
    const patch = path.join(root, 'build-shell', 'lumiere.patch');
    fs.writeFileSync(patch, fs.readFileSync(path.join(__dirname, 'lumiere.patch'), 'utf8').replace(/\r\n/g, '\n'));
    run('git', 'apply', '--ignore-whitespace', '--whitespace=nowarn', patch);
    fs.copyFileSync(path.join(root, 'assets', 'favicons', 'favicon.ico'), path.join(source, 'images', 'stremio.ico'));
    fs.copyFileSync(path.join(__dirname, 'splash.png'), path.join(source, 'images', 'stremio.png'));
    run('cargo', 'build', '--release', '--locked', '--target', TARGET);
    return {
        program: path.join(root, 'build-shell', 'target', TARGET, 'release', 'stremio-shell-ng.exe'),
        license: path.join(source, 'LICENSE.md'),
    };
};

// Opens Lumière in the window of the installed Stremio app for Windows, which provides the player and the
// streaming server. Run by Lumiere.exe (Launcher.cs) with Stremio's own Node.js (stremio-runtime.exe): serves the
// "web" folder to this computer only, opens Stremio with it, and ends when Stremio closes.
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 11480;
const WEB_ROOT = path.join(__dirname, 'web');
const STREMIO = path.join(path.dirname(process.execPath), 'stremio-shell-ng.exe');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
};

const createServer = () => http.createServer((req, res) => {
    let file;
    try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        file = path.join(WEB_ROOT, pathname === '/' ? 'index.html' : pathname);
    } catch (_) {
        res.writeHead(400).end();
        return;
    }
    if (!file.startsWith(WEB_ROOT + path.sep)) {
        res.writeHead(403).end();
        return;
    }
    fs.stat(file, (error, stat) => {
        if (error || !stat.isFile()) {
            res.writeHead(404).end();
            return;
        }
        const hashed = /^[0-9a-f]{40}$/.test(path.relative(WEB_ROOT, file).split(path.sep)[0]);
        res.writeHead(200, {
            'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
            'Content-Length': stat.size,
            'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        });
        fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    });
});

createServer().listen(PORT, '127.0.0.1', () => {
    // The streaming server inherits this from Stremio, see allow-lumiere.js.
    const NODE_OPTIONS = `--require "${path.join(__dirname, 'allow-lumiere.js').replace(/\\/g, '/')}"`;
    spawn(STREMIO, [`--webui-url=http://localhost:${PORT}/`], { stdio: 'ignore', env: { ...process.env, NODE_OPTIONS } })
        .on('error', () => process.exit(1))
        .on('exit', () => process.exit(0));
}).on('error', () => process.exit(1));

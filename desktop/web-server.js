// Loaded into Stremio's streaming server by Lumiere.exe (stremio-runtime.exe --require web-server.js server.js):
// - serves the "web" folder at http://localhost:11480, to this computer only
// - the streaming server only answers Stremio's own websites; this adds Lumière's address to them, and nothing else
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 11480;
const ORIGIN = `http://localhost:${PORT}`;
const WEB_ROOT = path.join(__dirname, 'web');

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

// Before the change below, which is for the streaming server only.
createServer().on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Another program is using port ${PORT}. Close it or restart the computer.` : error);
    process.exit(1);
}).listen(PORT, '127.0.0.1');

const emit = http.Server.prototype.emit;

http.Server.prototype.emit = function (event, req, res) {
    if (event === 'request' && req.headers.origin === ORIGIN) {
        res.setHeader('Access-Control-Allow-Origin', ORIGIN);
        res.setHeader('Vary', 'Origin');
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
                'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] || 'Range',
                'Access-Control-Max-Age': '1728000',
            });
            res.end();
            return true;
        }
    }
    return emit.apply(this, arguments);
};

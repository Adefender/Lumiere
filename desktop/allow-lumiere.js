// Loaded into Stremio's streaming server by launch.js. The server only answers Stremio's own websites;
// this adds Lumière's address on this computer to them, and nothing else.
'use strict';

const http = require('http');

const ORIGIN = 'http://localhost:11480';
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

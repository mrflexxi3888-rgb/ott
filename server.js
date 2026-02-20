const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE = 'https://api.themoviedb.org/3';
const contentPath = path.join(__dirname, 'data', 'content.json');
const publicDir = path.join(__dirname, 'public');

let adminToken = null;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

const readContent = () => JSON.parse(fs.readFileSync(contentPath, 'utf-8'));
const writeContent = (payload) => fs.writeFileSync(contentPath, JSON.stringify(payload, null, 2), 'utf-8');

const withTmdb = (url) => `${url}${url.includes('?') ? '&' : '?'}api_key=${TMDB_API_KEY}`;

async function fetchTmdb(url) {
  if (!TMDB_API_KEY) {
    return {
      results: [
        {
          id: 550,
          title: 'Demo Mode: Add TMDB_API_KEY',
          name: 'Demo Mode: Add TMDB_API_KEY',
          overview: 'Set TMDB_API_KEY in your environment to fetch live global movie/series metadata.',
          poster_path: null,
          backdrop_path: null,
          vote_average: 8.8,
          release_date: '1999-10-15'
        }
      ]
    };
  }

  const response = await fetch(withTmdb(url));
  if (!response.ok) {
    throw new Error(`TMDB request failed: ${response.status}`);
  }
  return response.json();
}

function sendJson(res, code, payload) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function requireAdmin(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  return Boolean(token && token === adminToken);
}

function serveStatic(reqPath, res) {
  const normalized = reqPath === '/' ? '/index.html' : reqPath;
  const filePath = path.normalize(path.join(publicDir, normalized));

  if (!filePath.startsWith(publicDir)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendJson(res, 404, { error: 'Not found' });
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const reqPath = parsedUrl.pathname;

  try {
    if (req.method === 'GET' && reqPath === '/api/content') {
      return sendJson(res, 200, readContent());
    }

    if (req.method === 'GET' && reqPath === '/api/discover') {
      const type = parsedUrl.searchParams.get('type') === 'tv' ? 'tv' : 'movie';
      const page = Number(parsedUrl.searchParams.get('page') || 1);
      const data = await fetchTmdb(`${TMDB_BASE}/discover/${type}?language=en-US&page=${page}&sort_by=popularity.desc`);
      return sendJson(res, 200, data);
    }

    if (req.method === 'GET' && reqPath === '/api/search') {
      const query = encodeURIComponent(parsedUrl.searchParams.get('q') || '');
      if (!query) return sendJson(res, 200, { results: [] });
      const data = await fetchTmdb(`${TMDB_BASE}/search/multi?language=en-US&query=${query}&include_adult=false`);
      return sendJson(res, 200, data);
    }

    if (req.method === 'POST' && reqPath === '/api/admin/login') {
      const body = await parseBody(req);
      if (body.password !== ADMIN_PASSWORD) {
        return sendJson(res, 401, { error: 'Invalid admin password.' });
      }
      adminToken = crypto.randomBytes(24).toString('hex');
      return sendJson(res, 200, { token: adminToken });
    }

    if (req.method === 'PUT' && reqPath === '/api/admin/content') {
      if (!requireAdmin(req)) {
        return sendJson(res, 401, { error: 'Unauthorized admin action.' });
      }
      const body = await parseBody(req);
      if (!body || typeof body !== 'object') {
        return sendJson(res, 400, { error: 'Invalid content payload.' });
      }
      writeContent(body);
      return sendJson(res, 200, { status: 'saved' });
    }

    serveStatic(reqPath, res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`CineBloom OTT running on http://localhost:${PORT}`);
});

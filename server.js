import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_PREFIXES = [
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/vercel.json',
  '/supabase',
  '/android-app',
  '/node_modules',
  '/.git'
];

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`))) {
    return res.status(404).end();
  }
  if (reqPath === '/' || reqPath === '/index.html' || reqPath === '/projet.html' || reqPath === '/sw.js' || reqPath === '/config.js') {
    res.setHeader('Cache-Control', 'no-cache');
  }
  next();
});

// Mirror vercel.json rewrite for shared project pages
app.get('/p/:slug', (_req, res) => {
  res.sendFile(path.join(__dirname, 'projet.html'));
});

app.use(express.static(__dirname, {
  index: 'index.html',
  dotfiles: 'ignore'
}));

app.listen(PORT, HOST, () => {
  console.log(`Tirelire server running at http://${HOST}:${PORT}`);
});

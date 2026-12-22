const express = require('express');
const path = require('path');

const app = express();
const PAGES = path.join(__dirname, 'html');

// Only public assets are served, not server.js, package.json or node_modules.
for (const folder of ['css', 'js', 'img']) {
  app.use(`/${folder}`, express.static(path.join(__dirname, folder)));
}

app.get('/', (req, res) => res.redirect('/home'));

// Old-style links such as /detail.html?productId=1 keep their query string.
app.get('/:page.html', (req, res) => {
  const { search } = new URL(req.originalUrl, 'http://placeholder.invalid');
  res.redirect(`/${encodeURIComponent(req.params.page)}${search}`);
});

// Clean URLs: /search serves html/search.html
app.get('/:page', (req, res, next) => {
  if (!/^[\w-]+$/.test(req.params.page)) return next();
  res.sendFile(`${req.params.page}.html`, { root: PAGES }, (err) => {
    if (err) next();
  });
});

app.use((req, res) => {
  res.status(404).sendFile('404.html', { root: PAGES });
});

if (require.main === module) {
  // The project-root .env is optional and never overrides real environment variables.
  try {
    process.loadEnvFile(path.join(__dirname, '..', '.env'));
  } catch {}
  const PORT = Number(process.env.FRONTEND_PORT) || 3000;
  app.listen(PORT, () => {
    console.log(`Frontend server running at http://localhost:${PORT}`);
  });
}

module.exports = app;

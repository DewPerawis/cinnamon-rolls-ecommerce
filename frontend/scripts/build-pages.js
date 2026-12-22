// Builds the static demo for GitHub Pages into dist-pages/ at the project root.
// The pages in html/ stay as they are for the Express frontend; only the copies are rewritten:
// links become relative files, and the in-browser demo API is loaded before app.js.
const fs = require('node:fs');
const path = require('node:path');

const FRONTEND = path.join(__dirname, '..');
const DEFAULT_OUTPUT = path.join(FRONTEND, '..', 'dist-pages');

const APP_SCRIPT = '<script src="./js/app.js"></script>';
const DEMO_SCRIPTS = '<script>window.DEMO_MODE = true;</script><script src="./js/demo-api.js"></script>';

const INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="refresh" content="0; url=./home.html">
    <title>Cinnamon Rolls Co.</title>
</head>
<body>
    <p><a href="./home.html">Open the Cinnamon Rolls Co. demo</a></p>
</body>
</html>
`;

/** Rewrites one page. `pages` holds the names of all pages, so a link to a missing page stops the build. */
function convertPage(html, pages) {
  return html
    .replace(/\b(href|src)="(?:\.\.)?\/(css|img|js)\//g, '$1="./$2/')
    .replace(/\bhref="\/([\w-]*)(\?[^"]*)?"/g, (match, page, query = '') => {
      if (!pages.has(page)) throw new Error(`Link to an unknown page: ${match}`);
      return `href="./${page}.html${query}"`;
    })
    .replace(APP_SCRIPT, `${DEMO_SCRIPTS}\n    ${APP_SCRIPT}`);
}

/** Replaces `output` with a fresh build. */
function buildPages(output = DEFAULT_OUTPUT) {
  fs.rmSync(output, { recursive: true, force: true });
  for (const folder of ['css', 'img', 'js']) {
    fs.cpSync(path.join(FRONTEND, folder), path.join(output, folder), { recursive: true });
  }

  const files = fs.readdirSync(path.join(FRONTEND, 'html')).filter((file) => file.endsWith('.html'));
  const pages = new Set(files.map((file) => path.basename(file, '.html')));
  for (const file of files) {
    const html = fs.readFileSync(path.join(FRONTEND, 'html', file), 'utf8');
    fs.writeFileSync(path.join(output, file), convertPage(html, pages));
  }

  fs.writeFileSync(path.join(output, 'index.html'), INDEX_HTML);
  fs.writeFileSync(path.join(output, '.nojekyll'), ''); // serve the files as they are, without Jekyll
  return files.length + 1;
}

if (require.main === module) {
  console.log(`Built ${buildPages()} pages in ${DEFAULT_OUTPUT}`);
}

module.exports = { buildPages };

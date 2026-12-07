// Dokumentace v Markdownu (docs/*.md): server ji převede na HTML stránku knihovnou marked,
// aby se v prohlížeči neukazovala jako holý text.

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const VZHLED = `
  body { font-family: system-ui, sans-serif; max-width: 900px; margin: 20px auto; padding: 0 16px; line-height: 1.5; color: #222; }
  table { border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #ccc; padding: 4px 8px; text-align: left; }
  code { background: #f2f2f2; padding: 1px 4px; border-radius: 4px; }
  pre { background: #f2f2f2; padding: 12px; border-radius: 6px; overflow-x: auto; }
  pre code { padding: 0; }
`;

// Middleware pro složku s dokumentací: na adresu …/neco.md vrátí hotovou stránku.
// Ostatní soubory (třeba openapi.yaml) pustí dál na express.static.
function markdownJakoStranka(slozka) {
  return (req, res, next) => {
    const soubor = path.basename(req.path); // jen soubory přímo ve složce, žádné ../
    if (req.method !== 'GET' || !soubor.endsWith('.md')) return next();

    fs.readFile(path.join(slozka, soubor), 'utf8', (err, text) => {
      if (err) return next(); // soubor neexistuje → obyčejná 404
      res.send(`<!DOCTYPE html>
<html lang="cs">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${soubor}</title>
  <style>${VZHLED}</style>
</head>
<body>
  <nav><a href="/">← Zpět do aplikace</a></nav>
${marked.parse(text)}
</body>
</html>`);
    });
  };
}

module.exports = { markdownJakoStranka };

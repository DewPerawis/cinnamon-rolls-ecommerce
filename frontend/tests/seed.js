const fs = require('node:fs');
const path = require('node:path');

/** Reads the INSERT statements of database/init.sql as { table: [row, ...] }. */
module.exports = function readSeed() {
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'init.sql'), 'utf8');
  const tables = {};
  for (const [, table, columnList, values] of sql.matchAll(/^INSERT (?:IGNORE )?INTO (\w+) \(([^)]*)\) VALUES\s*((?:'[^']*'|[^';])*);/gm)) {
    const columns = columnList.split(',').map((column) => column.trim());
    const cells = [...values.matchAll(/'([^']*)'|(\d+)/g)].map(([, text, number]) => text ?? Number(number));
    tables[table] = [];
    for (let i = 0; i < cells.length; i += columns.length) {
      tables[table].push(Object.fromEntries(columns.map((column, c) => [column, cells[i + c]])));
    }
  }
  return tables;
};

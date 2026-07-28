const base = require('@compagnon-meca/config-eslint');
const importOrder = require('@compagnon-meca/config-eslint/import-order');

module.exports = [...base, ...importOrder];

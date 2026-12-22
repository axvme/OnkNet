const { Pool } = require('pg');
module.exports = { createDb: (url) => new Pool({ connectionString: url }) };

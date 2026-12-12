const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error('缺少环境变量 ' + name);
  return value;
}

module.exports = { required };

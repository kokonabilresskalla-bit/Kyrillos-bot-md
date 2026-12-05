'use strict';

const fs = require('fs');
const path = require('path');
const log = require('../logger');

const commands = new Map();

for (const file of fs.readdirSync(__dirname)) {
  if (!file.endsWith('.js') || file === 'index.js') continue;
  const loaded = require(path.join(__dirname, file));
  if (!loaded || typeof loaded.name !== 'string' || typeof loaded.execute !== 'function') {
    log.warn(`skipping ${file}: it does not export a name and an execute function`);
    continue;
  }
  commands.set(loaded.name.toLowerCase(), loaded);
  for (const alias of loaded.aliases || []) {
    commands.set(String(alias).toLowerCase(), loaded);
  }
}

function list() {
  return [...new Set(commands.values())].sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { commands, list };

'use strict';

const crypto = require('crypto');
const path = require('path');
const { loadEnvFile } = require('./load-env');

loadEnvFile();

function readString(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim();
}

function readBool(name, fallback) {
  const value = readString(name, null);
  if (value === null) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function readInt(name, fallback) {
  const value = parseInt(readString(name, ''), 10);
  return Number.isFinite(value) ? value : fallback;
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

function readList(name) {
  return readString(name, '')
    .split(',')
    .map((entry) => digits(entry))
    .filter(Boolean);
}

const ownerNumber = digits(readString('OWNER_NUMBER', ''));
const allowedNumbers = readList('ALLOWED_NUMBERS');
const adminPassword = readString('ADMIN_PASSWORD', '');

const config = {
  botName: readString('BOT_NAME', 'KYRILLOS-MD'),
  ownerName: readString('OWNER_NAME', 'Kyrillos'),
  ownerNumber,
  // Commands are answered only from these numbers. Default: the owner alone.
  allowedNumbers: allowedNumbers.length ? allowedNumbers : ownerNumber ? [ownerNumber] : [],
  allowAnyNumber: readBool('ALLOW_ANY_NUMBER', false),
  sessionDir: path.resolve(__dirname, readString('SESSION_DIR', 'sessions')),
  port: readInt('PORT', 3000),
  adminUser: readString('ADMIN_USER', 'admin'),
  adminPassword: adminPassword || crypto.randomBytes(12).toString('base64url'),
  adminPasswordWasGenerated: !adminPassword,
  pairMaxAttempts: readInt('PAIR_MAX_ATTEMPTS', 3),
  pairWindowMinutes: readInt('PAIR_WINDOW_MINUTES', 15),
  openrouterApiKey: readString('OPENROUTER_API_KEY', ''),
  aiModel: readString('AI_MODEL', 'meta-llama/llama-3.3-70b-instruct:free'),
  commandPrefix: readString('COMMAND_PREFIX', '.'),
  logLevel: readString('LOG_LEVEL', 'info'),
  startedAt: Date.now(),
};

module.exports = config;

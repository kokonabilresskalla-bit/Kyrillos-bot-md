'use strict';

const config = require('./config');

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };
const threshold = LEVELS[config.logLevel] || LEVELS.info;

// Phone numbers and tokens never reach the log in full.
function maskNumber(value) {
  const plain = String(value || '').replace(/\D/g, '');
  if (plain.length < 6) return '***';
  return `+${plain.slice(0, 2)}${'*'.repeat(Math.max(3, plain.length - 4))}${plain.slice(-2)}`;
}

function redact(text) {
  return String(text)
    // phone numbers / long digit runs
    .replace(/\d{8,16}/g, (match) => maskNumber(match))
    // WhatsApp JIDs such as 201234567890:12@s.whatsapp.net
    .replace(/(\d{8,16})(?::\d+)?@(s\.whatsapp\.net|g\.us|c\.us)/g, (_m, num, host) => `${maskNumber(num)}@${host}`)
    // long opaque tokens (session keys, API keys, base64 blobs)
    .replace(/[A-Za-z0-9+/=_-]{40,}/g, '[redacted-token]');
}

function write(level, args) {
  if (LEVELS[level] < threshold) return;
  const line = args
    .map((arg) => {
      if (arg instanceof Error) return arg.stack || arg.message;
      if (typeof arg === 'string') return arg;
      try {
        return JSON.stringify(arg);
      } catch (err) {
        return String(arg);
      }
    })
    .join(' ');
  const stamp = new Date().toISOString();
  const stream = level === 'error' || level === 'warn' ? process.stderr : process.stdout;
  stream.write(`[${stamp}] ${level.toUpperCase()} ${redact(line)}\n`);
}

module.exports = {
  maskNumber,
  redact,
  debug: (...args) => write('debug', args),
  info: (...args) => write('info', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args),
};

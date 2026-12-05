'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');

const config = require('./config');
const log = require('./logger');
const { createRateLimiter } = require('./rate-limit');
const session = require('./session');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', false);
app.use(express.json({ limit: '16kb' }));

// One token per process, embedded in the dashboard and required on every
// state-changing request. It is what stops another website from firing the
// pairing or reset endpoints from a browser that is already logged in.
const csrfToken = crypto.randomBytes(32).toString('hex');

// Session cookie: an HMAC of a per-process secret, httpOnly, SameSite=Strict.
// Restarting the bot logs every browser out, which is fine for a single owner.
const cookieSecret = crypto.randomBytes(32);
const SESSION_COOKIE = 'kmd_session';
const SESSION_COOKIE_VALUE = crypto.createHmac('sha256', cookieSecret).update('portal').digest('hex');
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const loginLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 5 });
const pairLimiter = createRateLimiter({
  windowMs: config.pairWindowMinutes * 60_000,
  max: config.pairMaxAttempts,
});
let lastPairRequestAt = 0;

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) {
    crypto.timingSafeEqual(left, left);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) {
      try {
        return decodeURIComponent(trimmed.slice(eq + 1));
      } catch (err) {
        return null;
      }
    }
  }
  return null;
}

function isLoggedIn(req) {
  const value = readCookie(req, SESSION_COOKIE);
  return Boolean(value) && safeEqual(value, SESSION_COOKIE_VALUE);
}

function setSessionCookie(res) {
  res.cookie(SESSION_COOKIE, SESSION_COOKIE_VALUE, {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });
}

function securityHeaders(res, nonce) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      `script-src 'nonce-${nonce}'`,
      "connect-src 'self'",
      "img-src 'self' data:",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  );
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  // Request log without query strings: a number typed into the portal must not
  // end up in a log file.
  const started = Date.now();
  res.on('finish', () => {
    log.debug(`${req.method} ${req.path} -> ${res.statusCode} (${Date.now() - started}ms)`);
  });
  next();
});

function renderPage(file, res, replacements) {
  const nonce = crypto.randomBytes(16).toString('base64');
  securityHeaders(res, nonce);
  let page = fs.readFileSync(path.join(__dirname, 'public', file), 'utf8');
  const values = { '{{BOT_NAME}}': config.botName, '{{NONCE}}': nonce, ...replacements };
  for (const [token, value] of Object.entries(values)) {
    page = page.split(token).join(String(value));
  }
  res.type('html').send(page);
}

function requireLogin(req, res, next) {
  if (isLoggedIn(req)) return next();
  res.status(401).json({ error: 'Not logged in.' });
}

function requireCsrf(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Send JSON.' });
  }
  if (!safeEqual(req.get('x-csrf-token') || '', csrfToken)) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token. Reload the page.' });
  }
  next();
}

// The logo is the only static asset the portal needs, and it is not secret.
app.get('/logo.png', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.type('png').sendFile(path.join(__dirname, 'assets', 'logo.png'));
});

// Unauthenticated, and it says nothing about the account.
app.get('/healthz', (req, res) => {
  res.type('text/plain').send('ok');
});

app.get('/', (req, res) => {
  if (!isLoggedIn(req)) {
    return renderPage('login.html', res, {});
  }
  renderPage('index.html', res, {
    '{{CSRF}}': csrfToken,
    '{{OWNER}}': config.ownerNumber ? log.maskNumber(config.ownerNumber) : 'not set',
  });
});

app.post('/api/login', (req, res) => {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Send JSON.' });
  }
  const limit = loginLimiter.check(req.ip);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    return res.status(429).json({ error: 'Too many attempts. Wait 15 minutes.' });
  }

  const password = String(req.body?.password || '');
  if (!password || !safeEqual(password, config.adminPassword)) {
    log.warn('failed portal login attempt');
    return res.status(401).json({ error: 'Wrong password.' });
  }

  setSessionCookie(res);
  log.info('portal login succeeded');
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/status', requireLogin, (req, res) => {
  securityHeaders(res, crypto.randomBytes(16).toString('base64'));
  res.json(session.publicStatus());
});

app.post('/api/pair', requireLogin, requireCsrf, async (req, res) => {
  const limit = pairLimiter.check(req.ip);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    return res.status(429).json({ error: `Too many attempts. Wait ${Math.ceil(limit.retryAfterSeconds / 60)} min.` });
  }

  const now = Date.now();
  if (now - lastPairRequestAt < 5000) {
    return res.status(429).json({ error: 'Wait a few seconds between attempts.' });
  }
  lastPairRequestAt = now;

  const number = String(req.body?.number || '').replace(/\D/g, '');
  if (!number) {
    return res.status(400).json({ error: 'Enter your WhatsApp number.' });
  }

  try {
    const code = await session.requestPairingCode(number);
    res.json({
      code,
      hint: 'On your phone: WhatsApp > Settings > Linked devices > Link a device > Link with phone number, then type this code.',
    });
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) log.error('pairing failed:', err);
    res.status(status).json({ error: err.message || 'Pairing failed.' });
  }
});

app.post('/api/reset', requireLogin, requireCsrf, (req, res) => {
  if (req.body?.confirm !== 'RESET') {
    return res.status(400).json({ error: 'Send {"confirm":"RESET"} to confirm.' });
  }
  try {
    session.wipeSession();
    log.warn('stored WhatsApp session was deleted from the portal');
    res.json({ ok: true });
  } catch (err) {
    log.error('reset failed:', err);
    res.status(500).json({ error: 'Could not delete the session folder.' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.use((err, req, res, _next) => {
  log.error('unhandled request error:', err);
  res.status(500).json({ error: 'Server error.' });
});

const server = app.listen(config.port, () => {
  log.info(`${config.botName} portal on http://localhost:${config.port}`);
  if (config.adminPasswordWasGenerated) {
    // Printed once, straight to the console, and only because it was generated
    // here: the redacting logger would mangle it.
    process.stdout.write(
      [
        '',
        '  ADMIN_PASSWORD was not set, so one was generated for this run:',
        `    password: ${config.adminPassword}`,
        '  Put it in .env as ADMIN_PASSWORD, otherwise it changes on every restart.',
        '',
      ].join('\n'),
    );
  }
  if (!config.ownerNumber) {
    log.warn('OWNER_NUMBER is not set in .env, so pairing is disabled.');
  }
  session.resume().catch((err) => log.error('could not resume the session:', err));
});

function shutdown(signal) {
  log.info(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

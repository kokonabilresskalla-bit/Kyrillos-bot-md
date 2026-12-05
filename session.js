'use strict';

const fs = require('fs');
const path = require('path');
const pino = require('pino');
const NodeCache = require('node-cache');
const baileys = require('@whiskeysockets/baileys');

const config = require('./config');
const log = require('./logger');
const { commands, list: listCommands } = require('./commands');

const makeWASocket = baileys.default || baileys.makeWASocket;
const {
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
  delay,
  Browsers,
} = baileys;

const CREDS_FILE = path.join(config.sessionDir, 'creds.json');
const MAX_RECONNECT_ATTEMPTS = 6;

const state = {
  status: 'idle', // idle | pairing | connecting | open | reconnecting | logged_out | error
  number: null,
  since: null,
  lastError: null,
  reconnectAttempts: 0,
  pairingInFlight: false,
  sock: null,
  clearSession: null,
};

function hasStoredSession() {
  return fs.existsSync(CREDS_FILE);
}

function isAllowedSender(number) {
  const plain = String(number || '').replace(/\D/g, '');
  if (!plain) return false;
  return config.allowedNumbers.includes(plain);
}

function ownerJid() {
  return config.ownerNumber ? `${config.ownerNumber}@s.whatsapp.net` : null;
}

function publicStatus() {
  return {
    botName: config.botName,
    owner: config.ownerNumber ? log.maskNumber(config.ownerNumber) : null,
    status: state.status,
    number: state.number ? log.maskNumber(state.number) : null,
    since: state.since,
    hasSession: hasStoredSession(),
    lastError: state.lastError,
    uptimeSeconds: Math.floor((Date.now() - config.startedAt) / 1000),
    pairingAllowedNumbers: config.allowAnyNumber
      ? 'any'
      : config.ownerNumber
        ? log.maskNumber(config.ownerNumber)
        : 'none (OWNER_NUMBER is not set)',
  };
}

function formatPairingCode(raw) {
  const plain = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!plain) return '';
  return plain.length === 8 ? `${plain.slice(0, 4)}-${plain.slice(4)}` : plain;
}

function extractText(message) {
  if (!message) return '';
  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    ''
  );
}

async function handleMessage(sock, msg) {
  const text = extractText(msg.message);
  if (!text.startsWith(config.commandPrefix)) return;

  const senderJid = msg.key.remoteJid || '';
  const senderNumber = String(senderJid).split('@')[0].split(':')[0];

  // Only the owner (and any number explicitly allowed in .env) can drive the bot.
  // Without this, anyone who messages the linked number can run commands on it.
  const fromMe = Boolean(msg.key.fromMe);
  if (!fromMe && !isAllowedSender(senderNumber)) {
    log.debug('ignoring command from a number that is not allowed');
    return;
  }

  const body = text.slice(config.commandPrefix.length).trim();
  if (!body) return;

  const [rawName, ...args] = body.split(/\s+/);
  const name = rawName.toLowerCase();
  const command = commands.get(name);
  if (!command) return;

  const ctx = {
    sock,
    msg,
    args,
    text: body,
    sender: senderJid,
    isOwner: fromMe || isAllowedSender(senderNumber),
    botName: config.botName,
    commandList: listCommands(),
    ownerName: config.ownerName,
    uptimeSeconds: Math.floor((Date.now() - config.startedAt) / 1000),
    reply: (replyText) => sock.sendMessage(senderJid, { text: String(replyText) }, { quoted: msg }),
  };

  try {
    await command.execute(ctx);
  } catch (err) {
    log.error('command failed:', err);
    try {
      await ctx.reply('That command failed. Check the server log.');
    } catch (sendErr) {
      /* ignore */
    }
  }
}

function scheduleReconnect() {
  if (state.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    state.status = 'error';
    state.lastError = 'Gave up reconnecting. Restart the bot or pair again.';
    log.error('reconnect attempts exhausted');
    return;
  }
  state.reconnectAttempts += 1;
  const waitMs = Math.min(5000 * 2 ** (state.reconnectAttempts - 1), 60_000);
  state.status = 'reconnecting';
  log.info(`reconnecting in ${Math.round(waitMs / 1000)}s (attempt ${state.reconnectAttempts})`);
  setTimeout(() => {
    connect().catch((err) => log.error('reconnect failed:', err));
  }, waitMs).unref?.();
}

async function connect(options = {}) {
  if (state.sock && ['open', 'connecting', 'pairing'].includes(state.status)) return state.sock;

  fs.mkdirSync(config.sessionDir, { recursive: true, mode: 0o700 });
  const { state: authState, saveCreds } = await useMultiFileAuthState(config.sessionDir);
  const logger = pino({ level: 'silent' });
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: {
      creds: authState.creds,
      keys: makeCacheableSignalKeyStore(authState.keys, logger),
    },
    logger,
    printQRInTerminal: false,
    browser: Browsers.ubuntu('Chrome'),
    msgRetryCounterCache: new NodeCache(),
    syncFullHistory: false,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false,
  });

  state.sock = sock;
  state.status = options.pairing ? 'pairing' : 'connecting';
  state.number = options.number || state.number;
  state.since = Date.now();

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
      state.status = 'open';
      state.reconnectAttempts = 0;
      state.lastError = null;
      log.info('WhatsApp session is open');
      sendWelcome(sock).catch((err) => log.warn('welcome message failed:', err.message));
      return;
    }

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      state.sock = null;
      const loggedOut = code === DisconnectReason.loggedOut || code === 401 || code === 403;

      if (loggedOut) {
        state.status = 'logged_out';
        state.lastError = 'This WhatsApp session was unlinked from the phone. Pair again.';
        log.warn('session was logged out; stored credentials cleared');
        wipeSession();
        return;
      }
      scheduleReconnect();
    }
  });

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      handleMessage(sock, msg).catch((err) => log.error('message handler failed:', err));
    }
  });

  return sock;
}

async function sendWelcome(sock) {
  const jid = ownerJid();
  if (!jid) return;
  const text =
    `*${config.botName} is connected.*\n\n` +
    `Your bot is running on your own machine. Type *${config.commandPrefix}menu* for the commands.\n` +
    `Only your number can use it. To unlink, open WhatsApp > Linked devices and remove this device.`;
  await sock.sendMessage(jid, { text });
}

async function requestPairingCode(number) {
  const plain = String(number || '').replace(/\D/g, '');
  if (plain.length < 8 || plain.length > 15) {
    const err = new Error('Enter the number in international format, digits only.');
    err.status = 400;
    throw err;
  }
  if (!config.allowAnyNumber) {
    if (!config.ownerNumber) {
      const err = new Error('OWNER_NUMBER is not set in .env, so pairing is disabled.');
      err.status = 400;
      throw err;
    }
    if (plain !== config.ownerNumber) {
      const err = new Error('This bot only pairs its owner number (OWNER_NUMBER in .env).');
      err.status = 403;
      throw err;
    }
  }
  if (state.pairingInFlight) {
    const err = new Error('A pairing request is already running. Wait a few seconds.');
    err.status = 429;
    throw err;
  }

  state.pairingInFlight = true;
  try {
    if (hasStoredSession()) {
      const err = new Error('A session already exists. Disconnect it first if you want to pair again.');
      err.status = 409;
      throw err;
    }

    const sock = await connect({ pairing: true, number: plain });
    if (sock.authState.creds.registered) {
      const err = new Error('This session is already linked.');
      err.status = 409;
      throw err;
    }

    await delay(2000);
    const code = await Promise.race([
      sock.requestPairingCode(plain),
      new Promise((_resolve, reject) => setTimeout(() => reject(new Error('The pairing request timed out. Try again.')), 20_000)),
    ]);

    state.status = 'pairing';
    log.info('pairing code issued for the owner number');
    return formatPairingCode(code);
  } catch (err) {
    // A failed attempt must not leave a half-built socket running.
    if (state.sock) {
      try {
        state.sock.end?.(new Error('pairing failed'));
      } catch (closeErr) {
        /* ignore */
      }
      state.sock = null;
    }
    if (state.status === 'pairing') state.status = 'idle';
    state.lastError = err.message;
    throw err;
  } finally {
    state.pairingInFlight = false;
  }
}

function wipeSession() {
  try {
    if (state.sock) {
      try {
        state.sock.end?.(new Error('session reset'));
      } catch (err) {
        /* ignore */
      }
      state.sock = null;
    }
    fs.rmSync(config.sessionDir, { recursive: true, force: true });
    fs.mkdirSync(config.sessionDir, { recursive: true, mode: 0o700 });
    state.status = 'idle';
    state.number = null;
    state.since = null;
    state.reconnectAttempts = 0;
    state.lastError = null;
  } catch (err) {
    log.error('failed to clear the session folder:', err);
    throw err;
  }
}

async function resume() {
  if (!hasStoredSession()) {
    state.status = 'idle';
    return;
  }
  log.info('stored session found, connecting');
  try {
    await connect();
  } catch (err) {
    state.status = 'error';
    state.lastError = err.message;
    log.error('could not resume the stored session:', err);
  }
}

module.exports = {
  publicStatus,
  requestPairingCode,
  resume,
  wipeSession,
  hasStoredSession,
  formatPairingCode,
  isAllowedSender,
};

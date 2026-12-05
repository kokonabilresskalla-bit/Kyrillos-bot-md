# KYRILLOS-MD

<img src="assets/logo.svg" width="110" alt="KYRILLOS-MD logo" />

A WhatsApp bot that runs on your own machine, with a pairing portal that is locked down.
It is a single-owner bot: only your number can pair, and the session stays on your disk.

Public pairing services let anyone who opens the site pair a number, and one open route can
wipe every stored session. This version is not that. Only your number can pair, only your
number can use the commands, and the session lives on your disk, not in someone else's
database.

---

## Requirements

- Node.js 18 or newer (`node -v`)
- Your phone with WhatsApp on it
- About 5 minutes

## Run it

```bash
# 1. install dependencies
npm install

# 2. create your settings file
cp .env.example .env

# 3. open .env and set at least these two lines
#    OWNER_NUMBER=201234567890      (your number, international format, digits only)
#    ADMIN_PASSWORD=some-long-random-password

# 4. start the bot
npm start
```

You should see:

```
INFO KYRILLOS-MD portal on http://localhost:3000
```

If you did not set `ADMIN_PASSWORD`, the server prints a generated one once at startup.
It changes on every restart, so put it in `.env` if you want it to stay the same.

## Link your WhatsApp

1. Open `http://localhost:3000` in a browser and sign in with `ADMIN_PASSWORD` from `.env`.
2. Type your number (international format, digits only) and press **GENERATE PAIRING CODE**.
3. On your phone: **WhatsApp > Settings > Linked devices > Link a device > Link with phone number**,
   then type the 8-digit code shown on the page.
4. The bot sends you a "connected" message. Send `.menu` to it.

To unlink: press **DISCONNECT / DELETE SESSION** on the portal, then remove the device in
WhatsApp under **Linked devices**.

## Commands

| Command | What it does |
| --- | --- |
| `.menu` | list the commands |
| `.alive` | check that the bot is running, with uptime |
| `.ping` | check that it answers |
| `.owner` | show the owner (masked number) |
| `.ai <question>` | ask an AI, needs `OPENROUTER_API_KEY` in `.env` |

Commands only work for `OWNER_NUMBER` and any number you add to `ALLOWED_NUMBERS`.
Everyone else is ignored, silently.

## What was fixed compared with the original

| Original | Here |
| --- | --- |
| A live MongoDB connection string with a username and password committed in `config.js` | No database at all. Session files stay in `./sessions` on your machine. Every setting comes from `.env`, which is git-ignored. |
| `GET /reset` with no login wiped the entire sessions collection for every user | `POST /api/reset` requires login, a CSRF token and an explicit `{"confirm":"RESET"}` body, and deletes only your own local session folder |
| `GET /pair?num=...` with no login, no limit, no CSRF | `POST /api/pair` requires a signed-in session, a CSRF token, JSON, a per-IP rate limit and a 5-second cooldown. Login itself is rate limited to 5 attempts per 15 minutes. |
| Any number could be paired, and anyone who messaged the bot could run commands on it | Pairing is restricted to `OWNER_NUMBER` unless you set `ALLOW_ANY_NUMBER=true`; commands are answered only from allowed numbers |
| Every stored session was reloaded and started on boot, for all users | One session, started only if it belongs to this installation |
| Phone numbers, JIDs and tokens printed to the console | A redacting logger masks numbers, JIDs and long tokens |
| No route returned credentials, but `/reset` destroyed them | No route returns credentials at all, and status only shows a masked number |
| `commands/menu.js` used `export default` in a CommonJS project, so `require()` crashed the process on boot | Every command is plain CommonJS and is syntax-checked by `npm run check` |
| The AI persona was told to pretend to be a real girl and never admit being an AI | The AI says it is an AI and answers in the language you write in |
| Portal HTML was a template string inside `index.js` | `public/index.html`, with a strict Content-Security-Policy and a per-request nonce |

## What this still cannot protect you from

Be clear about this before you link a number.

- **It is an unofficial client.** It talks to WhatsApp through Baileys, which is not made or
  supported by WhatsApp. Using it can get the number **banned**, permanently. Use a number
  you can afford to lose, not the one tied to your bank, family and work.
- **A linked device is full access.** Once paired, this process holds the session keys and can
  read and send messages as you, exactly like WhatsApp Web. If the machine is compromised,
  so is your WhatsApp. Keep the machine patched, and remove the device in WhatsApp when you
  are done.
- **Localhost only, by default.** Do not expose this portal to the internet as-is. It logs in
  with a single password sent over plain HTTP. If you host it on a server, put HTTPS and a real
  reverse proxy (Caddy, nginx) in front, or reach it through a private tunnel.
- **`sessions/` is the crown jewel.** It holds the WhatsApp credentials. It is git-ignored
  and created with mode 0700, but anyone with read access to that folder on your disk owns
  your WhatsApp. Never upload it, never commit it, never paste it into a chat.
- **`.env` holds your portal password and your OpenRouter key.** Same rule.
- **Rate limiting is in-memory.** It resets when the process restarts, and it is per process,
  not per cluster.
- **It is not a platform.** One bot, one number, one machine. No multi-user isolation, because
  there are no other users.

## Put it on GitHub

`.env`, `sessions/` and `node_modules/` are already in `.gitignore`, so they cannot be committed
by accident. Create an empty **private** repository named `KYRILLOS-MD` on GitHub first (no README,
no licence file), then:

```bash
git init
git add .
git commit -m "KYRILLOS-MD: rebrand and security fixes"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/KYRILLOS-MD.git
git push -u origin main
```

Before your first commit, run `git status` once and read the list. You should see no `.env`, no
`sessions/`, no `node_modules/`.

## Files

```
index.js            the portal: auth, CSRF, rate limiting, routes
session.js          the WhatsApp socket: pairing, reconnect, message routing
config.js           every setting, read from .env
logger.js           redacting logger
rate-limit.js       in-memory limiter
load-env.js         tiny .env reader (no dependency)
commands/           one file per command; drop a new file in to add one
public/login.html   the sign-in page
public/index.html   the dashboard: pairing code, session state, sign out
assets/logo.svg     the logo (vector)
assets/logo.png     the logo (512x512, sent with the menu, usable as the WhatsApp avatar)
.env.example        copy to .env and fill in
```

## Licence

ISC. See `LICENSE`.

Not affiliated with WhatsApp or Meta.

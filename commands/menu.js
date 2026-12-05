'use strict';

const fs = require('fs');
const path = require('path');

const LOGO = path.join(__dirname, '..', 'assets', 'logo.png');

module.exports = {
  name: 'menu',
  aliases: ['help', 'commands'],
  description: 'List the available commands',
  async execute(ctx) {
    const rows = (ctx.commandList || []).map((cmd) => `.${cmd.name} - ${cmd.description || 'no description'}`);
    const caption = [
      `*${ctx.botName} - commands*`,
      '',
      ...rows,
      '',
      'Only your own number can use these.',
    ].join('\n');

    // The logo travels with the menu, from the repo, not from an outside image host.
    try {
      if (fs.existsSync(LOGO)) {
        await ctx.sock.sendMessage(ctx.sender, { image: fs.readFileSync(LOGO), caption }, { quoted: ctx.msg });
        return;
      }
    } catch (err) {
      /* fall back to plain text */
    }
    await ctx.reply(caption);
  },
};

'use strict';

module.exports = {
  name: 'alive',
  description: 'Check that the bot is running',
  async execute(ctx) {
    const minutes = Math.floor(ctx.uptimeSeconds / 60);
    await ctx.reply(`*${ctx.botName} is alive.*\nUptime: ${minutes} min\nPrefix: .`);
  },
};

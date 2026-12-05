'use strict';

module.exports = {
  name: 'ping',
  description: 'Check that the bot answers',
  async execute(ctx) {
    const started = Date.now();
    await ctx.reply(`pong (${Date.now() - started} ms)`);
  },
};

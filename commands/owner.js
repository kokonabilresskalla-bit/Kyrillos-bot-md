'use strict';

const config = require('../config');
const log = require('../logger');

module.exports = {
  name: 'owner',
  aliases: ['whoami'],
  description: 'Show who owns this bot',
  async execute(ctx) {
    const number = config.ownerNumber ? log.maskNumber(config.ownerNumber) : 'not set';
    await ctx.reply(`*${ctx.botName}*\nOwner: ${config.ownerName}\nNumber: ${number}`);
  },
};

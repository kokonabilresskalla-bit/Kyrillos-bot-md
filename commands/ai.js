'use strict';

const config = require('../config');
const log = require('../logger');

const history = new Map();
const MAX_TURNS = 6;

const SYSTEM_PROMPT =
  `You are the assistant built into ${config.botName}, a WhatsApp bot owned by ${config.ownerName}. ` +
  'You are an AI and you say so plainly if asked. Answer in the language the person writes in ' +
  '(Egyptian Arabic if they write Arabic). Be short, direct and useful: 1-3 sentences unless the ' +
  'question really needs detail. Never pretend to be a human.';

const MODELS = [
  config.aiModel,
  'meta-llama/llama-3.1-8b-instruct:free',
  'mistralai/mistral-7b-instruct:free',
].filter(Boolean);

async function ask(messages) {
  for (const model of MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.openrouterApiKey}`,
          'X-Title': config.botName,
        },
        body: JSON.stringify({ model, messages, temperature: 0.6 }),
        signal: controller.signal,
      });
      if (!response.ok) continue;
      const data = await response.json();
      const answer = data.choices?.[0]?.message?.content;
      if (answer) return answer.trim();
    } catch (err) {
      log.debug('ai request failed for one model, trying the next');
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

module.exports = {
  name: 'ai',
  aliases: ['ask'],
  description: 'Ask the AI a question (.ai your question)',
  async execute(ctx) {
    if (!config.openrouterApiKey) {
      await ctx.reply('The .ai command is off: no OPENROUTER_API_KEY in .env.');
      return;
    }
    const question = ctx.args.join(' ').trim();
    if (!question) {
      await ctx.reply('Usage: .ai your question');
      return;
    }

    const key = ctx.sender;
    const turns = history.get(key) || [];
    turns.push({ role: 'user', content: question });
    while (turns.length > MAX_TURNS) turns.shift();
    history.set(key, turns);

    const answer = await ask([{ role: 'system', content: SYSTEM_PROMPT }, ...turns]);
    if (!answer) {
      await ctx.reply('The AI did not answer. Try again in a moment.');
      return;
    }
    turns.push({ role: 'assistant', content: answer });
    await ctx.reply(answer);
  },
};

'use strict';
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const fromWrangler = createRequire(require.resolve('wrangler/package.json'));
const { Miniflare, convertV4MiniflareOptions } = fromWrangler('miniflare');

(async () => {
  const messages = [];
  let identityRequests = 0;
  const worker = new Miniflare(convertV4MiniflareOptions({
    modules: false,
    scriptPath: 'dist/worker.js',
    compatibilityDate: '2025-01-21',
    bindings: { BOT_TOKEN: '123456:fixture-token', SECRET_PATH: 'fixture', WEBAPP_URL: 'https://example.invalid/app' },
    outboundService: async request => {
      const url = new URL(request.url);
      assert.equal(url.origin, 'https://api.telegram.org');
      assert.equal(request.method, 'POST');
      if (url.pathname === '/bot123456:fixture-token/getMe') {
        identityRequests++;
        return Response.json({ ok: true, result: { id: 123456, is_bot: true, first_name: 'Fixture', username: 'FixtureBot', can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false } });
      }
      assert.equal(url.pathname, '/bot123456:fixture-token/sendMessage');
      messages.push(await request.json());
      return Response.json({ ok: true, result: { message_id: 10, date: 0, chat: { id: 123, type: 'private' }, text: 'fixture' } });
    },
  }));
  try {
    const missing = await worker.dispatchFetch('http://localhost/not-fixture');
    assert.equal(missing.status, 404);
    const trailing = await worker.dispatchFetch('http://localhost/fixture/', {method: 'POST'});
    assert.equal(trailing.status, 404);
    for (const [index, text] of ['/start', '/help', 'hi', '/webapp'].entries()) {
      const message = { message_id: index + 1, date: 0, chat: { id: 123, type: 'private' }, from: { id: 123, is_bot: false, first_name: 'Fixture' }, text };
      if (text.startsWith('/')) message.entities = [{ type: 'bot_command', offset: 0, length: text.length }];
      const response = await worker.dispatchFetch(`http://localhost/${index === 0 ? 'FiXtUrE' : 'fixture'}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ update_id: index + 1, message }),
      });
      assert.equal(response.status, 200, `${text}: ${await response.text()}`);
    }
    assert.deepEqual(messages.map(message => message.text), ['Welcome', 'Send me a sticker', 'Hey there', 'Launch']);
    for (const message of messages) assert.equal(message.chat_id, 123);
    const link = messages[3].entities[0];
    assert.equal(link.type, 'text_link');
    assert.equal(link.offset, 0);
    assert.equal(link.length, 6);
    const url = new URL(link.url);
    assert.equal(`${url.origin}${url.pathname}`, 'https://example.invalid/app');
    assert.deepEqual(JSON.parse(Buffer.from(url.searchParams.get('startapp'), 'base64').toString()), { chatId: 123 });
    assert.equal(identityRequests, 1);
    console.log('Real Worker routes and all bot commands passed with isolated Telegram fixtures.');
  } finally {
    await worker.dispose();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});

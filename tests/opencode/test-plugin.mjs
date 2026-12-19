// Mock-host test for the OpenCode plugin. Run: node tests/opencode/test-plugin.mjs
import assert from 'assert/strict';
import plugin, { WishClearlyPlugin, MARKER } from '../../.opencode/plugins/wish-clearly.js';

// V1: config hook adds skills path; transform injects bootstrap once; skips child sessions.
{
  const sessions = { top: { id: 'top' }, kid: { id: 'kid', parentID: 'top' } };
  const client = { session: { get: async ({ path }) => ({ data: sessions[path.id] }) } };
  const h = await WishClearlyPlugin({ client });
  const config = {};
  await h.config(config);
  assert.ok(config.skills.paths.some((p) => p.endsWith('/skills')), 'V1 skills path registered');

  const mk = (sid) => ({ messages: [{ info: { role: 'user', sessionID: sid }, parts: [{ type: 'text', text: 'hello' }] }] });
  const out = mk('top');
  await h['experimental.chat.messages.transform']({}, out);
  await h['experimental.chat.messages.transform']({}, out);
  const injected = out.messages[0].parts.filter((p) => p.text.startsWith(MARKER));
  assert.equal(injected.length, 1, 'V1 injects exactly once');
  assert.match(injected[0].text, /asking-everything-upfront/);
  assert.match(injected[0].text, /bare id/);

  const kid = mk('kid');
  await h['experimental.chat.messages.transform']({}, kid);
  assert.equal(kid.messages[0].parts.length, 1, 'V1 skips child sessions');
}

// V2: setup registers both skills and injects via session hooks.
{
  const added = [];
  const hooks = {};
  const sessions = { top: { id: 'top' }, kid: { id: 'kid', parentID: 'top' } };
  const ctx = {
    skill: { transform: async (fn) => fn({ add: (s) => added.push(s) }) },
    session: { hook: async (n, f) => { hooks[n] = f; }, get: async ({ sessionID }) => sessions[sessionID] },
  };
  await plugin.setup(ctx);
  assert.deepEqual(added.map((s) => s.id).sort(), ['asking-everything-upfront', 'handing-off-verbatim']);
  for (const s of added) {
    assert.ok(s.description && s.description.startsWith('Use when'), `${s.id} has description`);
    assert.ok(s.content.length > 500 && !s.content.startsWith('---'), `${s.id} content stripped of frontmatter`);
  }
  assert.deepEqual(Object.keys(hooks).sort(), ['compaction', 'context', 'generate']);
  const ev = { sessionID: 'top', messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }] };
  await hooks.context(ev); await hooks.generate(ev);
  assert.equal(ev.messages[0].content.filter((p) => p.text.startsWith(MARKER)).length, 1, 'V2 injects once');
  const kev = { sessionID: 'kid', messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }] };
  await hooks.context(kev);
  assert.equal(kev.messages[0].content.length, 1, 'V2 skips child sessions');
  // V1-shaped ctx passed to setup is ignored.
  await plugin.setup({});
}
console.log('opencode plugin tests: all passed');

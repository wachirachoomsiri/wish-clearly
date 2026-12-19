/**
 * wish-clearly plugin for OpenCode (V1 and V2), modeled on superpowers' plugin.
 *
 * - Registers skills/<name>/SKILL.md (V1: config.skills.paths, V2: ctx.skill.transform).
 * - Injects hooks/bootstrap.md into the first user message of top-level sessions,
 *   so the skills trigger without being named. Subagent (child) sessions are skipped.
 * No dependencies.
 */
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const BOOTSTRAP_FILE = path.join(ROOT, 'hooks', 'bootstrap.md');
export const MARKER = '<wish-clearly>';

// OpenCode skill ids are bare names: wish-clearly:<name> -> <name>.
const OPENCODE_NOTE = 'In OpenCode, load these with the `skill` tool by their bare id (drop the "wish-clearly:" and "superpowers:" prefixes).';

let _bootstrap;
export const getBootstrap = () => {
  if (_bootstrap !== undefined) return _bootstrap;
  try {
    const raw = fs.readFileSync(BOOTSTRAP_FILE, 'utf8').trim();
    _bootstrap = raw.replace('</wish-clearly>', `${OPENCODE_NOTE}\n</wish-clearly>`);
  } catch {
    _bootstrap = null;
  }
  return _bootstrap;
};

export const parseSkill = (text) => {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: text };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0 && !/^\s/.test(line)) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  return { fm, body: m[2] };
};

const listSkills = () => {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => path.join(SKILLS_DIR, e.name, 'SKILL.md'))
    .filter((p) => fs.existsSync(p))
    .map((p) => {
      const { fm, body } = parseSkill(fs.readFileSync(p, 'utf8'));
      const id = path.basename(path.dirname(p));
      return { id, name: fm.name || id, ...(fm.description ? { description: fm.description } : {}), path: p, content: body };
    });
};

const childCache = new Map();
const isChildSession = async (fetchSession, sessionID) => {
  if (!sessionID) return false;
  if (childCache.has(sessionID)) return childCache.get(sessionID);
  try {
    const r = await fetchSession(sessionID);
    const s = r && typeof r === 'object' && 'data' in r ? r.data : r;
    if (!s || typeof s !== 'object' || s.id !== sessionID) return false;
    const child = typeof s.parentID === 'string' && s.parentID.length > 0;
    if (childCache.size > 512) childCache.clear();
    childCache.set(sessionID, child);
    return child;
  } catch {
    return false; // fail open: treat as top-level
  }
};

// V1 (opencode 1.x)
export const WishClearlyPlugin = async ({ client }) => ({
  config: async (config) => {
    if (Array.isArray(config.skills)) return; // V2 shape: setup() handles it
    config.skills = config.skills || {};
    config.skills.paths = config.skills.paths || [];
    if (!config.skills.paths.includes(SKILLS_DIR)) config.skills.paths.push(SKILLS_DIR);
  },
  'experimental.chat.messages.transform': async (_input, output) => {
    const boot = getBootstrap();
    if (!boot || !output?.messages?.length) return;
    const first = output.messages.find((m) => m.info?.role === 'user');
    if (!first || !first.parts?.length) return;
    if (first.parts.some((p) => p.type === 'text' && typeof p.text === 'string' && p.text.startsWith(MARKER))) return;
    if (client && await isChildSession((id) => client.session.get({ path: { id } }), first.info.sessionID)) return;
    first.parts.unshift({ ...first.parts[0], type: 'text', text: boot });
  },
});

// V2 (opencode 2.0.4+)
async function setup(ctx) {
  if (!ctx?.skill?.transform || !ctx?.session?.hook) return; // V1 calls setup too; ignore
  try {
    const skills = listSkills();
    await ctx.skill.transform((draft) => {
      for (const s of skills) {
        try { draft.add(s); } catch (err) { console.error(`[wish-clearly] skill "${s.id}" rejected:`, err); }
      }
    });
  } catch (err) {
    console.error('[wish-clearly] skill registration failed:', err);
  }
  const inject = async (event) => {
    try {
      const boot = getBootstrap();
      if (!boot || !event?.messages?.length) return;
      const first = event.messages.find((m) => m.role === 'user');
      if (first && (!first.content || !first.content.length)) return;
      if (first?.content.some((p) => p.type === 'text' && typeof p.text === 'string' && p.text.startsWith(MARKER))) return;
      if (typeof ctx.session.get === 'function' && await isChildSession((id) => ctx.session.get({ sessionID: id }), event.sessionID)) return;
      if (first) first.content.unshift({ type: 'text', text: boot });
      else event.messages.push({ role: 'user', content: [{ type: 'text', text: boot }] });
    } catch (err) {
      console.error('[wish-clearly] session hook failed:', err);
    }
  };
  for (const name of ['context', 'compaction', 'generate']) {
    try { await ctx.session.hook(name, inject); } catch (err) { console.error(`[wish-clearly] hook ${name} failed:`, err); }
  }
}

export default { id: 'wish-clearly', server: WishClearlyPlugin, setup };

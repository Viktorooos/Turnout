// Draws the README's GIFs (demo.gif, effort-undo.gif, subagent.gif): each frame an SVG in the
// pictures' own style (generate.mjs kit, dark theme), rendered to PNG by macOS Quick Look and put
// together by ffmpeg. The chats are staged, the router's words are the ones it shows.
// Run: node docs/images/demo.mjs   (macOS: qlmanage; ffmpeg on the PATH)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { kit } from './generate.mjs'

const OUT = dirname(fileURLToPath(import.meta.url))
const W = 960, H = 540
const K = kit('dark')
const { T, C, t, rect, card, soft, tile } = K
// About how wide a line of text is at a font size (the pane's system font).
const width = (s, size) => s.length * size * 0.53

// One frame. s: { title, chip, history: [[who, text]], typed, status, dialog, toast, session }
function frame(s) {
  let o = rect(0, 0, W, H, 0, 'url(#bg)')
  o += card(24, 20, W - 48, H - 40, 16)
  // Title bar: the chat, its model and effort, and how full the context is.
  o += ['#ff5f57', '#febc2e', '#28c840'].map((c, k) => `<circle cx="${50 + k * 20}" cy="46" r="6" fill="${c}"/>`).join('')
  o += t(120, 51, s.title ?? 'billing-api', { size: 14, w: 600 })
  const chip = s.chip ?? 'Opus · Medium'
  const cw = width(chip, 12.5) + 26
  o += rect(W - 48 - 160 - cw, 33, cw, 26, 8, s.chipHot ? C.green : T.chip, null, s.chipHot ? ' fill-opacity=".25"' : '') + t(W - 48 - 160 - cw / 2, 50.5, chip, { size: 12.5, anchor: 'middle', w: 600, fill: s.chipHot ? C.green : T.chipText })
  o += t(W - 196, 51, 'context', { size: 12, fill: T.mute }) + rect(W - 144, 41, 80, 8, 4, T.track) + rect(W - 144, 41, 80 * (s.ctx ?? 0.38), 8, 4, 'url(#calm)') + t(W - 56, 51, `${Math.round((s.ctx ?? 0.38) * 100)} %`, { size: 12, fill: T.mute, anchor: 'end' })
  o += `<line x1="24" x2="${W - 24}" y1="72" y2="72" stroke="${T.line}"/>`
  // Messages, newest at the bottom.
  let y = 112
  for (const [who, text, extra] of s.history ?? []) {
    if (who === 'you') {
      const bw = width(text, 14.5) + 32
      o += rect(W - 56 - bw, y - 22, bw, 36, 12, T.soft, T.line) + t(W - 56 - bw + 16, y + 1, text, { size: 14.5 })
      y += 52
    } else {
      o += `<circle cx="64" cy="${y - 5}" r="4" fill="${extra === 'router' ? C.violet : C.accent}"/>`
      o += t(80, y, text, { size: 14.5, fill: extra === 'router' ? C.violet : T.ink })
      y += 40
    }
  }
  // A session or subagent card in the chat.
  if (s.session) {
    const { icon, color, head, sub, state } = s.session
    o += soft(56, y - 18, W - 112, 64, 12) + tile(72, y - 4, color, icon) + t(122, y + 9, head, { size: 14.5, w: 600 }) + t(122, y + 29, sub, { size: 12.5, fill: T.mute })
    o += t(W - 76, y + 18, state, { size: 12.5, anchor: 'end', fill: color, w: 600 })
  }
  // Composer: what is typed, or the router's status while the classifier runs.
  const cy = H - 112
  o += rect(48, cy, W - 96, 52, 14, T.soft, s.typed ? C.violet : T.line)
  if (s.typed) o += t(68, cy + 32, s.typed, { size: 15 }) + (s.caret === false ? '' : rect(70 + width(s.typed, 15), cy + 16, 2, 22, 1, C.violet))
  else o += t(68, cy + 32, s.status ? '' : 'Type a prompt…', { size: 15, fill: T.dim })
  if (s.status) o += tile(64, cy + 8, C.amber, 'cpu') + t(110, cy + 32, s.status, { size: 14, fill: C.amber, w: 600 })
  o += t(W / 2, H - 34, s.foot ?? '', { size: 12.5, fill: T.mute, anchor: 'middle' })
  // The question dims the chat behind it.
  if (s.dialog) o += rect(25, 73, W - 50, H - 94, 0, T.card, null, ' fill-opacity=".6"') + dialog(s.dialog)
  if (s.toast) o += toast(s.toast)
  return K.svg(W, H, o, [0, 0])
}

// The router's question, as Claude Code shows it above the composer.
function dialog({ why, options, at, pressed }) {
  const x = 96, w = W - 192, h = 92 + options.length * 40, y = H - 128 - h
  let o = card(x, y, w, h, 16)
  o += tile(x + 20, y + 18, C.violet, 'route') + t(x + 68, y + 33, 'Prompt Router', { size: 12.5, fill: C.violet, w: 700 }) + t(x + 68, y + 52, 'Where should this go?', { size: 15.5, w: 700 })
  o += t(x + w - 20, y + 52, why, { size: 12.5, fill: T.mute, anchor: 'end' })
  options.forEach(([label, note], k) => {
    const oy = y + 76 + k * 40
    if (k === at) o += rect(x + 14, oy, w - 28, 34, 10, C.violet, null, ` fill-opacity="${pressed ? 0.45 : 0.2}"`)
    o += t(x + 30, oy + 22, `${k === at ? '›' : ' '}  ${k + 1}. ${label}`, { size: 14.5, w: k === at ? 700 : 500, fill: k === at ? T.ink : T.chipText })
    if (note) o += t(x + w - 30, oy + 22, note, { size: 12, fill: C.green, anchor: 'end', w: 600 })
  })
  return o
}

// A toast at the bottom right, above the composer.
function toast({ icon = 'spark', color = C.green, text }) {
  const w = width(text, 13) + 76, x = W - 56 - w, y = H - 176
  return card(x, y, w, 48, 12) + tile(x + 12, y + 10, color, icon, 28) + t(x + 52, y + 29, text, { size: 13, w: 600 })
}

// Typing: one frame per few characters.
const typing = (base, text, ms = 70, step = 3) => {
  const out = []
  for (let k = step; k < text.length + step; k += step) out.push([{ ...base, typed: text.slice(0, k) }, ms])
  return out
}
// The classifier's wait: the status line with growing dots.
const waiting = (base, n = 4) => Array.from({ length: n }, (_, k) => [{ ...base, status: `prompt router${'.'.repeat((k % 3) + 1)}` }, 350])

const BILLING = [['you', 'Refunds are off by a cent on invoice totals'], ['ai', 'Fixed: refunds now round half-even like charges. 14 tests pass.']]

function demo() {
  const ask = 'Add a dark mode toggle to the settings page'
  const opts = [['New session (Sonnet · Medium)', 'recommended'], ['Subagent (Haiku · Low)'], ['Do it here (Low)'], ['Do it here (keep Medium)']]
  const base = { history: BILLING, foot: 'A prompt that has nothing to do with this chat' }
  const sent = { ...base, history: [...BILLING, ['you', ask]], foot: 'One small Haiku call decides where it belongs' }
  const asked = { ...sent, foot: 'It is asked first: you pick, the recommendation is on top', dialog: { why: 'An unrelated feature: a fresh session fits', options: opts, at: 0 } }
  const done = {
    ...sent,
    history: [...sent.history, ['ai', 'Started a new session for it. This chat stays on billing.', 'router']],
    session: { icon: 'window', color: C.violet, head: 'New session · Dark mode toggle', sub: 'Sonnet · Medium · starts with only what it needs', state: 'running' },
    toast: { icon: 'route', color: C.violet, text: 'New session: Sonnet · Medium' },
    foot: 'This chat keeps its context and its cache',
  }
  return [[base, 1800], ...typing(base, ask), [{ ...base, typed: ask }, 700], ...waiting(sent), [asked, 3600], [{ ...asked, dialog: { ...asked.dialog, pressed: true } }, 500], [done, 5200]]
}

function effortUndo() {
  const hist = [['you', 'Add retry with backoff to the webhook sender'], ['ai', 'Done: 3 retries with exponential backoff, tests added.']]
  const ask = 'fix that too: the retry ignores 429'
  const base = { title: 'webhooks', history: hist, foot: 'A small follow-up' }
  const sent = { ...base, history: [...hist, ['you', ask]] }
  const low = { ...sent, chip: 'Opus · Low', chipHot: true, toast: { icon: 'gauge', color: C.green, text: 'Effort: Low (was Medium), small follow-up · /router undo' }, foot: 'One level down needs no question: set quietly, with a note' }
  const answered = { ...low, history: [...low.history, ['ai', 'Fixed: a 429 now waits for Retry-After before the next try.']] }
  const undo = { ...answered, toast: null, chipHot: false, foot: 'Want it back? /router undo' }
  const back = { ...undo, chip: 'Opus · Medium', chipHot: true, history: [...answered.history, ['ai', 'Effort back to Medium.', 'router']], foot: 'The effort the router replaced is back' }
  return [[base, 1500], ...typing(base, ask), [{ ...base, typed: ask }, 500], ...waiting(sent, 3), [low, 2600], [answered, 2600], ...typing(undo, '/router undo', 90, 2), [{ ...undo, typed: '/router undo' }, 600], [back, 4200]]
}

function subagent() {
  const ask = 'Find every place we still call the old payments API'
  const opts = [['Subagent (Haiku · Low)', 'recommended'], ['New session (Sonnet · Medium)'], ['Do it here (keep Medium)']]
  const base = { title: 'checkout', history: BILLING, ctx: 0.52, foot: 'A search whose answer is short' }
  const sent = { ...base, history: [...BILLING, ['you', ask]] }
  const asked = { ...sent, foot: 'A subagent reads the code, only its summary comes back', dialog: { why: 'A search with a short answer: a subagent keeps this chat small', options: opts, at: 0 } }
  const run = { ...sent, session: { icon: 'cpu', color: C.amber, head: 'Subagent · Haiku · Low', sub: 'reading 212 files in its own context', state: 'working…' }, foot: 'The files it reads stay out of this chat' }
  const done = {
    ...sent,
    history: [...sent.history, ['ai', '7 calls in 4 files: checkout.ts (3), refunds.ts (2), cron/payouts.ts, admin/retry.ts.']],
    ctx: 0.53,
    toast: { icon: 'cpu', color: C.amber, text: 'Subagent: Haiku · Low' },
    foot: 'Context 52 % → 53 %, not the 46k tokens the search read',
  }
  return [[base, 1500], ...typing(base, ask), [{ ...base, typed: ask }, 500], ...waiting(sent), [asked, 3200], [{ ...asked, dialog: { ...asked.dialog, pressed: true } }, 500], [run, 2200], [done, 4800]]
}

// SVG frames → PNG (Quick Look draws 1.25× the declared size into a square: declare 0.8×, crop) → GIF.
function gif(name, frames) {
  const dir = mkdtempSync(join(tmpdir(), `router-${name}-`))
  try {
    const list = []
    frames.forEach(([s, ms], k) => {
      const file = `f${String(k).padStart(3, '0')}.svg`
      writeFileSync(join(dir, file), frame(s).replace(`width="${W}" height="${H}"`, `width="${W * 0.8}" height="${H * 0.8}"`))
      list.push(`file '${file}.png'\nduration ${ms / 1000}`)
    })
    // The concat demuxer takes the last frame's duration only when the frame is listed again.
    list.push(list.at(-1).split('\n')[0])
    writeFileSync(join(dir, 'list.txt'), list.join('\n'))
    const svgs = readdirSync(dir).filter(f => f.endsWith('.svg')).map(f => join(dir, f))
    execFileSync('qlmanage', ['-t', '-s', String(W), '-o', dir, ...svgs], { stdio: 'ignore' })
    const out = join(OUT, `${name}.gif`)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'),
      '-vf', `crop=${W}:${H}:0:0,fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
      '-loop', '0', out])
    console.log(`${name}.gif ${frames.length} frames, ${(frames.reduce((a, [, ms]) => a + ms, 0) / 1000).toFixed(1)} s, ${(statSync(out).size / 1e6).toFixed(2)} MB`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  gif('demo', demo())
  gif('effort-undo', effortUndo())
  gif('subagent', subagent())
}

/**
 * wfEmail7Look — Welcome Flow Email 7, the midweek email: the week runs across the
 * photo, Monday to Sunday, with Tuesday to Thursday picked out (until 18 December 2026
 * it was a tangle of line on Monday that ran out flat by Tuesday).
 *
 * The line always ends flat. Where depends on the photo, read the moment it is
 * picked: along a level horizon, straight across the sky above a rough skyline,
 * or on a strip of its own under a photo with no sky. The header is drawn once
 * here and used twice, live in the preview and in the page Generate Images turns
 * into a PNG, exactly as Emails 1, 2 and 9 are.
 */
import { lum, contrast } from './skyline'
import { bandColour, fitHeadline, headlineSvg, light, CREAM } from './wfEmail2Look'
import { HEADLINE_STACK } from './wfEmail1Look'
import { ICONS } from './weeklyIcons'

const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '')
const rgbOf = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const hexOf = (c) => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')

/* ── the words, shared out between the photos ───────────────────────────── */

/* Sentences exactly as written. "a.m." and the like do not end one. */
export const sentences = (t) => String(t || '').trim().split(/(?<=[.!?…]["”’)]?\**)\s+(?=["“‘(*]*[A-Z0-9])/).reduce((out, s) => {
  if (out.length && /\b(a\.m|p\.m|mr|mrs|ms|dr|st|no|vs|approx)\.$/i.test(out[out.length - 1])) out[out.length - 1] += ` ${s}`
  else out.push(s)
  return out
}, []).filter(Boolean)
/* Two runs of whole sentences, as even as they can be. */
const halves = (list) => {
  if (list.length < 2) return [list.join(' '), '']
  const size = list.map(s => s.length), all = size.reduce((a, b) => a + b, 0)
  let cut = 1, best = Infinity, run = 0
  for (let i = 1; i < list.length; i++) { run += size[i - 1]; const off = Math.abs(all - 2 * run); if (off < best) { best = off; cut = i } }
  return [list.slice(0, cut).join(' '), list.slice(cut).join(' ')]
}
const paragraphs = (t) => String(t || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)

/** Every word of the body and the second block, placed: lead, two beside the pair of photos, one more line, two under the large photos. */
export function midweekParts(copy) {
  const p = paragraphs(copy?.bodyText)
  let lead = '', tail = '', rest
  if (p.length > 1) {
    lead = p[0]
    if (p.length > 2 && p[p.length - 1].length < 110) tail = p.pop()
    rest = p.slice(1).flatMap(sentences)
  } else {
    rest = sentences(p[0])
    if (rest.length > 2) lead = rest.shift()
  }
  const [a, b] = halves(rest), [c, d] = halves(paragraphs(copy?.bodyBlock2).flatMap(sentences))
  return { lead, pair: [a, b], tail, large: [c, d] }
}

/* Things a day here holds, found in the email's own words. One icon each. */
export const THINGS = [
  [/\byoga(?: at \d{1,2}(?:[:.]\d\d)?(?: ?[ap]\.?m\.?)?)?/i, 'yoga', m => m[0]], [/\bmeditation\b/i, 'yoga', () => 'Meditation'],
  [/\b(?:walk|stroll)\b[^.!?]{0,40}\bbeach\b|\bbeach walk\b/i, 'walk', () => 'A beach walk'], [/\b(trails?|boardwalk|walking paths?)\b/i, 'walk', m => `The ${m[1]}`],
  [/\b(sunset ritual)\b/i, 'sunset', () => 'The Sunset Ritual'], [/\bsunsets?\b/i, 'sunset', () => 'The sunset'],
  [/\b(hot tubs?|jacuzzi)\b/i, 'bath', m => `The ${m[1].replace(/s$/i, '')}`], [/\b(soaking tubs?|plunge pools?)\b/i, 'bath', m => `The ${m[1].replace(/s$/i, '')}`],
  [/\b(steam room|barrel sauna|saunas?)\b/i, 'spa', m => `The ${m[1].replace(/s$/i, '')}`], [/\b(massages?|spa)\b/i, 'spa', m => (/^spa$/i.test(m[1]) ? 'The spa' : 'A massage')],
  [/\b(fire ?pits?|campfires?|bonfires?)\b/i, 'fire', m => `The ${m[1].replace(/s$/i, '')}`], [/\b(light a fire|fireplace)\b/i, 'fire', m => (/place/i.test(m[1]) ? 'The fireplace' : 'A fire')],
  [/\b(saltwater pool|heated pool|pool)\b(?! table)/i, 'pool', m => `The ${m[1]}`], [/\b(reef|snorkel(?:ing)?)\b/i, 'fish', () => 'The reef'],
  [/\b(river|lake|creek|ocean|sea|bay)\b/i, 'waves', m => `The ${m[1]}`], [/\b(beach|sand)\b/i, 'beach', () => 'The beach'],
  [/\b(gondola|slopes|ski)\b/i, 'mountain', () => 'The slopes'], [/\b(mountains?|ridge|canyon|overlooks?)\b/i, 'mountain', m => `The ${m[1]}`],
  [/\b(gardens?)\b/i, 'garden', m => `The ${m[1]}`], [/\b(hammocks?)\b/i, 'trees', () => 'A hammock'], [/\b(forest|woods|pines|evergreens)\b/i, 'trees', m => `The ${m[1]}`],
  [/\b(stars|night sky|dark sky|dark skies)\b/i, 'stars', m => `The ${m[1]}`], [/\b(coffee)\b/i, 'drink', () => 'Slow coffee'],
  [/\b(grill)\b/i, 'food', () => 'The grill'], [/\b(big meals?|dinner|long table)\b/i, 'food', m => (/table/i.test(m[1]) ? 'One long table' : 'A long dinner')], [/\b(kitchen)\b/i, 'food', () => 'The kitchen'],
  [/\b(kayak(?:ing|s)?|tubing|paddle ?boards?|canoe)\b/i, 'boat', () => 'On the water'], [/\b(sheep|horses?|barn)\b/i, 'horse', m => `The ${m[1]}`],
  [/\b(bikes?|cycling)\b/i, 'bike', () => 'The bikes'], [/\b(deck|porch|patio|terrace|balcony)\b/i, 'home', m => `The ${m[1]}`],
]
const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const iconFor = (label) => (THINGS.find(([re]) => re.test(label)) || [])[1] || 'leaf'
/** Up to four, in the order the email says them: the team's own list when there is one, otherwise read from the copy. None when fewer than three are there. */
export function midweekDay(copy) {
  const typed = String(copy?.midweekDay || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 4)
  if (typed.length) return typed.map(label => ({ label, icon: iconFor(label) }))
  const text = [copy?.bodyText, copy?.bodyBlock2].join(' ').replace(/\*\*/g, '').replace(/\s+/g, ' ')
  const found = THINGS.map(([re, icon, name], rank) => { const m = text.match(re); return m && { at: m.index, rank, icon, label: capital(name(m).toLowerCase().replace(/\bsunset ritual\b/, 'Sunset Ritual')) } }).filter(Boolean).sort((a, b) => a.rank - b.rank)
  const used = new Set(), out = []
  for (const f of found) if (!used.has(f.icon)) { used.add(f.icon); out.push(f) }
  const kept = out.slice(0, 4).sort((a, b) => a.at - b.at)
  return kept.length >= 3 ? kept : []
}

/* ── the line ───────────────────────────────────────────────────────────── */

const curve = (P) => {
  let d = ''
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], q = 0.17
    d += `C${(b[0] + (c[0] - a[0]) * q).toFixed(1)} ${(b[1] + (c[1] - a[1]) * q).toFixed(1)} ${(c[0] - (e[0] - b[0]) * q).toFixed(1)} ${(c[1] - (e[1] - b[1]) * q).toFixed(1)} ${c.map(v => v.toFixed(1)).join(' ')}`
  }
  return d
}
/* A tangle round (cx, cy) that comes loose and runs along the tail. The same tangle every time. */
function tangle(cx, cy, r, tail, loops = 9) {
  let s = 7
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647, N = loops * 14, P = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * loops * 2 * Math.PI, k = 0.5 + 0.5 * Math.sin(t * 17 + 7), rr = r * (0.42 + 0.58 * k) * (1 - 0.12 * t), tl = t * 5.2, x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.74
    P.push([cx + x * Math.cos(tl) - y * Math.sin(tl) + (R() - 0.5) * r * 0.1, cy + x * Math.sin(tl) + y * Math.cos(tl) + (R() - 0.5) * r * 0.1])
  }
  const [ex, ey] = tail[0], Q = [...P, [cx + r * 0.95, cy + r * 0.42], [cx + r * 1.35, cy + r * 0.9 + (ey - cy - r * 0.9) * 0.55], [ex - (ex - cx) * 0.2, ey - 4], ...tail]
  return `M${Q[0].map(v => v.toFixed(1)).join(' ')}${curve(Q)}`
}

/* ── header ─────────────────────────────────────────────────────────────── */

const W = 600, DOTS = [344, 442, 540], STRIP = 120, R = 74     // STRIP: the band under a photo with no sky, sized for the week strip (was 222 for the tangle)

/* Where the photo's land begins at each step across the right of the header,
   in the photo's own pixels: the lowest sky in that column, so a palm hanging
   in from above is not taken for the horizon. */
function skyline(photo, toPhotoX) {
  const out = []
  for (let x = 276; x <= 588; x += 6) {
    const c = clamp(Math.round(toPhotoX(x)), 4, photo.w - 5)
    let y = photo.h - 1
    while (y > 0 && photo.a[y * photo.w + c] > 127) y--
    out.push(y + 1)
  }
  return out
}
/* How far down from the top the sky is clear all the way across. */
/* How much the photo changes along a level line at this height: open sky hardly
   does, while a wall with somebody in front of it changes a great deal. */
function busyAlong(photo, y, from, to) {
  const d = photo.px.data, L = []
  for (let x = Math.max(1, Math.round(from)); x < Math.min(photo.w - 1, to); x += 2) {
    let t = 0, n = 0
    for (let dy = -6; dy <= 6; dy += 3) { const i = (clamp(Math.round(y) + dy, 0, photo.h - 1) * photo.w + x) * 4; t += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; n++ }
    L.push(t / n)
  }
  const o = [...L].sort((a, b) => a - b)
  return (o[Math.round(o.length * 0.95) - 1] || 0) - (o[Math.round(o.length * 0.05)] || 0)
}

export function clearTop(photo) {
  let y = 0
  for (const step = Math.max(2, photo.w >> 6); y < photo.h; y += 2) { let hit = false; for (let x = 4; x < photo.w - 4; x += step) if (photo.a[y * photo.w + x] > 127) { hit = true; break } if (hit) break }
  return y
}
/* The colour at the very top of the photo, deepened until white reads on it: dusk stays blue, a forest stays green. */
export function shadeOf(photo) {
  if (!photo?.px) return [24, 42, 62]
  const t = [0, 0, 0], d = photo.px.data
  let n = 0
  for (let y = 0; y < photo.h * 0.16; y += 5) for (let x = 0; x < photo.w; x += 7) { const i = y * photo.w + x; if (photo.a && photo.a[i] > 127) continue; t[0] += d[i * 4]; t[1] += d[i * 4 + 1]; t[2] += d[i * 4 + 2]; n++ }
  if (!n) for (let y = 0; y < photo.h * 0.3; y += 9) for (let x = 0; x < photo.w; x += 9) { const i = (y * photo.w + x) * 4; t[0] += d[i]; t[1] += d[i + 1]; t[2] += d[i + 2]; n++ }
  let c = t.map(v => v / n)
  const grey = (c[0] + c[1] + c[2]) / 3, spread = Math.max(...c) - Math.min(...c), more = clamp(104 / Math.max(spread, 1), 1, 3)
  c = c.map(v => clamp(grey + (v - grey) * more, 0, 255))
  for (let i = 0; i < 60 && lum(c) > 0.034; i++) c = c.map(v => v * 0.94)
  return c.map(v => Math.round(v))
}

/**
 * @param photo    from loadPhoto: its size, and its sky when it could be read
 * @param lineBy   the Day line slider, pixels from the automatic place
 * @param x,y,zoom the header photo's own sliders
 */
export function layoutMidweek({ photo, font, headline, logoTop = 30, logoSize: askedLogo = 60, logoTone = null, logoColor = 'original', sizeBy = 1, lineBy = 0, x = 0, y = 0, zoom = 1 }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(420 / logoTone.ratio)) : askedLogo
  /* Two lines where the words allow, three only when two would be small. */
  const two = fitHeadline({ font, headline, room: 520, want: 66 * sizeBy, most: 2, enough: 0.95 }), { lines, size } = two.size >= 33 * sizeBy ? two : fitHeadline({ font, headline, room: 520, want: 66 * sizeBy, most: 3, enough: 0.95 })
  const first = logoTop + logoSize + 24 + size * 0.78, baselines = lines.map((_, i) => Math.round(first + i * size * 0.98)), foot = (baselines[baselines.length - 1] || first) + size * 0.24
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, 0.06) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  const base = { W, lines, size, baselines, logoTop, logoSize, logoFilter, italic: !!font?.italic, shade: shadeOf(photo) }

  /* Monday's tangle clears the headline, and the calm line runs below it. */
  const cy = Math.max(400, Math.round(foot + 28 + 124)), want = cy + 148, H = want + 292
  const nw = photo?.nw || 3, nh = photo?.nh || 4, user = clamp(Number(zoom) || 1, 1, 3), across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const cover = (h, z) => { const s = Math.max(W / nw, h / nh) * user * z, dw = nw * s, dh = nh * s; return { s, dw, dh, left: -(dw - W) * across } }

  const under = () => {                                              // no sky to use: the photo keeps its headline, the line gets a strip of its own
    const h = Math.max(600, Math.round(foot + 330)), p = cover(h, 1), top = clamp(-(p.dh - h) * 0.5 + (Number(y) || 0), -(p.dh - h), 0)
    return { ...base, mode: 'under', H: h + STRIP, photoH: h, photo: { left: p.left, top, width: p.dw, height: p.dh }, cy: h + 118, r: 58, cx: 96, line: h + 62, join: 262 }
  }
  if (!photo?.px || !photo.a) return under()

  const at = (p) => { const k = photo.w / p.dw, L = skyline(photo, ex => (ex - p.left) * k).map(v => v / k).sort((a, b) => a - b), q = (f) => L[Math.round((L.length - 1) * f)]; return { level: q(0.94) - q(0.06) <= 21, mid: q(0.5), high: q(0.06) } }
  let p = cover(H, 1), e = at(p), edge = e.level ? e.mid : e.high - 26, target = e.level ? want : want - 28
  if (e.mid < p.dh * 0.2 || edge < 90) return under()
  /* Too high in the photo: come in a little closer, then carry the sky upwards. */
  let grow = null, top = target - edge
  if (top > 0) {
    const z = Math.min(1.3, target / edge)
    if (z > 1.01) { p = cover(H, z); e = at(p); edge = e.level ? e.mid : e.high - 26; top = target - edge }
    if (top > 1) {
      const clear = clearTop(photo) * p.dw / photo.w - 8, band = Math.min(120, clear)
      if (band < 36 || top > 260) return under()
      grow = { band, to: band + top }
    }
    top = 0
  }
  const tall = p.dh + (grow ? grow.to - grow.band : 0), lowest = -(tall - H)
  top = Math.max(top, lowest)
  const line = (grow ? target : edge + top)
  if (!e.level) {                                                    // a plain wall read as sky, with somebody in front of it
    const k = photo.w / p.dw
    if (busyAlong(photo, edge * k, (230 - p.left) * k, (W - p.left) * k) > 80) return under()
  }
  if (line > H - 96) return under()                                  // the horizon sits at the very foot of the photo
  const drop = Math.max(0, Math.round((line - want) * 0.8))          // a low horizon takes the tangle down with it
  return { ...base, mode: e.level ? 'level' : 'sky', H, photoH: H, photo: { left: p.left, top: clamp(top + (Number(y) || 0), lowest, 0), width: p.dw, height: p.dh, grow }, cy: cy + drop + lineBy, r: R, cx: 104, line: line + lineBy, join: 276 }
}

/* A colour that shows on a light page and on the dark one an inbox may paint: the strip and the closing line are see-through pictures. */
export function midTone(hex) {
  let c = rgbOf(isHex(hex) ? hex : '#b4714a')
  for (let i = 0; i < 40 && lum(c) > 0.26; i++) c = c.map(v => v * 0.95)
  for (let i = 0; i < 40 && lum(c) < 0.15; i++) c = c.map(v => v + (255 - v) * 0.05)
  return hexOf(c)
}

/* The week, Monday to Sunday, along the line the photo gives (its horizon, or the strip under it),
   with Tuesday to Thursday picked out together, the way a calendar shows days chosen. It replaced
   the tangle of line on 18 December 2026: Pooja wanted a calmer, clearer midweek header. */
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], WEEK_X = WEEK.map((_, i) => Math.round(54 + i * (W - 108) / 6))
function weekStrip({ y, ink, onPhoto, tone, italic }) {
  const step = WEEK_X[1] - WEEK_X[0], left = WEEK_X[1] - step / 2 + 4, width = step * 3 - 8
  const faint = onPhoto ? 0.88 : 0.7     // the other days stay readable on a bright sky (Pooja, 18 Dec)
  const label = (t, i) => `<text data-bf x="${WEEK_X[i]}" y="${y + 9}" text-anchor="middle" fill="${ink}" fill-opacity="${i >= 1 && i <= 3 ? 1 : faint}" style="font-family:${HEADLINE_STACK};font-size:${i >= 1 && i <= 3 ? 26 : 22}px;font-weight:${i >= 1 && i <= 3 ? 700 : 500};${italic ? 'font-style:italic;' : ''}">${t}</text>`
  /* On a photo the whole week sits on a soft band of the photo's own shade, so Mon and Sun read on a bright sky too. */
  const band = onPhoto ? `<rect x="14" y="${y - 36}" width="${W - 28}" height="68" rx="34" fill="${tone(0.34)}"/>` : ''
  return `${band}<g${onPhoto ? ` style="filter:drop-shadow(0 1px 5px ${tone(0.5)});"` : ''}>
        <rect x="${left}" y="${y - 27}" width="${width}" height="50" rx="25" fill="${onPhoto ? 'rgba(255,255,255,0.16)' : 'none'}" stroke="${ink}" stroke-width="2"/>
        ${WEEK.map(label).join('')}</g>`
}

export function midweekHero({ a, photoUrl, logoUrl, clientName, accent }) {
  const { H, photoH, photo: p, shade } = a, tone = (o) => `rgba(${shade.join(',')},${o})`, onPhoto = a.mode !== 'under', ink = onPhoto ? '#ffffff' : midTone(accent)
  const IMG = 'position:absolute;display:block;max-width:none;border:0;', box = (l, t, w, h) => `left:${pct(l, W)};top:${pct(t, photoH)};width:${pct(w, W)};height:${pct(h, photoH)};`
  const picture = () => {
    if (!photoUrl) return ''
    if (!p.grow) return `<img src="${photoUrl}" alt="" style="${IMG}${box(p.left, p.top, p.width, p.height)}"/>`
    const { band, to } = p.grow, rest = p.height - band
    return `<div style="position:absolute;overflow:hidden;${box(p.left, p.top, p.width, to + 1)}"><img src="${photoUrl}" alt="" style="${IMG}left:0;top:0;width:100%;height:${pct(p.height * to / band, to + 1)};"/></div><div style="position:absolute;overflow:hidden;${box(p.left, p.top + to, p.width, rest)}"><img src="${photoUrl}" alt="" style="${IMG}left:0;top:${pct(-band, rest)};width:100%;height:${pct(p.height, rest)};"/></div>`
  }
  const end = onPhoto ? a.line / photoH * 100 : 86
  const fade = `linear-gradient(180deg,${tone(0.72)} 0%,${tone(onPhoto ? 0.42 : 0.5)} ${(end * 0.6).toFixed(1)}%,${tone(0.14)} ${(end * 0.94).toFixed(1)}%,${tone(0)} ${Math.min(100, end * 1.08).toFixed(1)}%)`
  const day = (t, dx, dy) => `<text data-bf x="${dx}" y="${dy}" text-anchor="middle" fill="${ink}" style="font-family:${HEADLINE_STACK};font-size:28px;font-weight:600;${a.italic ? 'font-style:italic;' : ''}">${t}</text>`
  const name = logoUrl ? '' : `<text data-bf x="${W / 2}" y="${a.logoTop + a.logoSize * 0.7}" text-anchor="middle" fill="#fff" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;line-height:normal;">
    <div style="position:absolute;left:0;top:0;width:100%;height:${pct(photoH, H)};overflow:hidden;background:${hexOf(shade)};">${picture()}<div style="position:absolute;left:0;top:0;width:100%;height:100%;background:${fade};"></div></div>
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(a.logoTop, H)};height:${pct(a.logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${name}${headlineSvg(a, '#FFFFFF')}
      ${weekStrip({ y: a.line, ink, onPhoto, tone, italic: a.italic })}</svg>
  </div>`
}

/* ── the body's own pieces ──────────────────────────────────────────────── */

/* Frames for the photos: the pair, then the two large ones. draw is the size the picture is made at. */
export const FRAMES = { pair: { w: 292, h: 360, draw: [380, 468] }, large: { w: 600, h: 620, draw: [600, 620] }, wide: { w: 600, h: 480, draw: [600, 480] } }   // about 5 by 4 (17 December)

/** The same line, settled, before the last words. A see-through picture. */
export const CALM_H = 104
export const calmLine = (accent) => `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${CALM_H};overflow:hidden;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${CALM_H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;"><path d="${tangle(70, 50, 38, [[190, 88], [250, 88], [606, 88]], 8)}" fill="none" stroke="${midTone(accent)}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`

export const DAY_ICON = 60
const MORE_ICONS = { egg: '<path d="M12 3.2c3.4 0 6 4.9 6 9.4a6 6 0 0 1-12 0c0-4.5 2.6-9.4 6-9.4Z"/><path d="M9 13.4a3.2 3.2 0 0 0 2.2 3"/>' }
export function dayColours(fd, pageBg) {
  const own = bandColour(fd), page = isHex(pageBg) ? pageBg : '#ffffff', mix = (c, to, r) => hexOf(rgbOf(c).map((v, i) => v + (rgbOf(to)[i] - v) * r))
  const band = contrast(light(own), light(page)) < 1.35 ? mix(page, '#ffffff', 0.1) : own
  return { band, disc: mix(band, '#ffffff', 0.09), edge: mix(band, '#ffffff', 0.24), line: CREAM, label: '#ffffff', title: mix(band, '#ffffff', 0.68) }
}
export const dayIcon = (icon, c) => `<div data-pic style="position:relative;width:${DAY_ICON}px;height:${DAY_ICON}px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="${DAY_ICON}" height="${DAY_ICON}" style="display:block;"><circle cx="30" cy="30" r="29" fill="${c.disc}" stroke="${c.edge}" stroke-width="1"/><g transform="translate(16.5 16.5) scale(1.125)" fill="none" stroke="${c.line}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon] || MORE_ICONS[icon] || ICONS.leaf}</g></svg></div>`

/**
 * skyline — sets a headline into any client photo, with its foot tucked behind
 * whatever stands in front: hills, a roof, a boat, a chair (Welcome Flow Email 1).
 *
 * All of it happens in the browser when somebody picks the photo, for a client
 * added today as well as an old one:
 *
 *   loadPhoto(url)       reads the photo and finds where its sky ends
 *   addDepth(photo)      for photos without enough sky, asks the AI in
 *                        photoDepth what is near and what is far
 *   layoutBehind({...})  sizes and places the headline for that photo and crop
 *
 * It always finds a place. A photo where nothing can stand in front of the
 * words still gets the same header with the headline clear on top.
 */
import { readDepth } from './photoDepth'

const READ_W = 900, READ_H = 1158   // a photo is read large enough to fill the header at one and a half times its size
const SMOOTH = 7            // colour change per pixel that still counts as sky
const KEEP   = 6            // photos remembered, so going back to one is instant
const cache  = new Map()

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/* Two passes of a box blur, close enough to a soft blur and quick. */
function blur(src, w, h, ch, r) {
  const a = Float32Array.from(src), b = new Float32Array(a.length), n = 2 * r + 1
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let c = 0; c < ch; c++) {
      let s = 0
      for (let k = -r; k <= r; k++) s += a[(y * w + clamp(k, 0, w - 1)) * ch + c]
      for (let x = 0; x < w; x++) {
        b[(y * w + x) * ch + c] = s / n
        s += a[(y * w + Math.min(w - 1, x + r + 1)) * ch + c] - a[(y * w + Math.max(0, x - r)) * ch + c]
      }
    }
    for (let x = 0; x < w; x++) for (let c = 0; c < ch; c++) {
      let s = 0
      for (let k = -r; k <= r; k++) s += b[(clamp(k, 0, h - 1) * w + x) * ch + c]
      for (let y = 0; y < h; y++) {
        a[(y * w + x) * ch + c] = s / n
        s += b[(Math.min(h - 1, y + r + 1) * w + x) * ch + c] - b[(Math.max(0, y - r) * w + x) * ch + c]
      }
    }
  }
  return a
}

/**
 * Where the sky is. It grows down from the top edge through smooth colour and
 * stops at texture: leaves, roofs, ridgelines. Clouds interrupt it but float
 * free of the ground, so anything not joined to the bottom edge is sky too.
 * Returns one value per pixel: 0 is sky, 255 stands in front of it.
 */
export function findForeground(d, w, h) {
  const n = w * h, rgb = new Uint8ClampedArray(n * 3)
  for (let i = 0; i < n; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2] }
  const bl = blur(rgb, w, h, 3, 1)
  const isSmoothSky = (i) => {
    const x = i % w, y = (i / w) | 0
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2) return false
    const r = bl[i * 3], g = bl[i * 3 + 1], b = bl[i * 3 + 2]
    if (g > r + 6 && g > b + 8) return false                  // leaf green
    if (r > b + 60 && r + g + b < 420) return false           // brown ground
    for (let k = 0; k < 3; k++) {
      if (Math.abs(bl[(i + 1) * 3 + k] - bl[(i - 1) * 3 + k]) + Math.abs(bl[(i + w) * 3 + k] - bl[(i - w) * 3 + k]) >= SMOOTH) return false
    }
    return true
  }

  const sky = new Uint8Array(n), q = new Int32Array(n)
  let s = 0, e = 0
  for (let x = 1; x < w - 1; x++) { const i = w * 2 + x; if (isSmoothSky(i)) { sky[i] = 1; q[e++] = i } }
  while (s < e) {
    const i = q[s++]
    for (const j of [i - 1, i + 1, i - w, i + w]) if (j > 0 && j < n && !sky[j] && isSmoothSky(j)) { sky[j] = 1; q[e++] = j }
  }

  const ground = new Uint8Array(n)
  s = e = 0
  for (let x = 0; x < w; x++) { const i = (h - 1) * w + x; ground[i] = 1; q[e++] = i }
  while (s < e) {
    const i = q[s++], x = i % w
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !ground[j] && !sky[j]) { ground[j] = 1; q[e++] = j }
  }
  for (let i = 0; i < n; i++) if (!ground[i]) sky[i] = 1
  /* A cloud that trails down to the horizon is joined to the ground and would
     count as land. Two things give it away: there is open sky under it, and it
     is no darker than the sky around it. A palm or a branch also has sky under
     it, but stands dark against it. Only under a sky-coloured sky: a cream
     ceiling with white beams would pass the same two tests. */
  let warm = 0, seen = 0
  for (let i = 0; i < w * Math.round(h * 0.12); i += 3) if (sky[i]) { warm += bl[i * 3] - bl[i * 3 + 2]; seen++ }
  const skyColoured = seen > 0 && warm / seen <= 8
  const bright = (i) => 0.3 * bl[i * 3] + 0.59 * bl[i * 3 + 1] + 0.11 * bl[i * 3 + 2]
  const rowSky = new Float32Array(h)
  for (let y = 0, keep = 0; y < h; y++) {
    let t = 0, k = 0
    for (let x = 0; x < w; x += 2) if (sky[y * w + x]) { t += bright(y * w + x); k++ }
    if (k > w * 0.02) keep = t / k
    rowSky[y] = keep
  }
  if (skyColoured) {
    const below = new Int16Array(n)                           // how much open sky lies under each pixel, in its column
    for (let x = 0; x < w; x++) {
      let under = 0
      for (let y = h - 1; y >= 0; y--) {
        const i = y * w + x
        if (sky[i]) under++
        else if (under >= 14 && bright(i) >= rowSky[y] - 10) sky[i] = 1
        below[i] = under
      }
    }
    /* A wisp right above a roof peak has the roof under it, but open sky just to
       the side. It is let in only from the sky through soft edges, so a white
       wall (hard edge) and a snowy peak (nothing but slope beside it) stay land. */
    const soft = (i) => {
      for (let k = 0; k < 3; k++) if (Math.abs(bl[(i + 1) * 3 + k] - bl[(i - 1) * 3 + k]) + Math.abs(bl[(i + w) * 3 + k] - bl[(i - w) * 3 + k]) >= 24) return false
      return true
    }
    s = e = 0
    for (let i = w; i < n - w; i++) if (sky[i] && (!sky[i - 1] || !sky[i + 1] || !sky[i - w] || !sky[i + w])) q[e++] = i
    while (s < e && e < n - 4) {
      const i = q[s++]
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        const x = j % w, y = (j / w) | 0
        if (y < 1 || y > h - 2 || x < 1 || x > w - 2 || sky[j] || bright(j) < rowSky[y] - 10 || !soft(j)) continue
        let side = 0
        for (let o = -108; o <= 108 && side < 46; o += 12) side = Math.max(side, below[y * w + clamp(x + o, 0, w - 1)])
        if (side >= 46) { sky[j] = 1; q[e++] = j }
      }
    }
    /* crumbs of cloud left behind, too small to be anything standing there */
    const seenAt = new Uint8Array(n)
    for (let i0 = 0; i0 < n; i0++) {
      if (sky[i0] || seenAt[i0]) continue
      s = e = 0; q[e++] = i0; seenAt[i0] = 1
      let touches = false
      while (s < e) {
        const i = q[s++], x = i % w
        if (i >= n - w) touches = true
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !sky[j] && !seenAt[j]) { seenAt[j] = 1; q[e++] = j }
      }
      if (!touches) for (let t = 0; t < e; t++) sky[q[t]] = 1
    }
  }
  for (let i = 0; i < w * 3; i++) if (sky[i + w * 3]) sky[i] = 1

  /* Soften the edge: within a few pixels of the sky, how far the colour is from
     the sky beside it decides how solid it is. Keeps leaves and wires natural. */
  const row = []
  let last = null
  for (let y = 0; y < h; y++) {
    let r = 0, g = 0, b = 0, k = 0
    for (let x = 0; x < w; x++) { const i = y * w + x; if (sky[i]) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; k++ } }
    if (k > w * 0.04) last = [r / k, g / k, b / k]
    row.push(last)
  }
  const near = blur(sky, w, h, 1, 3), a = new Uint8ClampedArray(n)
  for (let i = 0; i < n; i++) {
    if (sky[i]) continue
    const c = row[(i / w) | 0]
    if (near[i] < 0.05 || !c) { a[i] = 255; continue }
    a[i] = (Math.hypot(d[i * 4] - c[0], d[i * 4 + 1] - c[1], d[i * 4 + 2] - c[2]) - 16) * 9
  }
  return a
}

async function readPhoto(url) {
  /* A copy the picker already loaded without permission to read its pixels can
     sit in the browser's cache, so a refusal is retried past the cache. */
  const get = async (cacheMode) => {
    const res = await fetch(url, { mode: 'cors', cache: cacheMode, signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`photo ${res.status}`)
    return res.blob()
  }
  const blob = await get('default').catch(() => get('reload'))
  const bmp = await createImageBitmap(blob)
  const s = Math.max(READ_W / bmp.width, READ_H / bmp.height), w = Math.round(bmp.width * s), h = Math.round(bmp.height * s)
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })
  x.imageSmoothingQuality = 'high'
  x.drawImage(bmp, 0, 0, w, h)
  const out = { nw: bmp.width, nh: bmp.height, w, h, px: x.getImageData(0, 0, w, h) }
  bmp.close?.()
  return out
}

/* A photo whose pixels may not be read can still be measured and shown. */
const measureOnly = (url) => new Promise((done) => {
  const img = new Image()
  img.onload = () => done({ nw: img.naturalWidth || 3, nh: img.naturalHeight || 4 })
  img.onerror = () => done({ nw: 3, nh: 4 })
  img.src = url
})

/** The photo, read once: { nw, nh, w, h, px, a } (a: its sky), or only its size when it can't be read. */
export function loadPhoto(url) {
  if (cache.has(url)) return cache.get(url)
  const job = (async () => {
    try {
      const p = await readPhoto(url)
      return { ...p, a: findForeground(p.px.data, p.w, p.h) }
    } catch (err) {
      console.warn('[skyline] this photo could not be read:', err.message)
      cache.delete(url)
      return measureOnly(url)
    }
  })()
  cache.set(url, job)
  if (cache.size > KEEP) cache.delete(cache.keys().next().value)
  return job
}

/** Adds what is near and what is far. The AI's answer is kept with the photo. */
export async function addDepth(photo) {
  if (!photo?.px || photo.near !== undefined) return photo
  photo.near = await (photo.reading ??= readDepth(photo.px))
  return photo
}

/* ── colour ─────────────────────────────────────────────────────────────── */
const CREAM = '#F8F4EE'
const rgbOf = (hex) => {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(hex || '').trim())
  if (!m) return [30, 38, 45]
  const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1]
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
}
export const lum = (c) => {
  const f = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]
}
export const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
/* The brand colour taken down to ink: dark enough to read on a pale sky, with
   enough of the brand left to belong to the client. */
export function inkFrom(hex) {
  const c = rgbOf(hex), l = lum(c), k = l > 0.022 ? Math.sqrt(0.022 / l) : 1
  return '#' + c.map(v => Math.round(clamp(v * k, 10, 74)).toString(16).padStart(2, '0')).join('')
}

/* ── words ──────────────────────────────────────────────────────────────── */
/** Two lines as even as they can be, never parting a number from its word: "Enjoy" / "10% Off". */
export function splitHeadline(text, measure = (s) => s.length) {
  const words = String(text || '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').trim().split(/\s+/).filter(Boolean)
  if (words.length < 2) return [words.join(' ')]
  let best = null
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ')
    const parted = /^[$£€]?\d[\d.,]*[%+]?$/.test(words[i - 1]) ? 1e6 : 0
    const score = Math.max(measure(a), measure(b)) + parted
    if (!best || score < best.score) best = { score, lines: [a, b] }
  }
  return best.lines
}

/* ── layout ─────────────────────────────────────────────────────────────── */

/* The sky's own colour at every point of the photo, carried on behind whatever
   crosses it: first from the open sky, then also from the sky seen through gaps
   (between a wheel's spokes, through branches). Worked out at a quarter size. */
function skyColour(photo) {
  if (photo.tint !== undefined) return photo.tint
  const q = 4, w = Math.floor(photo.w / q), h = Math.floor(photo.h / q), n = w * h, d = photo.px.data
  const col = new Float32Array(n * 3), open = new Float32Array(n), rough = new Float32Array(n)
  let seen = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x
    let lo = 999, hi = -1
    for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) {
      const i = (y * q + a) * photo.w + x * q + b, v = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]
      for (let k = 0; k < 3; k++) col[o * 3 + k] += d[i * 4 + k] / (q * q)
      if (photo.a[i] < 60) open[o] += 1 / (q * q)
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
    rough[o] = hi - lo; open[o] = open[o] > 0.9 ? 1 : 0; seen += open[o]
  }
  if (seen < n * 0.04) return (photo.tint = null)
  const spread = (mask, r) => {
    const m = blur(mask, w, h, 1, r), c = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = col[i * 3 + k] * mask[i]
    const s = blur(c, w, h, 3, r)
    return { m, at: (i, k) => s[i * 3 + k] / m[i] }
  }
  const wide = spread(open, Math.round(w / 9)), gaps = Float32Array.from(open)
  for (let i = 0; i < n; i++) if (!gaps[i] && wide.m[i] > 1e-3 && rough[i] < 16 && photo.near[(Math.min(photo.h - 1, ((i / w) | 0) * q + 2)) * photo.w + (i % w) * q + 2] <= 40
    && Math.hypot(col[i * 3] - wide.at(i, 0), col[i * 3 + 1] - wide.at(i, 1), col[i * 3 + 2] - wide.at(i, 2)) < 52) gaps[i] = 1
  const close = spread(gaps, 7), out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const f = close.m[i] > 0.04 ? close : wide; for (let k = 0; k < 3; k++) out[i * 3 + k] = f.m[i] > 1e-3 ? f.at(i, k) : -1 }
  return (photo.tint = { q, w, h, c: out })
}

/* Sharpens the AI's soft outline to the photo's own edges (a guided filter):
   inside each small patch the mask follows the photo's light and dark. */
function sharpen(mask, guide, w, h, r) {
  const n = w * h, mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o }
  const box = (a) => blur(a, w, h, 1, r)
  const mg = box(guide), mm = box(mask), gm = box(mul(guide, mask)), gg = box(mul(guide, guide)), A = new Float32Array(n), B = new Float32Array(n)
  for (let i = 0; i < n; i++) { A[i] = (gm[i] - mg[i] * mm[i]) / (gg[i] - mg[i] * mg[i] + 4e-4); B[i] = mm[i] - A[i] * mg[i] }
  const ma = box(A), mb = box(B), o = new Float32Array(n)
  for (let i = 0; i < n; i++) o[i] = clamp(((ma[i] * guide[i] + mb[i]) - 0.42) / 0.2, 0, 1)
  return o
}

/**
 * @param photo    from loadPhoto, with addDepth when its sky is not enough
 * @param W,H      the header, in email pixels
 * @param minTop   the highest the headline may start: under the logo and small line
 * @param maxBottom the lowest it may end: above the button
 * @param font     { family, weight, italic } of the headline
 * @param sizeBy   the Text size slider, 1 is the automatic size
 * @param nudge    the Vertical spacing slider, in pixels from the automatic place
 * @param x,y,zoom the photo's own sliders, same meaning as every other photo
 * Returns { ok: false, needsDepth: true } when the sky alone can't do it and
 * the AI has not been asked yet.
 */
export function layoutBehind({ photo, headline, font, brandColor, W = 600, H = 772, minTop = 160, maxBottom = 650, sizeBy = 1, nudge = 0, x = 0, y = 0, zoom = 1 }) {
  if (!photo || !String(headline || '').trim()) return { ok: false }

  // the photo covering the header, as object-fit:cover would draw it
  const s  = Math.max(W / photo.nw, H / photo.nh) * Math.max(1, Number(zoom) || 1)
  const dw = photo.nw * s
  let   dh = photo.nh * s
  const left = -(dw - W) * clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const readable = !!photo.px, k = readable ? photo.w / dw : 1       // email pixels to read pixels
  let grow = null                                                    // extra sky, when it is a little short
  const at = (px, py) => {                                           // index in the read photo, or -1
    if (grow) py = py < grow.to ? py * grow.band / grow.to : py - (grow.to - grow.band)
    const mx = ((px - left) * k) | 0, my = (py * k) | 0
    return mx < 0 || my < 0 || mx >= photo.w || my >= photo.h ? -1 : my * photo.w + mx
  }
  const lightAt = (px, py) => { const i = at(px, py) * 4; return i < 0 ? 0 : 0.3 * photo.px.data[i] + 0.59 * photo.px.data[i + 1] + 0.11 * photo.px.data[i + 2] }

  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const face = (z, i) => `${font.italic && i ? 'italic ' : ''}${font.weight} ${z}px ${font.family}`
  c.font = face(100, 0)
  const lines = splitHeadline(headline, (t) => c.measureText(t).width)
  const widest = (z) => Math.max(...lines.map((t, i) => { c.font = face(z, i); return c.measureText(t).width }))

  /* One size of the headline as ink, so letters are measured by what shows and
     not by the font's own idea of its height. The line gap opens until a tail
     on the first line clears the second. */
  const inks = new Map()
  const inkAt = (z) => {
    if (inks.has(z)) return inks.get(z)
    const cw = W, ch = Math.ceil(z * 2.1)
    c.canvas.width = cw; c.canvas.height = ch
    const drawn = lines.map((t, i) => {
      c.clearRect(0, 0, cw, ch); c.font = face(z, i); c.textAlign = 'center'; c.fillText(t, W / 2, z)
      const d = c.getImageData(0, 0, cw, ch).data, pts = []
      let top = ch, bottom = 0
      for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) if (d[(py * cw + px) * 4 + 3] > 110) { if (py < top) top = py; bottom = py; if (!((px | py) & 1)) pts.push(px, py - z) }
      return { top: top - z, bottom: bottom - z, pts }
    })
    let gap = z * 0.94
    if (drawn[1]) {
      const low = new Int16Array(cw).fill(-9999), high = new Int16Array(cw).fill(9999), p0 = drawn[0].pts, p1 = drawn[1].pts
      for (let i = 0; i < p0.length; i += 2) if (p0[i + 1] > low[p0[i]]) low[p0[i]] = p0[i + 1]
      for (let i = 0; i < p1.length; i += 2) if (p1[i + 1] < high[p1[i]]) high[p1[i]] = p1[i + 1]
      for (let px = 8; px < cw - 8; px++) for (let o = -8; o <= 8; o++) if (low[px] > -9000 && high[px + o] < 9000) gap = Math.max(gap, low[px] - high[px + o] + z * 0.1)
    }
    const foot = drawn[drawn.length - 1], head = drawn[1] ? drawn[0] : null
    let l = cw, r = 0
    for (const { pts } of drawn) for (let i = 0; i < pts.length; i += 2) { if (pts[i] < l) l = pts[i]; if (pts[i] > r) r = pts[i] }
    const ink = { z, gap: head ? gap : 0, top: drawn[0].top, foot, head, l, r }
    ink.tall = ink.gap + foot.bottom - ink.top
    inks.set(z, ink)
    return ink
  }
  /* How much of a line something covers when its baseline is at b. */
  const cover = (line, b, inFront) => {
    const hid = new Float32Array(Math.ceil(W / 30)), all = new Float32Array(Math.ceil(W / 30)), p = line.pts
    let h = 0, n = 0
    const step = Math.max(1, Math.floor(p.length / 2 / 1800)) * 2
    for (let i = 0; i < p.length; i += step) { const col = (p[i] / 30) | 0; all[col]++; n++; if (inFront(p[i], b + p[i + 1])) { hid[col]++; h++ } }
    let worst = 0
    for (let i = 0; i < all.length; i++) if (all[i] > n / 90) worst = Math.max(worst, hid[i] / all[i])
    return { share: n ? h / n : 0, worst }
  }

  const slide = Number(y) || 0
  const panFor = (auto, max) => slide > 0 ? auto * (1 - Math.min(200, slide) / 200) : auto + (max - auto) * Math.min(200, -slide) / 200

  /* 1. Enough open sky: big type in it, its foot behind the land. */
  const bySky = () => {
    if (!readable) return null
    const solid = (px, py) => { const i = at(px, py); return i < 0 ? (py * k >= photo.h ? 255 : 0) : photo.a[i] }
    const skyline = (from, to, share) => {
      const line = []
      for (let px = from; px < to; px += 3) { let run = 0, py = 2; for (; py < dh; py += 2) { run = solid(px, py) > 150 ? run + 1 : 0; if (run >= 3) { py -= 4; break } } line.push(py) }
      line.sort((a, b) => a - b)
      return line[Math.floor(line.length * share)]
    }
    const want = minTop + 196, land = skyline(64, W - 64, 0.1), was = dh
    if (land < want) {
      const first = skyline(0, W, 0), band = Math.min(first - 4, land * 0.86), need = want - land
      if (band < 60 || need > W * 0.34 || (band + need) / band > 2.6) return null
      grow = { band, to: band + need }
      dh += need
    }
    const inFront = (px, py) => solid(px, py) > 128
    /* the lowest place that still reads: a little of the foot hidden, never much of any one letter */
    const settle = (ink) => {
      let best = null
      for (let b = -ink.top; b + ink.gap + ink.foot.bottom < dh; b += 2) {
        const v = cover(ink.foot, b + ink.gap, inFront)
        if (v.share > 0.08 || v.worst > 0.3) break
        best = { b, ...v }
      }
      return best
    }
    const maxPan = Math.max(0, dh - H)
    const place = (ink) => {
      const spot = settle(ink)
      if (!spot) return null
      const pan = panFor(clamp(spot.b + ink.top - minTop, 0, maxPan), maxPan)
      return { ink, b: spot.b - pan, pan }
    }
    let pick = null
    for (let z = 132; z >= 50 && !pick; z -= 2) {
      if (widest(z) > W - 84) continue
      const p = place(inkAt(z))
      if (p && p.b + p.ink.top >= minTop - 1) pick = p
    }
    if (!pick) { grow = null; dh = was; return null }
    if (sizeBy !== 1) {
      let z = Math.round(pick.ink.z * sizeBy)
      while (z > 24 && widest(z) > W - 48) z--
      pick = place(inkAt(z)) || pick
    }
    return { ...pick, front: (px, py) => solid(px, py) / 255, how: 'sky' }
  }

  /* 2. Any other photo: the AI's near and far. Every place from the small line to
     the button is tried at several sizes and depths, and the best one is big,
     easy to read, and has something standing in front of its foot. */
  const byDepth = () => {
    if (!photo.near) return null
    const G = 3, gw = Math.ceil(W / G), maxPan = Math.max(0, dh - H)
    const near = (px, py) => { const i = at(px, py); return i < 0 ? 255 : photo.near[i] }
    /* Thin things against the sky (a wheel's spokes, rigging, branches) are too
       fine for the AI's outline. It still says what is far off, and there the
       sky's own colour tells the rest: whatever isn't it stands in front. */
    const tint = skyColour(photo)
    const offSky = (px, py) => {
      if (!tint) return 1
      const i = at(px, py)
      if (i < 0) return 1
      if (photo.near[i] > 40) return 1
      const o = (Math.min(tint.h - 1, ((i / photo.w) | 0) / tint.q | 0) * tint.w + Math.min(tint.w - 1, (i % photo.w) / tint.q | 0)) * 3, c3 = tint.c, d = photo.px.data
      if (c3[o] < 0) return 1
      /* two thirds solid: the words show faintly through, so they still read */
      return 0.66 * clamp((Math.hypot(d[i * 4] - c3[o], d[i * 4 + 1] - c3[o + 1], d[i * 4 + 2] - c3[o + 2]) - 62) / 40, 0, 1)
    }
    let best = null
    const pans = slide || maxPan < 24 ? [panFor(maxPan / 2, maxPan)] : [0, 0.25, 0.5, 0.75, 1].map(v => v * maxPan)
    for (const pan of pans) {
      const rows = Math.ceil(H / G), N = new Uint8Array(gw * rows), S = new Uint8ClampedArray(gw * rows), L = new Float32Array(gw * rows)
      for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < gw; gx++) { N[gy * gw + gx] = near(gx * G + 1, pan + gy * G + 1); L[gy * gw + gx] = lightAt(gx * G + 1, pan + gy * G + 1); S[gy * gw + gx] = 380 * offSky(gx * G + 1, pan + gy * G + 1) }
      /* thin things (spokes, rails, rigging) can cross a letter and leave it
         readable, so only what is still there after shaving 3px off each side counts as hiding it */
      const shave = (A) => { const o = new Uint8Array(A.length); for (let gy = 1; gy < rows - 1; gy++) for (let gx = 1; gx < gw - 1; gx++) { let m = 255; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m = Math.min(m, A[(gy + a) * gw + gx + b]); o[gy * gw + gx] = m } return o }
      const solidN = shave(N), solidS = shave(S)
      const g = (A, px, py) => A[clamp((py / G) | 0, 0, rows - 1) * gw + clamp((px / G) | 0, 0, gw - 1)]
      let big = 132
      while (big > 50 && widest(big) > W - 84) big -= 2
      for (const share of [1, 0.88, 0.76]) {
        const z = Math.max(48, Math.round(big * share)), ink = inkAt(z)
        for (let top = minTop; top + ink.tall <= maxBottom; top += 8) {
          const b = top - ink.top, x0 = Math.max(0, ink.l / G | 0), x1 = Math.min(gw, ink.r / G | 0), y0 = top / G | 0, y1 = Math.min(rows, (top + ink.tall) / G | 0)
          let sum = 0, sq = 0, n = 0
          const hist = new Float32Array(256)
          for (let gy = y0; gy < y1; gy += 2) for (let gx = x0; gx < x1; gx += 2) { const v = L[gy * gw + gx]; sum += v; sq += v * v; n++; hist[N[gy * gw + gx]]++ }
          const busy = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2))
          const base = 1.15 * z / 132 - 0.8 * (top - minTop) / 300 - 0.5 * Math.min(1, busy / 70) - (maxPan ? 0.12 * Math.abs(pan / maxPan - 0.5) : 0)
          if (!best || base > best.score) best = { score: base, ink, b, pan, cut: 999 }
          {
            const foot = cover(ink.foot, b + ink.gap, (px, py) => g(solidS, px, py) > 128), any = cover(ink.foot, b + ink.gap, (px, py) => g(S, px, py) > 128)
            const one = ink.head ? cover(ink.head, b, (px, py) => g(solidS, px, py) > 128) : { share: 0, worst: 0 }
            if (foot.share <= 0.16 && foot.worst <= 0.45 && any.share >= 0.02 && any.share <= 0.3 && one.share <= 0.12 && one.worst <= 0.45) {
              const score = base + 0.72 * Math.min(1, any.share / 0.08) - 2 * Math.max(0, any.share - 0.14) - 1.6 * one.share - 0.9 * Math.max(0, foot.share - 0.1)
              if (score > best.score) best = { score, ink, b, pan, cut: -1 }
            }
          }
          for (const cut of [4, 7, 11, 16, 23, 32, 43, 56, 71, 88, 107, 128, 151, 176, 203]) {
            const foot = cover(ink.foot, b + ink.gap, (px, py) => g(solidN, px, py) > cut)
            if (foot.share > 0.2 || foot.worst > 0.5) continue
            const any = cover(ink.foot, b + ink.gap, (px, py) => g(N, px, py) > cut)
            if (any.share < 0.025 || any.share > 0.45) continue
            if (ink.head) { const top1 = cover(ink.head, b, (px, py) => g(solidN, px, py) > cut); if (top1.share > 0.07 || top1.worst > 0.3) continue }
            let unsure = 0                                           // parts too close to the cut to call near or far
            const band = Math.max(1, cut * 0.12)
            for (let v = Math.max(0, Math.floor(cut - band)); v <= Math.min(255, cut + band); v++) unsure += hist[v]
            const score = base + 0.5 * Math.min(1, any.share / 0.08) - 0.7 * Math.min(0.6, unsure / n) - 0.9 * Math.max(0, foot.share - 0.1)
            if (score > best.score) best = { score, ink, b, pan, cut }
          }
        }
      }
    }
    if (!best) return null
    if (sizeBy !== 1) { let z = Math.round(best.ink.z * sizeBy); while (z > 24 && widest(z) > W - 48) z--; const ink = inkAt(z); best = { ...best, ink, b: best.b + best.ink.gap - ink.gap } }
    if (best.cut === -1) return { ...best, how: 'depth', front: offSky }
    const soft = Math.max(2, best.cut * 0.2)
    return { ...best, how: best.cut === 999 ? 'clear' : 'depth', front: best.cut === 999 ? null : (px, py) => clamp((near(px, py) - best.cut + soft) / (2 * soft), 0, 1), rough: true }
  }

  let p = bySky()
  if (!p && readable && photo.near === undefined) return { ok: false, needsDepth: true }
  p ??= byDepth()
  if (!p) {                                                          // the AI could not run: same header, nothing in front
    let z = 132
    while (z > 40 && widest(z) > W - 84) z -= 2
    const ink = inkAt(Math.round(z * sizeBy)), maxPan = Math.max(0, dh - H)
    p = { ink, b: minTop - ink.top, pan: panFor(maxPan / 2, maxPan), front: null, how: 'clear' }
  }
  const { ink, pan } = p, b = p.b + nudge

  // the photo around the words decides dark or light type, and whether it needs help
  const sum = [0, 0, 0]
  let n = 0, li = 0, lq = 0
  if (readable) for (let py = Math.max(0, b + ink.top - 60); py < b + ink.gap; py += 6) for (let px = 60; px < W - 60; px += 6) {
    const i = at(px, py + pan)
    if (i < 0 || (p.front && p.front(px, py + pan) > 0.5)) continue
    const d = photo.px.data, v = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]
    sum[0] += d[i * 4]; sum[1] += d[i * 4 + 1]; sum[2] += d[i * 4 + 2]; li += v; lq += v * v; n++
  }
  const busy = n ? Math.sqrt(Math.max(0, lq / n - (li / n) ** 2)) : 40
  const behind = n ? lum(sum.map(v => v / n)) : 0.2, inkColor = inkFrom(brandColor)
  const dark = contrast(lum(rgbOf(inkColor)), behind), light = contrast(lum(rgbOf(CREAM)), behind)
  const color = dark >= light * (p.how === 'sky' ? 1.2 : 1.5) ? inkColor : CREAM     // over detail, light type on a shaded photo reads best
  const ratio = color === CREAM ? light : dark
  const wash = clamp((ratio >= 4.5 ? 0 : (4.5 - ratio) * 0.14 + (p.how === 'sky' ? 0.04 : 0.1)) + (p.how === 'sky' ? 0 : clamp((busy - 14) / 150, 0, 0.22)), 0, 0.44)

  // how light the photo is behind the logo, so a logo nobody could see can be recoloured
  let top = 0, m0 = 0
  if (readable) for (let py = 24; py < minTop - 24; py += 5) for (let px = 190; px < 410; px += 5) { const i = at(px, py + pan); if (i >= 0) { const d = photo.px.data; top += lum([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); m0++ } }
  const topLight = m0 ? (top / m0) * (1 - wash) + lum(rgbOf(color === CREAM ? inkColor : CREAM)) * wash : null

  /* what comes back in front of the words: a small picture, only as big as they are */
  const words = { l: Math.max(0, Math.floor(ink.l - 8)), r: Math.min(W, Math.ceil(ink.r + 8)), t: Math.max(0, Math.floor(b + ink.top - 12)), b: Math.min(H, Math.ceil(b + ink.gap + ink.foot.bottom + 12)) }
  let maskUrl = null
  if (p.front) {
    const Z = 2, mw = (words.r - words.l) * Z, mh = (words.b - words.t) * Z
    let m = new Float32Array(mw * mh)
    for (let my = 0; my < mh; my++) for (let mx = 0; mx < mw; mx++) m[my * mw + mx] = p.front(words.l + mx / Z, words.t + my / Z + pan)
    /* A patch the AI can't call near or far would leave a letter half faded. Each
       joined-up patch is judged whole: clearly in front, or not there at all. */
    const settle = (a) => {
      const seen = new Uint8Array(a.length), q = new Int32Array(a.length)
      for (let i0 = 0; i0 < a.length; i0++) {
        if (seen[i0] || a[i0] < 0.12) continue
        let s0 = 0, e0 = 0, sure = 0
        q[e0++] = i0; seen[i0] = 1
        while (s0 < e0) { const i = q[s0++], mx = i % mw; if (a[i] > 0.9) sure++; for (const j of [mx ? i - 1 : -1, mx < mw - 1 ? i + 1 : -1, i - mw, i + mw]) if (j >= 0 && j < a.length && !seen[j] && a[j] >= 0.12) { seen[j] = 1; q[e0++] = j } }
        if (sure < e0 * 0.6) for (let k0 = 0; k0 < e0; k0++) a[q[k0]] = 0
      }
      return a
    }
    if (p.rough) { const guide = new Float32Array(m.length); for (let my = 0; my < mh; my++) for (let mx = 0; mx < mw; mx++) guide[my * mw + mx] = lightAt(words.l + mx / Z, words.t + my / Z + pan) / 255; m = settle(sharpen(m, guide, mw, mh, 5)) }
    else m = blur(m, mw, mh, 1, 1)
    c.canvas.width = mw; c.canvas.height = mh
    const img = c.createImageData(mw, mh)
    for (let i = 0; i < m.length; i++) img.data[i * 4 + 3] = Math.round(clamp(m[i], 0, 1) * 17) * 15
    c.putImageData(img, 0, 0)
    maskUrl = c.canvas.toDataURL('image/png')
  }

  return {
    ok: true, W, H, how: p.how, color, topLight, light: color === CREAM, wash, washColor: color === CREAM ? inkColor : CREAM, shadow: p.how !== 'sky' && busy > 18,
    size: ink.z, lines, baselines: lines.map((_, i) => Math.round((b + i * ink.gap) * 10) / 10),
    photo: { left, top: -pan, width: dw, height: photo.nh * s, grow }, words, maskUrl,
  }
}

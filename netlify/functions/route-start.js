/**
 * POST /.netlify/functions/route-start
 * Body: { imageUrl }
 *
 * Welcome Email 4's map line starts at the property, the way a route on a map
 * starts from where you stay. Claude looks at the header photo once and says
 * where the stay itself is (a tent, cabin, villa, lodge, hotel or resort). When
 * none shows, it gives a calm spot on the ground, a path, a deck or water, well
 * away from people, so the line never starts on someone.
 *
 * Returns: { x, y, property, what } with x and y in percent of the whole photo
 * (the AI answers in pixels of a small copy whose size it is told),
 * or { error } (the email then keeps the line's usual starting point).
 */
import Anthropic from '@anthropic-ai/sdk'
import { withAuth } from './_auth.js'

const MODEL = 'claude-haiku-5-5'
/* The same small copy the weekly AI email reads: GoHighLevel's image service, 480 wide. */
const small = (url) => `https://images.leadconnectorhq.com/image/f_webp/q_75/r_480/u_${url}`
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['property', 'x', 'y', 'what'],
  properties: { property: { type: 'boolean' }, x: { type: 'number' }, y: { type: 'number' }, what: { type: 'string' } },
}
const ASK = `This photo is the header of a hotel's email. A thin line will start at one point on it and run down out of the bottom of the photo, like a route on a map that starts from where the guest stays.

Give the point where the line should start, as x and y in pixels of this photo, from its top left corner.
- If the place to stay can be seen (a tent, cabin, villa, lodge, hotel building or the resort), start the line where you would step off it: at its foot, the edge of its deck or porch, or the path or ground right beside it, a few steps away. It should touch the place or sit just next to it, never in the middle of its roof or walls. Set property to true.
- If no building to stay in can be seen, put the point on a calm spot of ground, a path, a deck, sand or water, at least a tenth of the photo's width away from any person or animal, and set property to false.
- The point must keep clear of people: at least a twentieth of the photo's width from any person, even when the stay is partly behind them (then use a part of it further from them).
- From the point, the line runs down to the bottom edge of the photo, drifting a little to the left. That way down must not cross any person either: choose a point with clear ground, deck, water or building below it.
- Never on a person, a face, a bag, an animal or the sky. Prefer the lower two thirds of the photo, since a headline sits over the top.
what: a few words naming the spot, for example "the path by the cabin's deck" or "the boardwalk".`

const cache = new Map()     // a photo at a given address never changes

/* The photo's size, read from its header: the AI places a point exactly when it is told the size in pixels. */
function sizeOf(b) {
  const s = (i, n) => b.toString('latin1', i, i + n)
  if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') {
    const t = s(12, 4)
    if (t === 'VP8 ') return { w: (b[26] | b[27] << 8) & 0x3fff, h: (b[28] | b[29] << 8) & 0x3fff }
    if (t === 'VP8L') return { w: 1 + (((b[22] & 0x3f) << 8) | b[21]), h: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)) }
    if (t === 'VP8X') return { w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) }
  }
  if (b[0] === 0x89 && s(1, 3) === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1], len = b.readUInt16BE(i + 2)
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }
    i += 2 + len
  }
  return null
}

const rawHandler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' }
  try {
    const { imageUrl } = JSON.parse(event.body || '{}')
    if (!/^https?:\/\//.test(imageUrl || '')) return json(400, { error: 'imageUrl is required' })
    if (cache.has(imageUrl)) return json(200, cache.get(imageUrl))
    let res = await fetch(small(imageUrl), { signal: AbortSignal.timeout(8_000) }).catch(() => null)
    if (!res?.ok) res = await fetch(imageUrl, { signal: AbortSignal.timeout(12_000) }).catch(() => null)
    const type = (res?.headers.get('content-type') || '').split(';')[0]
    if (!res?.ok || !/^image\/(webp|jpeg|png|gif)$/.test(type)) return json(200, { error: 'the photo could not be read' })
    const buf = Buffer.from(await res.arrayBuffer()), dim = sizeOf(buf), data = buf.toString('base64')
    if (!dim?.w || !dim?.h) return json(200, { error: 'the photo could not be read' })
    const msg = await new Anthropic().beta.messages.create({
      model: MODEL, max_tokens: 2000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: type, data } }, { type: 'text', text: `This photo is ${dim.w} pixels wide and ${dim.h} pixels tall. ${ASK}` }] }],
    })
    const r = JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''))
    if (!(r.x >= 0 && r.x <= dim.w && r.y >= 0 && r.y <= dim.h)) { console.warn('[route-start] unusable', JSON.stringify(r)); return json(200, { error: 'no usable answer' }) }
    const out = { x: Math.round(r.x / dim.w * 1000) / 10, y: Math.round(r.y / dim.h * 1000) / 10, property: !!r.property, what: String(r.what || '').slice(0, 80) }
    if (cache.size > 300) cache.clear()
    cache.set(imageUrl, out)
    return json(200, out)
  } catch (err) {
    console.warn('[route-start]', err.message)
    return json(200, { error: 'the photo could not be read' })
  }
}
const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const handler = withAuth(rawHandler)
export { rawHandler }

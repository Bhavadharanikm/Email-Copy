/**
 * POST /.netlify/functions/wf-snapshot-captions
 * Body: { photos: [url, url], words }
 *
 * Welcome Email 8's two snapshots get a short caption each along their white edge,
 * written by Claude from what each photo shows and the email's own words (Pooja,
 * 18 December 2026: no empty white bottoms on the prints). Writes nothing anywhere:
 * the studio keeps the captions with the email's editor settings, where they can be changed.
 * Returns { first, second }, or { error } in plain words.
 */
import Anthropic from '@anthropic-ai/sdk'
import { withAuth } from './_auth.js'

const MODEL = 'claude-sonnet-5-5'
const small = (u) => /leadconnectorhq|filesafe|msgsndr/.test(u || '') ? `https://images.leadconnectorhq.com/image/f_jpeg/q_75/r_800/u_${u}`
  : /\/storage\/v1\/object\/public\//.test(u || '') ? `${u.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/')}${u.includes('?') ? '&' : '?'}width=800&quality=75` : u
const SCHEMA = { type: 'object', additionalProperties: false, required: ['first', 'second'], properties: { first: { type: 'string' }, second: { type: 'string' } } }

const rawHandler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' }
  try {
    const { photos = [], words = '' } = JSON.parse(event.body || '{}')
    if (photos.length < 2 || !photos[0] || !photos[1]) return json(400, { error: 'Two photos are needed' })
    const res = await new Anthropic().messages.create({
      model: MODEL, max_tokens: 300, output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [
        { type: 'text', text: 'Photo 1:' }, { type: 'image', source: { type: 'url', url: small(photos[0]) } },
        { type: 'text', text: 'Photo 2:' }, { type: 'image', source: { type: 'url', url: small(photos[1]) } },
        { type: 'text', text: `These two photos are the snapshots (polaroids) in the header of a hotel's welcome email that helps a guest pick their dates. The email says:\n${String(words).slice(0, 1500)}\n\nWrite one short caption for each polaroid, as if written along its white edge: 2 to 5 words, sentence case, warm and plain, saying only what that photo shows (no invented names, places or facts). No em dashes, no exclamation marks, no quotation marks, no commas.` },
      ] }],
    })
    const out = JSON.parse(res.content.find(b => b.type === 'text')?.text || '{}')
    return json(200, { first: String(out.first || '').trim(), second: String(out.second || '').trim() })
  } catch (err) {
    console.warn('[wf-snapshot-captions]', err.message)
    return json(200, { error: 'The AI could not write the captions just now' })
  }
}
const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const handler = withAuth(rawHandler)
export { rawHandler }

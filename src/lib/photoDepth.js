/**
 * photoDepth — how near or far every part of a photo is, worked out by AI in
 * the browser the moment somebody picks the photo. Nothing is prepared ahead,
 * and the photo is not sent anywhere.
 *
 * Welcome Flow Email 1 uses it to set the headline into any photo: what is near
 * (a boat, a wheel, a chair, a person) comes in front of the words and what is
 * far stays behind them.
 *
 * The model is Depth Anything V2 Small (Apache 2.0, 27 MB). The browser keeps
 * it after the first time, so only somebody's first photo waits for it.
 */
let worker = null, next = 1
const waiting = new Map()

function ask(message, transfer = []) {
  if (!worker) {
    worker = new Worker(new URL('./photoDepth.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => { waiting.get(data.id)?.(data); waiting.delete(data.id) }
    worker.onerror = (e) => { for (const done of waiting.values()) done({ error: e.message || 'worker stopped' }); waiting.clear(); worker?.terminate(); worker = null }
  }
  return new Promise(done => { const id = next++; waiting.set(id, done); worker.postMessage({ id, ...message }, transfer) })
}

/** Start the download early, while somebody is still looking around. */
export const warmDepth = () => { ask({}).catch(() => {}) }

/**
 * 0 (farthest) to 255 (nearest) for each pixel of an ImageData, or null when
 * the AI can't run. It gives up after a minute and a half, so a slow first
 * download never holds an email back.
 */
export async function readDepth(px) {
  try {
    const copy = new Uint8ClampedArray(px.data)
    const res = await Promise.race([ask({ pixels: copy.buffer, w: px.width, h: px.height }, [copy.buffer]), new Promise(r => setTimeout(() => r({ error: 'took too long' }), 90_000))])
    if (res.error) throw new Error(res.error)
    return res.near
  } catch (err) {
    console.warn('[photoDepth] the AI could not read this photo:', err.message)
    return null
  }
}

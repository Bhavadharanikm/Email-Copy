/* The AI side of photoDepth, off the page's own thread so the studio never freezes while a photo is read. */
import { pipeline, env, RawImage } from '@huggingface/transformers'

env.allowLocalModels = false
let reader = null
const getReader = () => (reader ??= pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small', { device: 'wasm', dtype: 'q8' })
  .catch(err => { reader = null; throw err }))

self.onmessage = async ({ data: { id, pixels, w, h } }) => {
  try {
    const read = await getReader()
    if (!pixels) return self.postMessage({ id })                              // only warming up
    const { depth } = await read(new RawImage(new Uint8ClampedArray(pixels), w, h, 4))
    const full = depth.width === w && depth.height === h ? depth : await depth.resize(w, h)
    const near = new Uint8Array(w * h), ch = full.channels
    for (let i = 0; i < near.length; i++) near[i] = full.data[i * ch]
    self.postMessage({ id, near }, [near.buffer])
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) })
  }
}

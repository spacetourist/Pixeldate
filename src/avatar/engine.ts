/* MediaPipe pipeline. Runs inside the avatar Worker (or on the main thread as a fallback). Only fetches our own
   self-hosted WASM + models from `base`; the photo is decoded and analysed locally and never sent anywhere. */
import { FilesetResolver, PoseLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision'
import { crops, describe, gate, type Lm, type Mask } from './descriptor'
import type { Result, LoadInfo } from './types'

const MAX = 1024 // analysis resolution (long side)
let ready: Promise<LoadInfo> | null = null
let pose: PoseLandmarker, seg: ImageSegmenter
let factory: unknown
const arm = () => { (globalThis as any).ModuleFactory = factory }

async function fetchBytes(url: string) {
  const t = performance.now(), r = await fetch(url)
  if (!r.ok) throw new Error(`avatar asset ${url}: HTTP ${r.status}`)
  const b = new Uint8Array(await r.arrayBuffer())
  return { b, ms: performance.now() - t }
}
/* MediaPipe tasks-vision ships a usage logger that POSTs to odml.pa.googleapis.com/v1/log (task type, timings;
   no image data, but still a call home we promised not to make). Block it: inside the avatar Worker every
   off-origin fetch is refused; on the main-thread fallback only Google's logging endpoint is, so the app is untouched. */
const blocked: string[] = []
function lockNetwork() {
  const g = globalThis as any, f = g.fetch as typeof fetch & { __pdGuard?: boolean }
  if (!f || f.__pdGuard) return
  const inWorker = typeof document === 'undefined'
  const guard: any = (input: RequestInfo | URL, init?: RequestInit) => {
    const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href)
    if (inWorker ? u.origin !== location.origin : /(^|\.)googleapis\.com$/.test(u.hostname) && /\/log\b/.test(u.pathname)) {
      blocked.push(u.origin + u.pathname); return Promise.reject(new TypeError('pixel-avatar: off-origin request blocked'))
    }
    return f(input, init)
  }
  guard.__pdGuard = true; g.fetch = guard
}
export const blockedRequests = () => blocked.slice()

export function load(base: string): Promise<LoadInfo> {
  lockNetwork()
  return ready ??= (async () => {
    const t0 = performance.now()
    const [fs, pm, sm] = await Promise.all([
      (async () => {
        // We import the (ES module) WASM loader ourselves and hand MediaPipe an empty loader path. tasks-vision
        // clears self.ModuleFactory after every task it creates and a cached ES import never re-runs, so the
        // second task would fail with "ModuleFactory not set"; re-arming it before each create avoids that and
        // works the same in a module Worker and on the main thread (where a classic <script> can't load it).
        const t = performance.now()
        const m = await import(/* @vite-ignore */ base + 'wasm/vision_wasm_module_internal.js')
        factory = m.default
        const f = { wasmLoaderPath: '', wasmBinaryPath: base + 'wasm/vision_wasm_module_internal.wasm' } as Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>
        return { f, ms: performance.now() - t }
      })(),
      fetchBytes(base + 'models/pose_landmarker_lite.task'),
      fetchBytes(base + 'models/selfie_multiclass_256x256.tflite'),
    ])
    const t1 = performance.now()
    arm()
    pose = await PoseLandmarker.createFromOptions(fs.f, { baseOptions: { modelAssetBuffer: pm.b, delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 2 })
    const t2 = performance.now()
    arm()
    seg = await ImageSegmenter.createFromOptions(fs.f, { baseOptions: { modelAssetBuffer: sm.b, delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false })
    const t3 = performance.now()
    return { ms: { fileset: fs.ms, poseModelFetch: pm.ms, segModelFetch: sm.ms, fetchAll: t1 - t0, poseInit: t2 - t1, segInit: t3 - t2, total: t3 - t0 }, bytes: { pose: pm.b.length, seg: sm.b.length }, blocked: blocked.slice() }
  })().catch(e => { ready = null; throw e })
}

function canvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c
}

export async function analyse(base: string, photo: Blob): Promise<Result> {
  const info = await load(base)
  const ms: Record<string, number> = {}
  let t = performance.now()
  const lap = (k: string) => { const n = performance.now(); ms[k] = Math.round((n - t) * 10) / 10; t = n }
  const bm0 = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  const sc = Math.min(1, MAX / Math.max(bm0.width, bm0.height)), w = Math.round(bm0.width * sc), h = Math.round(bm0.height * sc)
  const cv = canvas(w, h), cx = cv.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D
  cx.drawImage(bm0, 0, 0, w, h); bm0.close()
  const px = cx.getImageData(0, 0, w, h)
  lap('decode')
  const pr = pose.detect(cv as any)
  lap('pose')
  const lm = pr.landmarks[0] as Lm[] | undefined, world = pr.worldLandmarks[0] as Lm[] | undefined
  const size = { w, h }
  const err = gate(pr.landmarks as Lm[][])
  if (err || !lm) return { ok: false, error: err!, landmarks: lm ?? null, poses: pr.landmarks.length, size, ms, load: info, blocked: blocked.slice() }
  const box = crops(lm, w, h)
  const segment = (name: string, b: { x0: number; y0: number; w: number; h: number }): Mask => {
    const c = canvas(b.w, b.h), x = c.getContext('2d') as OffscreenCanvasRenderingContext2D
    x.putImageData(px, -b.x0, -b.y0)
    const r = seg.segment(c as any)
    const m = r.categoryMask!, src = m.getAsUint8Array()
    // descriptor maths assumes mask px == image px; resample (nearest) if MediaPipe returned another size
    let data = src.slice()
    if (m.width !== b.w || m.height !== b.h) { data = new Uint8Array(b.w * b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) data[y * b.w + x] = src[Math.floor(y * m.height / b.h) * m.width + Math.floor(x * m.width / b.w)] }
    const out = { name, x0: b.x0, y0: b.y0, w: b.w, h: b.h, data }
    r.close()
    return out
  }
  const body = segment('body', box.body); lap('segBody')
  const head = segment('head', box.head); lap('segHead')
  const d = describe({ w, h, data: px.data }, lm, world, body, head)
  lap('describe')
  return { ok: true, descriptor: d, landmarks: lm, size, masks: [body, head], ms, load: info, blocked: blocked.slice() }
}

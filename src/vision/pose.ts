import type { PoseLandmarker } from '@mediapipe/tasks-vision';

// Shipped with the app by scripts/prepare-vision.mjs, so the APK works offline.
const LOCAL_WASM = './mediapipe/';
const LOCAL_MODEL = './models/pose_landmarker_lite.task';
// Fallbacks for a web build where the local files are missing.
const CDN_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm/';
const CDN_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let cached: Promise<PoseLandmarker> | null = null;

async function exists(url: string) {
  try { const r = await fetch(url, { method: 'HEAD' }); return r.ok; } catch { return false; }
}

export function loadPose(): Promise<PoseLandmarker> {
  if (cached) return cached;
  cached = (async () => {
    const { PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const wasmBase = (await exists(LOCAL_WASM + 'vision_wasm_internal.wasm')) ? LOCAL_WASM : CDN_WASM;
    const model = (await exists(LOCAL_MODEL)) ? LOCAL_MODEL : CDN_MODEL;
    const fileset = { wasmLoaderPath: wasmBase + 'vision_wasm_internal.js', wasmBinaryPath: wasmBase + 'vision_wasm_internal.wasm' };
    const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: model, delegate },
      runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { return await make('GPU'); } catch { return await make('CPU'); }
  })();
  cached.catch(() => { cached = null; });
  return cached;
}

const NUM = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh',
  'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas', 'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas', 'dua puluh'];

let voice: SpeechSynthesisVoice | null | undefined;
export function speak(text: string) {
  try {
    const s = window.speechSynthesis; if (!s) return;
    if (voice === undefined) voice = s.getVoices().find((v) => v.lang.toLowerCase().startsWith('id')) ?? null;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/^(\d+)\./, (_, n) => `${NUM[+n] ?? n}.`));
    u.lang = 'id-ID'; u.rate = 1.08; if (voice) u.voice = voice;
    s.speak(u);
  } catch { /* speech not available */ }
}

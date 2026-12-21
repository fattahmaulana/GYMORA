// Copies the MediaPipe WASM runtime and downloads the pose model into public/,
// so the web build and the Android APK work offline. Runs before every build.
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const wasmSrc = 'node_modules/@mediapipe/tasks-vision/wasm/';

mkdirSync('public/mediapipe', { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(wasmSrc + f, 'public/mediapipe/' + f);

mkdirSync('public/models', { recursive: true });
const model = 'public/models/pose_landmarker_lite.task';
if (existsSync(model) && statSync(model).size > 1e6) {
  console.log('[vision] model present');
} else {
  try {
    const r = await fetch(MODEL_URL);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    writeFileSync(model, Buffer.from(await r.arrayBuffer()));
    console.log('[vision] model downloaded', statSync(model).size, 'bytes');
  } catch (e) {
    // Do not fail the build: the app falls back to loading the model online.
    console.warn('[vision] could not download the pose model:', e.message);
  }
}

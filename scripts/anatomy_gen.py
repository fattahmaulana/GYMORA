"""Generates src/components/anatomy.ts and a preview PNG.
All paths are drawn for the figure's left half (viewer's left) in a 200 x 420 box
and mirrored around x = 100. Shapes with mirror=False are drawn once."""
import json, sys, cairosvg

# ---------- Base silhouette (neutral skin layer under the muscles) ----------
BASE = [
    # head, neck
    "M100 8 C114 8 122 20 122 36 C122 50 114 62 100 62 C86 62 78 50 78 36 C78 20 86 8 100 8 Z",
    "M88 54 L112 54 L114 74 L86 74 Z",
    # torso + hips
    "M86 70 C72 74 58 76 48 84 C40 92 38 104 40 118 L44 132 C52 140 60 150 64 168 C66 190 66 210 64 230 "
    "L136 230 C134 210 134 190 136 168 C140 150 148 140 156 132 L160 118 C162 104 160 92 152 84 "
    "C142 76 128 74 114 70 Z",
]
BASE_MIRROR = [
    # upper arm, forearm, hand
    "M48 86 C38 92 34 108 36 128 C36 146 38 160 40 172 L60 172 C64 150 66 130 64 112 C62 100 56 90 48 86 Z",
    "M40 168 C34 186 30 206 28 232 L42 236 C48 214 56 194 60 170 Z",
    "M28 230 C24 240 22 252 24 262 C28 268 36 266 40 260 C42 252 44 244 42 234 Z",
    # leg, foot
    "M64 222 C60 250 60 282 66 316 C66 340 68 366 72 396 L88 396 C90 366 92 340 94 318 C98 290 100 258 100 228 Z",
    "M72 392 C66 400 62 408 66 412 L90 412 C92 406 90 400 88 392 Z",
]

# ---------- Muscles ----------
# id, view, muscle key (or None = neutral, not trainable in this app), path, mirror
M = []
def add(view, key, d, mirror=True):
    M.append({"v": view, "k": key, "d": d, "m": mirror})

# FRONT
add("f", "upper_back", "M90 62 C86 70 76 76 62 80 C72 82 82 82 92 78 C94 72 94 66 90 62 Z")
add("f", "delt_front", "M76 82 C66 80 56 84 52 92 C50 102 52 112 56 120 C60 110 66 102 74 98 C78 92 78 86 76 82 Z")
add("f", "delt_side",  "M60 80 C48 82 40 92 40 106 C40 116 44 124 50 130 C52 126 54 122 55 120 C50 110 49 100 51 92 C53 86 56 82 60 80 Z")
add("f", "chest",      "M98 82 C90 80 82 82 77 86 C76 94 72 102 67 108 C70 120 80 130 94 132 C97 132 98 129 98 125 Z")
add("f", "lats",       "M66 112 C63 122 64 132 69 140 C71 130 72 120 70 110 Z")
add(None if False else "f", None, "M70 134 L80 136 L72 142 Z M71 144 L80 146 L72 152 Z M72 154 L80 156 L73 162 Z")  # serratus
add("f", "core",       "M86 136 L97 136 L97 154 L86 154 Z M86 157 L97 157 L97 175 L86 175 Z "
                       "M86 178 L97 178 L97 196 L86 196 Z M87 199 L97 199 L97 220 C92 220 89 216 87 212 Z")
add("f", "core",       "M83 136 C76 140 74 150 74 162 C74 184 76 202 80 214 C82 218 84 220 85 220 L84 136 Z")
add("f", "biceps",     "M57 124 C51 132 49 148 51 162 C53 168 57 170 61 166 C64 152 65 136 63 126 C61 121 59 121 57 124 Z")
add("f", "triceps",    "M49 128 C43 138 41 152 43 166 C45 168 47 168 49 165 C47 152 48 140 53 130 C52 128 50 127 49 128 Z")
add("f", "forearms",   "M45 174 C38 188 33 206 31 228 C33 232 37 232 39 229 C43 210 49 192 54 176 C51 172 47 172 45 174 Z")
add("f", "forearms",   "M57 174 C55 192 49 212 42 232 C45 234 47 233 49 230 C55 212 59 192 60 176 Z")
add("f", None,         "M68 230 C62 254 62 282 68 310 C74 318 82 318 88 312 C92 290 94 262 92 238 C86 232 78 230 68 230 Z")  # quads
add("f", None,         "M93 238 C95 260 95 282 91 302 C95 292 98 262 98 240 Z")  # adductor
add("f", None,         "M74 326 C70 346 72 370 77 390 L85 390 C87 370 89 346 87 326 C83 322 78 322 74 326 Z")  # tibialis / calf

add("f", None,         "M89 58 C91 66 95 72 98 79 L94 79 C90 73 88 66 87 60 Z")  # neck (SCM)

# BACK
add("b", "upper_back", "M100 56 C95 64 86 72 64 80 C74 86 84 96 89 110 C93 128 97 148 100 162 Z")
add("b", "delt_rear",  "M70 84 C62 82 54 86 50 92 C49 98 52 104 58 106 C64 104 70 100 73 94 C73 90 72 86 70 84 Z")
add("b", "delt_side",  "M60 80 C48 82 40 92 40 106 C40 116 44 124 50 130 C50 124 50 116 51 108 C49 102 49 96 51 91 C54 86 57 82 60 80 Z")
add("b", "upper_back", "M72 100 C64 104 62 114 66 122 C74 126 82 122 86 114 C83 106 78 101 72 100 Z")
add("b", "lats",       "M65 126 C63 144 65 162 71 180 C77 196 85 206 95 212 L97 190 C93 170 89 150 87 128 C80 128 72 127 65 126 Z")
add("b", "lower_back", "M93 164 C91 182 91 200 92 218 L99 222 L99 164 Z")
add("b", "triceps",    "M55 120 C48 130 46 146 48 162 C51 170 57 170 61 164 C63 148 63 132 61 122 C59 118 57 118 55 120 Z")
add("b", "triceps",    "M47 124 C41 136 39 150 42 166 C44 166 46 165 46 161 C44 147 46 134 51 125 C50 123 48 123 47 124 Z")
add("b", "forearms",   "M45 174 C38 188 33 206 31 228 C33 232 37 232 39 229 C43 210 49 192 54 176 C51 172 47 172 45 174 Z")
add("b", "forearms",   "M57 174 C55 192 49 212 42 232 C45 234 47 233 49 230 C55 212 59 192 60 176 Z")
add("b", "glutes",     "M70 222 C66 228 66 236 69 242 C76 232 86 226 97 224 C88 220 78 220 70 222 Z")
add("b", "glutes",     "M98 228 C86 226 75 232 71 244 C70 257 78 267 92 267 C96 267 98 263 98 257 Z")
add("b", None,         "M70 272 C64 292 64 312 70 330 C76 334 82 334 86 330 C90 312 92 292 92 272 C84 268 76 268 70 272 Z")  # hamstrings
add("b", None,         "M72 336 C66 350 66 366 72 380 C76 384 82 384 86 380 C90 366 90 350 86 336 C82 332 76 332 72 336 Z")  # calves

# Fibre lines drawn over the muscles (key decides their colour)
F = []
def fib(view, key, d, mirror=True): F.append({"v": view, "k": key, "d": d, "m": mirror})
fib("f", "chest", "M95 90 C88 92 80 96 75 102 M95 100 C88 102 80 106 72 110 M95 112 C88 114 80 116 73 116 M95 122 C88 123 82 123 77 121")
fib("f", "delt_front", "M68 86 C61 94 57 104 57 114 M73 89 C67 96 63 103 61 109")
fib("f", "delt_side", "M48 90 C44 100 44 112 47 122")
fib("f", "biceps", "M57 130 C55 144 55 156 57 164")
fib("f", "forearms", "M45 184 C41 200 38 214 35 226")
fib("f", None, "M80 240 C78 266 78 290 80 310 M72 250 C70 270 70 290 74 306")
fib("f", None, "M80 332 C79 350 79 368 81 386")
fib("b", "upper_back", "M98 70 C90 76 80 80 70 82 M98 86 C93 92 89 98 87 104 M98 106 C96 118 95 130 95 142")
fib("b", "delt_rear", "M66 88 C60 92 56 97 54 102")
fib("b", "lats", "M71 140 C77 160 85 178 94 198 M68 160 C74 176 82 190 92 204 M77 132 C81 150 87 166 94 180")
fib("b", "triceps", "M56 128 C54 140 54 152 56 162")
fib("b", "forearms", "M45 184 C41 200 38 214 35 226")
fib("b", "glutes", "M90 234 C82 240 78 250 78 258 M96 238 C90 246 88 254 88 262")
fib("b", "lower_back", "M96 170 L96 214")
fib("b", None, "M80 278 C80 296 80 314 78 328 M80 342 C79 356 79 368 80 378")

# Label anchors (left half coordinates)
ANCHOR = {
    "f": {"upper_back": [82, 74], "delt_front": [64, 96], "delt_side": [45, 104], "chest": [86, 106], "lats": [67, 124],
          "biceps": [57, 146], "triceps": [46, 150], "forearms": [44, 200], "core": [91, 170]},
    "b": {"upper_back": [88, 104], "delt_rear": [60, 94], "delt_side": [45, 106], "lats": [78, 162], "lower_back": [95, 196],
          "triceps": [53, 144], "forearms": [44, 200], "glutes": [84, 246]},
}


ts = ("// Generated by anatomy_gen.py. Paths are the figure's left half in a 200 x 420 box,\n"
      "// mirrored around x = 100. Muscle key null = drawn but not trained in this app.\n"
      "import type { Muscle } from '../data/program';\n\n"
      "export interface Shape { v: 'f' | 'b'; k: Muscle | null; d: string; m: boolean }\n"
      f"export const BASE: string[] = {json.dumps(BASE, indent=2)};\n"
      f"export const BASE_MIRROR: string[] = {json.dumps(BASE_MIRROR, indent=2)};\n"
      f"export const SHAPES: Shape[] = {json.dumps(M)};\n"
      f"export const FIBRES: Shape[] = {json.dumps(F)};\n"
      f"export const ANCHORS: Record<'f' | 'b', Partial<Record<Muscle, [number, number]>>> = {json.dumps(ANCHOR)};\n")
open('src/components/anatomy.ts', 'w').write(ts)

# ---------- preview ----------
def fig(view, ox, prim, sec):
    out = [f'<g transform="translate({ox} 0)">']
    for d in BASE: out.append(f'<path d="{d}" fill="#1f2329"/>')
    for d in BASE_MIRROR:
        out.append(f'<path d="{d}" fill="#1f2329"/><path d="{d}" fill="#1f2329" transform="translate(200 0) scale(-1 1)"/>')
    for s in M:
        if s["v"] != view: continue
        f = "url(#gP)" if s["k"] in prim else "url(#gS)" if s["k"] in sec else "url(#gN)"
        p = f'<path d="{s["d"]}" fill="{f}" stroke="#0e1013" stroke-width="1.3" stroke-linejoin="round"/>'
        out.append(p)
        if s["m"]: out.append(f'<g transform="translate(200 0) scale(-1 1)">{p}</g>')
    for s in F:
        if s["v"] != view: continue
        c = "rgba(52,74,0,.55)" if s["k"] in prim else "rgba(0,0,0,.28)"
        p = f'<path d="{s["d"]}" fill="none" stroke="{c}" stroke-width=".9" stroke-linecap="round"/>'
        out.append(p)
        if s["m"]: out.append(f'<g transform="translate(200 0) scale(-1 1)">{p}</g>')
    out.append('</g>')
    return ''.join(out)

prim = sys.argv[1].split(',') if len(sys.argv) > 1 else ['delt_side', 'delt_front', 'triceps']
sec = sys.argv[2].split(',') if len(sys.argv) > 2 else ['upper_back', 'chest']
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="840" viewBox="0 0 400 420">
<rect width="400" height="420" fill="#14161a"/>
<defs>
<linearGradient id="gN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b424c"/><stop offset="1" stop-color="#272c33"/></linearGradient>
<linearGradient id="gP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2ff6b"/><stop offset="1" stop-color="#93c21a"/></linearGradient>
<linearGradient id="gS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7f2a"/><stop offset="1" stop-color="#46541e"/></linearGradient>
</defs>{fig("f", 0, prim, sec)}{fig("b", 200, prim, sec)}</svg>'''
cairosvg.svg2png(bytestring=svg.encode(), write_to='anatomy-preview.png')
print('ok', len(M), 'shapes')

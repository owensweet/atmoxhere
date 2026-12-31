'use client'

// the top-left menu: the button sits in the corner art. pressing it shatters the art,
// builds a ring around the button, unrolls a spine and folds out one panel per page.
// ported from prototypes/hud-menu.html (v33). all the pieces are built once in an effect
// with plain dom + the web animations api, then played forward to open and backward to close

import { useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import './HudMenu.css'

const ITEMS = [
  { kanji: '帰', en: 'home',    href: '/' },
  { kanji: '補', en: 'shop',    href: '/shop/all' },
  { kanji: '記', en: 'lore',    href: '/lore' },
  { kanji: '素', en: 'about',   href: '/about' },
  { kanji: '通', en: 'contact', href: '/contact' },
  { kanji: '封', en: 'vault',   href: '/vault' },
]

const HOUSING_SRC = '/images/Components/corner_left.png'

// --- shapes ---
// everything is drawn upright in (u, y) and then slanted. only two directions ever appear:
// flat, and the one slant angle. that keeps every corner sharp and every angle consistent
const H = 46           // row height
const GAP = 14         // the one gap used everywhere
const SLOPE = 0.7      // slant: how far right per pixel up (about 55 degrees)
const slant = ([u, y]) => [u + SLOPE * (H - y), y]
const SLANT_GAP = GAP * Math.hypot(1, SLOPE)

const KW = 56                     // kanji piece width
const P0 = KW + SLANT_GAP         // main panel starts one gap after it
const W = 184                     // main panel length
const E = P0 + W                  // right end
const STEP_A = P0 + 55, STEP_B = P0 + 124, R = 8   // the seam steps up twice

// the seam is the bottom edge of a panel. the top edge of the panel below is the same seam
// pushed out by GAP, so every gap, flat or slanted, is the same width
const SEAM = [[-100, H], [STEP_A, H], [STEP_A, H - R], [STEP_B, H - R], [STEP_B, H - 2 * R], [E + 100, H - 2 * R]].map(slant)

function crossing(a, t1, b, t2) {
  const den = t1[0] * t2[1] - t1[1] * t2[0]
  const s = ((b[0] - a[0]) * t2[1] - (b[1] - a[1]) * t2[0]) / den
  return [a[0] + s * t1[0], a[1] + s * t1[1]]
}
function pushOut(pts, d) {
  const segs = pts.slice(1).map((q, i) => {
    const p = pts[i], len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const t = [(q[0] - p[0]) / len, (q[1] - p[1]) / len]
    const n = [-t[1], t[0]]
    return { a: [p[0] + n[0] * d, p[1] + n[1] * d], b: [q[0] + n[0] * d, q[1] + n[1] * d], t }
  })
  const out = [segs[0].a]
  for (let i = 1; i < segs.length; i++) out.push(crossing(segs[i - 1].a, segs[i - 1].t, segs[i].a, segs[i].t))
  out.push(segs[segs.length - 1].b)
  return out
}
// cut a seam's ends off at the panel's slanted left and right edges
const trim = pts => {
  const c = pts.map(p => [...p])
  c[0][0] = P0 + SLOPE * (H - c[0][1])
  c[c.length - 1][0] = E + SLOPE * (H - c[c.length - 1][1])
  return c
}
const TOP = trim(pushOut(SEAM, GAP).map(([x, y]) => [x, y - H - GAP]))
const BOTTOM = trim(SEAM)
const PANEL = [...TOP, ...[...BOTTOM].reverse()]

// small separate piece that holds the kanji
const KPIECE = [[0, 0], [KW, 0], [KW, H], [0, H]].map(slant)
const KANJI_AT = slant([KW / 2, H / 2])
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
// outline of a 4-corner piece as two open lines, leaving a small gap in the top and bottom edges
function brokenOutline([tl, tr, br, bl]) {
  const line = pts => 'M' + pts.map(p => p.map(n => +n.toFixed(1)).join(' ')).join(' L')
  return line([lerp(tl, tr, 0.78), tr, br, lerp(br, bl, 0.72)]) + ' ' +
         line([lerp(br, bl, 0.84), bl, tl, lerp(tl, tr, 0.66)])
}

const TEXT_AT = slant([P0 + W / 2, H / 2 - R])
const CHEV_AT = slant([P0 + 12, H - 9])

const COL_X = 14
const X0 = 40                      // left edge of the rows
const FIRST_TOP = 100
const PAD = 30

// --- timing (ms) ---
const TIME = 0.7                  // speed knob for the whole animation: smaller is faster
const FIRE = 280
const NECK = 140
const RAIL = 420
const SLIDE = 300
const GROW = 170
const CLOSE_FASTER = 1.4

// smooth and mechanical: eases in and out, never overshoots
const OUT = 'cubic-bezier(.55, 0, .25, 1)'
const TAPE = 'cubic-bezier(.3, 0, .7, 1)'

const NS = 'http://www.w3.org/2000/svg'
function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag)
  for (const k in attrs) n.setAttribute(k, attrs[k])
  parent.appendChild(n)
  return n
}
const f = n => +n.toFixed(1)
// same character sets as TextOffset.jsx
const MATRIX = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ心永円龍雨電気光空天中大小上下ΞΣΔΨΩλπφ'
const ENGLISH = 'abcdefghijklmnopqrstuvwxyz'
const pick = set => [...set][Math.floor(Math.random() * [...set].length)]
const toD = pts => 'M' + pts.map(p => p.map(f).join(' ')).join(' L') + ' Z'
const rad = d => d * Math.PI / 180
const polar = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))]

// builds every piece and animation inside `hud`. returns the open/close function and a cleanup
function build(hud, onNavigate) {
  const q = sel => hud.querySelector(sel)
  const trigger = q('.trigger')
  const made = []                                   // nodes we add, removed again on cleanup
  const add = (parent, node) => { parent.appendChild(node); made.push(node); return node }

  const rows = ITEMS.map((item, k) => ({ ...item, k, top: FIRST_TOP + k * (H + GAP) }))
  const RAIL_TOP = FIRST_TOP - 10
  const RAIL_END = rows[rows.length - 1].top + H + 12
  const RAIL_START = FIRE + NECK - 30
  rows.forEach(r => {
    r.bt = RAIL_START + RAIL * (r.top - RAIL_TOP) / (RAIL_END - RAIL_TOP)
    r.at = r.bt + 110
  })
  const T = Math.ceil(rows[rows.length - 1].at + 80 + SLIDE + GROW + 290)

  // every animation runs the full length T so they stay in sync when reversed
  const anims = []
  function track(node, frames) {
    const kfs = frames.map(([ms, props, easing]) => ({ offset: ms / T, ...props, easing: easing || 'linear' }))
    if (kfs[0].offset > 0) kfs.unshift({ ...kfs[0], offset: 0 })
    if (kfs[kfs.length - 1].offset < 1) kfs.push({ ...kfs[kfs.length - 1], offset: 1 })
    const a = node.animate(kfs, { duration: T * TIME, fill: 'both' })
    a.pause()
    a.currentTime = 0
    anims.push(a)
  }

  // a piece: black fill under a glowing outline, or a solid white shape
  function part(parent, w, h, pts, solid) {
    const d = document.createElement('div')
    d.className = 'part'
    d.style.width = w + 'px'
    d.style.height = h + 'px'
    const back = el('svg', { width: w, height: h }, d)
    const lit = el('svg', { width: w, height: h, class: 'lit' }, d)
    const path = typeof pts === 'string' ? pts : toD(pts)
    if (solid) el('path', { class: 'solid', d: path }, lit)
    else {
      el('path', { class: 'fill', d: path }, back)
      el('path', { class: 'edge', d: path }, lit)
    }
    parent.appendChild(d)
    return d
  }

  track(q('.backdrop'), [[0, { opacity: 0 }, OUT], [250, { opacity: 1 }]])

  // --- housing: the corner art cut into angular shards. on open they slide out, twist
  // and fade while the ring assembles in their place; closing puts them back ---
  const housing = q('.housing')
  const HC = [41, 40]                                // button centre, in the image's own px
  const CUTS = [-120, -40, 15, 80, 150]              // angles of the cut lines, in degrees
  const cutLine = a => [polar(22, a + 9), polar(160, a)].map(([x, y]) => [x + HC[0], y + HC[1]])
  const artImg = clip => {
    const img = document.createElement('img')
    img.className = 'corner-left'
    img.src = HOUSING_SRC
    img.alt = ''
    img.style.clipPath = clip
    return add(housing, img)
  }
  CUTS.forEach((a1, i) => {
    const a2 = CUTS[(i + 1) % CUTS.length] + (i === CUTS.length - 1 ? 360 : 0)
    const rim = []
    for (let a = a1 + 30; a < a2; a += 30) rim.push(polar(160, a).map((v, k) => v + HC[k]))
    const pts = [HC, ...cutLine(a1), ...rim, ...cutLine(a2).reverse()]
    const img = artImg(`polygon(${pts.map(([x, y]) => `${f(x)}px ${f(y)}px`).join(', ')})`)
    img.style.transformOrigin = `${HC[0]}px ${HC[1]}px`
    const mid = (a1 + a2) / 2, [ux, uy] = polar(1, mid)
    const out = 12 + (i % 2) * 6, twist = (i % 2 ? 1 : -1) * (18 + i * 4)
    const t = 20 + i * 25
    track(img, [
      [t, { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, OUT],
      [t + 240, { transform: `translate(${f(ux * out)}px, ${f(uy * out)}px) rotate(${twist}deg)`, opacity: 0 }],
    ])
  })

  // small spikes from the art: each fades in where it sits in the art, then travels round
  // to its own spot outside the ring, all pointing the same way, like blades on a saw
  const SPIKES = [
    // [cut-out region in the image's px, which way its tip points (deg), where it goes round the ring (deg)]
    [[[76, 9], [99, 13], [99, 19], [76, 17]], 10, -50],
    [[[18, 5], [25, 5], [25, 13], [18, 13]], -100, -10],
    [[[62, 25], [72, 25], [72, 33], [62, 33]], -30, 28],
    [[[72, 66], [89, 70], [89, 75], [72, 73]], 10, 64],
    [[[55, 56], [66, 56], [66, 63], [55, 63]], -30, 100],
    [[[8, 70], [18, 70], [18, 83], [8, 83]], 110, 138],
  ]
  const SPIKE_R = 51                                 // how far out from the button centre they sit
  const BUTTON = [36, 44]                            // button centre on the page
  SPIKES.forEach(([cut, tipDir, at], k) => {
    const piece = artImg(`polygon(${cut.map(([x, y]) => `${x}px ${y}px`).join(', ')})`)
    const c = [cut.reduce((a, p) => a + p[0], 0) / cut.length, cut.reduce((a, p) => a + p[1], 0) / cut.length]
    piece.style.transformOrigin = `${f(c[0])}px ${f(c[1])}px`
    const from = [c[0] - 5, c[1] + 4]                // the image sits at left -5, top 4
    const [tx, ty] = polar(SPIKE_R, at).map((v, i) => v + BUTTON[i])
    const turn = (at + 65) - tipDir
    const t = 120 + k * 30
    track(piece, [
      [40, { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 0 }, OUT],
      [t, { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, OUT],
      [t + 280, { transform: `translate(${f(tx - from[0])}px, ${f(ty - from[1])}px) rotate(${f(turn)}deg)`, opacity: 1 }],
    ])
  })

  // button: glows up as it fires
  track(trigger, [
    [0, { boxShadow: '0 0 0 rgb(255 255 255 / 0)' }, OUT],
    [FIRE, { boxShadow: '0 0 12px #fff, 0 0 24px rgb(255 255 255 / 0.5)' }],
  ])

  // icon: works like a lock mechanism, pieces only slide, one move at a time
  const shift = (cls, moves) => {
    const frames = [[moves[0][0], { transform: 'translate(0px, 0px)' }, OUT]]
    moves.forEach(([t, dur, x, y]) => {
      frames.push([t, frames[frames.length - 1][1], OUT])
      frames.push([t + dur, { transform: `translate(${x}px, ${y}px)` }])
    })
    track(q('.' + cls), frames)
  }
  shift('bar2', [[0, 90, 3, 0]])
  shift('bar1', [[80, 100, -3, -2]])
  shift('bar3', [[80, 100, -3, 2]])
  shift('chip', [[180, 70, 0, -5], [250, 90, -9, -5]])

  // --- ring: three round pieces split in halves, each with a blade that swings out ---
  function band(r1, r2, a1, a2, cut) {
    const pts = []
    for (let a = a1; a < a2; a += 4) pts.push(polar(r2, a))
    pts.push(polar(r2, a2), polar(r1, a2 - cut))
    for (let a = a2 - cut; a > a1 + cut; a -= 4) pts.push(polar(r1, a))
    pts.push(polar(r1, a1 + cut))
    return pts
  }
  const ringSvg = q('.hud-ring svg')
  const R1 = 31, R2 = 38
  const BLADE = [[0, -3.5], [10, -3.5], [17, -13], [21, -11], [14, 3.5], [0, 3.5]]
  const SPIN_END = RAIL_START + RAIL
  let idx = 0
  ;[0, 1, 2].forEach(j => {
    const a1 = j * 120 - 30, a2 = j * 120 + 62, m = (a1 + a2) / 2
    ;[[a1, m - 3], [m + 3, a2]].forEach(([b1, b2], half) => {
      const i = idx++
      const g = el('g', {}, ringSvg)
      made.push(g)
      el('path', { class: 'piece', d: toD(band(R1, R2, b1, b2, 5)) }, g)
      const [ux, uy] = polar(1, (b1 + b2) / 2)
      const out = 10 + (i % 3) * 6, twist = (i % 2 ? 1 : -1) * (25 + (i % 3) * 10)
      track(g, [
        [i * 14, { transform: 'translate(0px, 0px) rotate(-120deg) scale(0.3)', opacity: 0 }, OUT],
        [140 + i * 14, { transform: `translate(${f(ux * 5)}px, ${f(uy * 5)}px) rotate(-20deg) scale(1)`, opacity: 1 }, OUT],
        [RAIL_START + RAIL * 0.45, { transform: `translate(${f(ux * out)}px, ${f(uy * out)}px) rotate(${twist}deg) scale(1)`, opacity: 1 }, OUT],
        [SPIN_END, { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1 }],
      ])
      if (half === 1) {
        const hinge = polar((R1 + R2) / 2, b2)
        const frame = el('g', { transform: `translate(${f(hinge[0])} ${f(hinge[1])}) rotate(${b2 + 90})` }, g)
        const blade = el('path', { class: 'blade', d: toD(BLADE) }, frame)
        blade.style.transformOrigin = '0px 0px'
        track(blade, [
          [SPIN_END - 160, { transform: 'rotate(-165deg)', opacity: 0 }],
          [SPIN_END - 159, { transform: 'rotate(-165deg)', opacity: 1 }, OUT],
          [SPIN_END + 40, { transform: 'rotate(0deg)', opacity: 1 }],
        ])
      }
    })
  })
  // a broken outer ring that spins the other way, its pieces scattering out and back in
  const outer = el('g', {}, ringSvg)
  made.push(outer)
  for (let i = 0; i < 5; i++) {
    const b1 = i * 72 + 10, b2 = b1 + 24
    const g = el('g', {}, outer)
    el('path', { class: 'piece', d: toD(band(44, 47, b1, b2, 2)) }, g)
    const [ux, uy] = polar(1, (b1 + b2) / 2)
    track(g, [
      [60 + i * 20, { transform: 'translate(0px, 0px) scale(0.2)', opacity: 0 }, OUT],
      [220 + i * 20, { transform: `translate(${f(ux * 4)}px, ${f(uy * 4)}px) scale(1)`, opacity: 1 }, OUT],
      [RAIL_START + RAIL * 0.5, { transform: `translate(${f(ux * 14)}px, ${f(uy * 14)}px) scale(1)`, opacity: 1 }, OUT],
      [SPIN_END, { transform: 'translate(0px, 0px) scale(1)', opacity: 0.85 }],
    ])
  }
  track(outer, [[40, { transform: 'rotate(-90deg)' }, TAPE], [SPIN_END, { transform: 'rotate(240deg)' }]])
  track(q('.hud-ring'), [
    [20, { transform: 'perspective(300px) rotateX(60deg) rotate(-60deg)' }, OUT],
    [FIRE - 20, { transform: 'perspective(300px) rotateX(0deg) rotate(0deg)' }],
    [FIRE, { transform: 'perspective(300px) rotateX(0deg) rotate(0deg)' }, TAPE],
    [SPIN_END, { transform: 'perspective(300px) rotateX(0deg) rotate(-200deg)' }],
  ])

  // --- spine: vertebrae with a square dot in each gap, folding open down from the circle ---
  const spineBox = document.createElement('div')
  spineBox.className = 'spinebox'
  hud.insertBefore(spineBox, q('.hud-ring'))
  made.push(spineBox)
  const cx = COL_X + 12, N0 = 5
  const sl = d => d / SLOPE
  const LINE_TOP = RAIL_TOP - 18

  // a block with a point at its top-right and bottom-left, cut on the panels' slant
  function vertebra(Wd, n, sp, yt, yb) {
    return [
      [cx + n, yt], [cx + Wd + sp, yt],
      [cx + Wd, yt + sl(sp)],
      [cx + Wd, yb - sl(Wd - n)], [cx + n, yb],
      [cx - n, yb], [cx - Wd - sp, yb],
      [cx - Wd, yb - sl(sp)],
      [cx - Wd, yt + sl(Wd - n)], [cx - n, yt],
    ]
  }
  const blocks = rows.map((r, k) => {
    const s = 1 - k * 0.09
    const Wd = 13 * s, n = N0 * s, sp = 10 * s
    const yt = r.top + 2, yb = r.top + H - 2
    return {
      outline: vertebra(Wd, n, sp, yt, yb),
      core: vertebra(Wd * 0.5, n * 0.5, sp * 0.5, yt + 6, yb - 6),
    }
  })

  const gaps = [[LINE_TOP, rows[0].top + 2]]
  rows.forEach((r, k) => gaps.push([r.top + H - 2, k < rows.length - 1 ? rows[k + 1].top + 2 : RAIL_END + 6]))

  // a still frame that hides anything above the circle
  const frame = document.createElement('div')
  frame.className = 'tape'
  frame.style.clipPath = `polygon(-40px ${LINE_TOP}px, 500px ${LINE_TOP}px, 500px 1200px, -40px 1200px)`
  spineBox.appendChild(frame)
  const tape = document.createElement('div')
  tape.className = 'tape'
  frame.appendChild(tape)
  // spine pieces get a box just big enough for their shape. full-screen boxes looked the
  // same but made a phone hold 19 screen-sized glowing layers in memory
  const spinePart = (pts, solid, [ox, oy]) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2
    const w = Math.ceil(Math.max(...xs)) + 2 - x0, h = Math.ceil(Math.max(...ys)) + 2 - y0
    const node = part(tape, w, h, pts.map(([x, y]) => [x - x0, y - y0]), solid)
    node.style.left = x0 + 'px'
    node.style.top = y0 + 'px'
    node.style.transformOrigin = `${f(ox - x0)}px ${f(oy - y0)}px`
    return node
  }
  // the dots cascade down from the circle, one after another
  const DOT_STEP = 45
  gaps.forEach(([a, b], i) => {
    const m = (a + b) / 2, d = 1.7
    const dot = spinePart([[cx - d, m - d], [cx + d, m - d], [cx + d, m + d], [cx - d, m + d]], true, [cx, m])
    const t = FIRE + i * DOT_STEP
    track(dot, [[t, { transform: 'scale(0)' }, OUT], [t + 100, { transform: 'scale(1)' }]])
  })
  // each vertebra hinges down open from its top edge, then its solid core grows
  blocks.forEach((b, k) => {
    const yt = rows[k].top + 2, t = rows[k].bt - 60
    const outline = spinePart(b.outline, false, [cx, yt])
    track(outline, [
      [t, { transform: 'perspective(300px) rotateX(-90deg)', opacity: 0 }],
      [t + 1, { transform: 'perspective(300px) rotateX(-90deg)', opacity: 1 }, OUT],
      [t + 180, { transform: 'perspective(300px) rotateX(0deg)', opacity: 1 }],
    ])
    const core = spinePart(b.core, true, [cx, (yt + rows[k].top + H - 2) / 2])
    track(core, [[t + 110, { transform: 'scale(0)' }, OUT], [t + 260, { transform: 'scale(1)' }]])
  })

  // --- rows ---
  rows.forEach(r => {
    const boxW = E + SLOPE * (H + 2 * R) + PAD * 2
    const boxH = H + PAD * 2
    const row = document.createElement('div')
    row.className = 'row'
    row.style.left = (X0 - PAD) + 'px'
    row.style.top = (r.top - PAD) + 'px'
    row.style.width = boxW + 'px'
    row.style.height = boxH + 'px'
    add(hud, row)

    const place = pts => pts.map(([x, y]) => [x + PAD, y + PAD])

    // main panel: its outline draws itself left to right, the black fill fades in behind
    const panel = part(row, boxW, boxH, place(PANEL), false)
    const lit = panel.querySelector('svg.lit')
    lit.querySelector('.edge').remove()
    const top = place(PANEL.slice(0, TOP.length))
    const bottom = place(PANEL.slice(TOP.length)).reverse()
    const line = pts => 'M' + pts.map(p => p.map(f).join(' ')).join(' L')
    const ps = r.at + 80, DRAW = SLIDE + GROW - 60
    const strokes = [
      [line([bottom[0], top[0]]), ps, 70],                              // left end
      [line(top), ps + 50, DRAW],                                       // top edge
      [line(bottom), ps + 50, DRAW],                                    // bottom edge
      [line([top[top.length - 1], bottom[bottom.length - 1]]), ps + 40 + DRAW, 70],   // right end
    ]
    strokes.forEach(([d, t, dur]) => {
      const path = el('path', { class: 'edge', d, 'stroke-linecap': 'square' }, lit)
      const len = Math.ceil(path.getTotalLength()) + 2
      path.style.strokeDasharray = len
      track(path, [[t, { strokeDashoffset: len }, OUT], [t + dur, { strokeDashoffset: 0 }]])
    })
    track(panel.querySelector('svg:not(.lit)'), [[ps, { opacity: 0 }, OUT], [ps + DRAW, { opacity: 1 }]])

    // kanji piece grows out from its own middle, outline with two small breaks
    const kp = part(row, boxW, boxH, place(KPIECE), false)
    kp.querySelector('.edge').setAttribute('d', brokenOutline(place(KPIECE)))
    kp.style.transformOrigin = `${f(KANJI_AT[0] + PAD)}px ${f(KANJI_AT[1] + PAD)}px`
    track(kp, [
      [r.at, { transform: 'scale(0)', opacity: 0 }],
      [r.at + 1, { transform: 'scale(0)', opacity: 1 }, OUT],
      [r.at + 200, { transform: 'scale(1)', opacity: 1 }],
    ])

    const k = document.createElement('span')
    k.className = 'kanji'
    k.innerHTML = `<b>${r.kanji}</b>`
    k.style.left = (KANJI_AT[0] + PAD) + 'px'
    k.style.top = (KANJI_AT[1] + PAD) + 'px'
    row.appendChild(k)

    // the name, centred: :: home ::. each letter decodes out of random glyphs
    const a = document.createElement('a')
    a.className = 'item'
    a.href = r.href
    a.style.left = (TEXT_AT[0] + PAD) + 'px'
    a.style.top = (TEXT_AT[1] + PAD) + 'px'
    const chars = [...r.en].map(ch => `<i><s>${pick(MATRIX)}</s><s>${pick(ENGLISH)}</s><u>${ch}</u></i>`).join('')
    a.innerHTML = `<span class="bracket">::</span><span class="en">${chars}</span><span class="bracket">::</span>`
    row.appendChild(a)

    // small >> readout in the panel's lower left corner
    const chev = document.createElement('span')
    chev.className = 'chev'
    chev.textContent = '>>'
    chev.style.left = (CHEV_AT[0] + PAD) + 'px'
    chev.style.top = (CHEV_AT[1] + PAD) + 'px'
    row.appendChild(chev)

    const kStart = r.at + 160
    track(k, [
      [kStart, { opacity: 0 }], [kStart + 25, { opacity: 0.9 }], [kStart + 50, { opacity: 0.15 }],
      [kStart + 75, { opacity: 1 }], [kStart + 95, { opacity: 0.4 }], [kStart + 130, { opacity: 1 }],
    ])
    const tStart = r.at + 80 + SLIDE + GROW - 40
    a.querySelectorAll('.bracket').forEach(b => track(b, [[tStart, { opacity: 0 }], [tStart + 1, { opacity: 0.45 }]]))
    track(chev, [[tStart + 60, { opacity: 0 }], [tStart + 61, { opacity: 0.2 }], [tStart + 100, { opacity: 0.2 }], [tStart + 101, { opacity: 0.5 }]])
    a.querySelectorAll('.en i').forEach((c, i) => {
      const t = tStart + 20 + i * 18
      const [g1, g2] = c.querySelectorAll('s')
      track(g1, [[t, { opacity: 0 }], [t + 1, { opacity: 0.7 }], [t + 40, { opacity: 0.7 }], [t + 41, { opacity: 0 }]])
      track(g2, [[t + 40, { opacity: 0 }], [t + 41, { opacity: 0.7 }], [t + 80, { opacity: 0.7 }], [t + 81, { opacity: 0 }]])
      track(c.querySelector('u'), [[t + 80, { opacity: 0 }], [t + 81, { opacity: 1 }]])
    })

    // ctrl/cmd click still opens a new tab; a plain click goes through the next router
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      onNavigate(r.href)
      setOpen(false)
    })
  })

  // open / close: play every animation forward, or backward from wherever it is.
  // can be flipped at any moment: it rewinds (or resumes) from exactly where it is
  let isOpen = false
  function setOpen(open) {
    if (open === isOpen) return
    isOpen = open
    hud.classList.toggle('open', open)
    // things that sit above the crt layers (like the product photo) drop under the menu while it's open
    if (open) document.documentElement.classList.add('hud-open')
    if (open) hud.classList.remove('idle')
    trigger.setAttribute('aria-expanded', open)
    // put every piece on one shared time before changing direction, so nothing jumps
    const now = Math.max(...anims.map(a => a.currentTime ?? 0))
    const rate = open ? 1 : CLOSE_FASTER
    anims.forEach(a => {
      a.pause()
      a.currentTime = now
      a.playbackRate = open ? rate : -rate
      a.play()
    })
    // once it has fully closed, switch the hidden menu layers off so they cost nothing
    if (!open) Promise.all(anims.map(a => a.finished)).then(() => {
      if (!isOpen) { hud.classList.add('idle'); document.documentElement.classList.remove('hud-open') }
    }).catch(() => {})
  }
  hud.classList.add('idle')

  const onTrigger = () => setOpen(!isOpen)
  const onBackdrop = () => setOpen(false)
  const onKey = e => { if (e.key === 'Escape') setOpen(false) }
  trigger.addEventListener('click', onTrigger)
  q('.backdrop').addEventListener('click', onBackdrop)
  document.addEventListener('keydown', onKey)

  const cleanup = () => {
    trigger.removeEventListener('click', onTrigger)
    q('.backdrop').removeEventListener('click', onBackdrop)
    document.removeEventListener('keydown', onKey)
    anims.forEach(a => a.cancel())
    made.forEach(n => n.remove())
    hud.classList.remove('open', 'idle')
    document.documentElement.classList.remove('hud-open')
  }
  return { setOpen, cleanup }
}

export default function HudMenu() {
  const hudRef = useRef(null)
  const placeholderRef = useRef(null)
  const setOpenRef = useRef(() => {})
  const router = useRouter()
  const pathname = usePathname()

  // build everything once. until then the plain corner image shows, so nothing pops in
  useEffect(() => {
    const { setOpen, cleanup } = build(hudRef.current, href => router.push(href))
    setOpenRef.current = setOpen
    placeholderRef.current.style.display = 'none'
    return () => {
      cleanup()
      if (placeholderRef.current) placeholderRef.current.style.display = ''
    }
  }, [router])

  // close whenever the page changes
  useEffect(() => { setOpenRef.current(false) }, [pathname])

  return (
    <div className="atx-hud" ref={hudRef}>
      <div className="backdrop" />
      <div className="hud-ring">
        <svg viewBox="-80 -80 160 160" xmlns="http://www.w3.org/2000/svg" />
      </div>
      <div className="housing">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={placeholderRef} className="corner-left" src={HOUSING_SRC} alt="corner sigil" />
      </div>
      <button className="trigger" aria-label="menu" aria-expanded="false">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          {/* three bars with slanted ends; the middle one shifted right, the bottom one broken */}
          <path className="bar1" d="M7 5.5 L19 5.5 L17 8.5 L5 8.5 Z" />
          <path className="bar2" d="M10 10.5 L21 10.5 L19 13.5 L8 13.5 Z" />
          <path className="bar3" d="M7 15.5 L14 15.5 L12 18.5 L5 18.5 Z" />
          <path className="chip" d="M16.5 15.5 L19 15.5 L17 18.5 L14.5 18.5 Z" />
        </svg>
      </button>
    </div>
  )
}

// All layouts share the same master. u = east longitude / 360 + .5, v = .5 - latitude / 180.
const layouts = [
  {
    slug: 'world',
    name: '等距圆柱',
    description: '完整的 2:1 经纬底图。北极在上，左右边界相接，适合现有全球素材。',
  },
  {
    slug: 'halves',
    name: '正背双半球',
    description: '像看两颗正对你的球。左边画正面，右边画背面。轮廓附近压缩明显，主要地标放在圆心附近。',
  },
  {
    slug: 'polar',
    name: '南北极双盘',
    description: '左盘从北极俯看，右盘从南极仰看。圆心是极点，外圈是赤道。适合冰盖、漩涡和环极森林。',
  },
  {
    slug: 'gores',
    name: '九瓣地球仪',
    description:
      '每瓣覆盖 40° 经度。越靠近两极纸面越窄，树和建筑可用近似相同的笔宽绘制。相邻瓣在同一纬度拼合。',
  },
  {
    slug: 'cube',
    name: '立方体六面',
    description:
      '左、前、右、后四面横排，顶部与底部接在正面。每格单独构图，边缘的同字母标记在球面相接。',
  },
  {
    slug: 'sine',
    name: '正弦等积',
    description:
      '一张保持面积比例的全球图。适合规划陆地与海洋面积。高纬两侧会倾斜，尽量把地标放在中央经线附近。',
  },
]
const layoutRatio = (id) => (id === 4 ? 4 / 3 : 2)
const discRadius = 0.475
const faceNames = ['西侧', '正面', '东侧', '背面', '北极', '南极']
const cubeCells = [
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
  [1, 0],
  [1, 2],
]
function cubeSquare(face, x, y) {
  return [(cubeCells[face][0] + 0.5 + 0.5 * x) / 4, (cubeCells[face][1] + 0.5 + 0.5 * y) / 3, face + 1]
}
function uvToPage(id, u, v) {
  if (!id) return [u, v, 1]
  const lon = (u - 0.5) * 2 * Math.PI,
    lat = (0.5 - v) * Math.PI,
    c = Math.cos(lat)
  if (id === 3 || id === 5) {
    let n = id === 3 ? 9 : 1,
      cell = clamp(Math.floor(u * n), 0, n - 1),
      center = (cell + 0.5) / n
    return [center + (u - center) * c, v, cell + 1]
  }
  const x = c * Math.sin(lon),
    y = Math.sin(lat),
    z = c * Math.cos(lon)
  if (id === 1) {
    let f = z >= 0
    return [(f ? 0.25 : 0.75) + ((f ? x : -x) * discRadius) / 2, 0.5 - y * discRadius, f ? 1 : 2]
  }
  if (id === 2) {
    let north = v <= 0.5,
      r = 2 * discRadius * (north ? v : 1 - v)
    return [
      (north ? 0.25 : 0.75) + (Math.sin(lon) * r) / 2,
      0.5 + (north ? 1 : -1) * Math.cos(lon) * r,
      north ? 1 : 2,
    ]
  }
  const ax = Math.abs(x),
    ay = Math.abs(y),
    az = Math.abs(z)
  if (ay > ax && ay > az) return cubeSquare(y > 0 ? 4 : 5, x / ay, z / y)
  if (ax > az) return cubeSquare(x < 0 ? 0 : 2, -z / x, -y / ax)
  return cubeSquare(z > 0 ? 1 : 3, x / z, -y / az)
}
function pageToUV(id, u, v) {
  if (u < 0 || v < 0 || u > 1 || v > 1) return
  if (!id) return [u, v, 1]
  if (id === 3 || id === 5) {
    const n = id === 3 ? 9 : 1,
      i = Math.min(n - 1, Math.floor(u * n)),
      c = (i + 0.5) / n
    const k = (u - c) / Math.max(1e-12, Math.sin(Math.PI * v))
    if (Math.abs(k) > 0.5 / n + 1e-10) return
    return [clamp(c + k, 0, 1), v, i + 1]
  }
  if (id === 1 || id === 2) {
    const front = u < 0.5,
      a = (2 * u - (front ? 0.5 : 1.5)) / discRadius,
      b = (v - 0.5) / discRadius,
      r = a * a + b * b
    if (r > 1 + 1e-12) return
    if (id === 2) {
      const t = 0.5 * Math.sqrt(r)
      return [
        wrap(0.5 + Math.atan2(a, front ? b : -b) / (2 * Math.PI)),
        front ? t : 1 - t,
        front ? 1 : 2,
      ]
    }
    return [
      wrap((front ? 0.5 : 1) + Math.atan2(a, Math.sqrt(Math.max(0, 1 - r))) / (2 * Math.PI)),
      0.5 - Math.asin(clamp(-b, -1, 1)) / Math.PI,
      front ? 1 : 2,
    ]
  }
  const ix = Math.min(3, Math.floor(4 * u)),
    iy = Math.min(2, Math.floor(3 * v))
  if (iy !== 1 && ix !== 1) return
  let a = 2 * (4 * u - ix) - 1,
    b = 2 * (3 * v - iy) - 1
  const face = iy === 1 ? ix : iy === 0 ? 4 : 5
  let x, y, z
  switch (face) {
    case 0:
      x = -1
      y = -b
      z = a
      break
    case 1:
      x = a
      y = -b
      z = 1
      break
    case 2:
      x = 1
      y = -b
      z = -a
      break
    case 3:
      x = -a
      y = -b
      z = -1
      break
    case 4:
      x = a
      y = 1
      z = b
      break
    case 5:
      x = a
      y = -1
      z = -b
      break
  }
  return [
    wrap(0.5 + Math.atan2(x, z) / (2 * Math.PI)),
    0.5 - Math.atan2(y, Math.hypot(x, z)) / Math.PI,
    face + 1,
  ]
}
// Coverage metadata keeps adjacent faces and transparent margins out of a filter footprint.
function pageMask(id, w, h) {
  const cells = new Uint8Array(w * h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = pageToUV(id, (i + 0.5) / w, (j + 0.5) / h)
      if (p) cells[j * w + i] = p[2]
    }
  return cells
}
function convertLayout(source, id, width, toMaster = false) {
  const sw = source.width,
    sh = source.height,
    h = Math.round(width / (toMaster ? 2 : layoutRatio(id)))
  const c = surface(width, h),
    g = c.getContext('2d', { willReadFrequently: true })
  if (!id) {
    g.drawImage(source, 0, 0, width, h)
    return c
  }
  const mask = toMaster ? pageMask(id, sw, sh) : null
  const src = source.getContext('2d').getImageData(0, 0, sw, sh).data,
    image = g.createImageData(width, h),
    dst = image.data
  const convert = toMaster ? uvToPage : pageToUV
  for (let j = 0; j < h; j++)
    for (let i = 0; i < width; i++) {
      const p = convert(id, (i + 0.5) / width, (j + 0.5) / h)
      if (!p) continue
      const x = p[0] * sw - 0.5,
        y = p[1] * sh - 0.5,
        s = Math.floor(x),
        t = Math.floor(y),
        at = (j * width + i) * 4
      let r = 0,
        b = 0,
        g = 0,
        a = 0,
        total = 0
      for (let dy = 0; dy <= 1; dy++)
        for (let dx = 0; dx <= 1; dx++) {
          const ix = toMaster ? clamp(s + dx, 0, sw - 1) : (s + dx + sw) % sw,
            iy = clamp(t + dy, 0, sh - 1),
            index = iy * sw + ix
          if (mask && mask[index] !== p[2]) continue
          const q = (1 - Math.abs(x - s - dx)) * (1 - Math.abs(y - t - dy)),
            m = index * 4,
            f = q * src[m + 3]
          total += q
          a += f
          r += f * src[m]
          g += f * src[m + 1]
          b += f * src[m + 2]
        }
      if (total < 1e-9 && mask) {
        // At the tip of a narrow gore, some rows contain no valid pixel centre.
        for (let radius = 1; radius <= 5 && !total; radius++) {
          for (let k = -radius; k <= radius && !total; k++)
            for (let l = -radius; l <= radius; l++) {
              const ix = Math.round(x) + l,
                iy = Math.round(y) + k,
                index = iy * sw + ix
              if (ix < 0 || ix >= sw || mask[index] !== p[2]) continue
              dst.set(src.subarray(index * 4, index * 4 + 4), at)
              total = 1
              break
            }
        }
      } else if (a > 0) {
        dst[at] = r / a
        dst[at + 1] = g / a
        dst[at + 2] = b / a
        dst[at + 3] = a / total
      }
    }
  g.putImageData(image, 0, 0)
  return c
}
// In the live editor cache a nearest-neighbour index table. Export always re-samples the full master.
let layout = 1,
  atlasTable,
  atlasKey = '',
  atlasFrame
function paintAtlas() {
  const a = el('atlas')
  a.hidden = !layout
  el('sheet').classList.toggle('inAtlas', !!layout)
  el('layoutChoice').value = layout
  el('faceLabels').hidden = !(layout === 1 || layout === 2)
  el('faceLabels').innerHTML =
    layout === 1 ? '<span>正面</span><span>背面</span>' : '<span>北极</span><span>南极</span>'
  if (!layout) return
  const w = Math.max(256, Math.min(1536, Math.ceil(map.width / 4) * 4)),
    h = Math.round(w / layoutRatio(layout))
  const key = [map.width, layout, w].join()
  const g = a.getContext('2d')
  if (key !== atlasKey) {
    a.width = w
    a.height = h
    atlasKey = key
    atlasTable = new Int32Array(w * h).fill(-1)
    atlasFrame = g.createImageData(w, h)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const p = pageToUV(layout, (i + 0.5) / w, (j + 0.5) / h)
        if (p)
          atlasTable[j * w + i] =
            Math.min(map.width - 1, (p[0] * map.width) | 0) +
            map.width * Math.min(map.height - 1, (p[1] * map.height) | 0)
      }
  }
  const a32 = new Uint32Array(atlasFrame.data.buffer),
    pixels = new Uint32Array(ctx.getImageData(0, 0, map.width, map.height).data.buffer)
  for (let i = 0; i < a32.length; i++) {
    const index = atlasTable[i]
    if (index < 0) {
      a32[i] = 0
      continue
    }
    const px = pixels[index]
    a32[i] = px || ((((i % w) >> 4) ^ (Math.floor(i / w) >> 4)) & 1 ? 0x267b7b7b : 0x417b7b7b)
  }
  g.putImageData(atlasFrame, 0, 0)
}
function setLayout(id) {
  layout = id
  sheetZoom = 1
  pan = [0, 0]
  paintAtlas()
  drawGuides()
  fit()
  status()
}
// Guides and labels use the same angular convention as the sampling functions.
function atlasGuide(id, w, labels = true) {
  const h = Math.round(w / layoutRatio(id)),
    c = surface(w, h),
    g = c.getContext('2d')
  if (!id) {
    guides(g, w, h, labels)
    return c
  }
  const W = 1600,
    H = W / layoutRatio(id),
    ink = '#57b4fa'
  g.scale(w / W, h / H)
  function stroke(color, line = 1.6) {
    g.lineWidth = line
    g.strokeStyle = color
    g.stroke()
  }
  function label(x, y, str, size = 19) {
    if (!labels) return
    g.save()
    g.font = '600 ' + size + 'px "PingFang SC",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const len = g.measureText(str).width + size
    g.fillStyle = '#192e47d9'
    g.beginPath()
    g.roundRect(x - len / 2, y - size * 0.75, len, size * 1.5, size * 0.3)
    g.fill()
    g.fillStyle = '#eef8ff'
    g.fillText(str, x, y)
    g.restore()
  }
  function curve(fn, n, style, width) {
    let last
    g.beginPath()
    for (let j = 0; j <= n; j++) {
      const [u, v] = fn(j / n),
        q = uvToPage(id, u, v),
        x = q[0] * W,
        y = q[1] * H
      if (!last || last[2] !== q[2] || Math.hypot(x - last[0], y - last[1]) > 32) g.moveTo(x, y)
      else g.lineTo(x, y)
      last = [x, y, q[2]]
    }
    stroke(style, width)
  }
  for (let i = 0; i < 24; i++)
    curve((t) => [i / 24, t], 300, i % 6 ? '#779dbfe6' : ink, i % 6 ? 2.25 : 3)
  for (let i = 1; i < 12; i++)
    curve((t) => [t, i / 12], 600, i === 6 ? ink : '#779dbfe6', i === 6 ? 3 : 2.25)
  if (id === 1 || id === 2) {
    for (let i = 0; i < 2; i++) {
      const x = 400 + i * 800
      g.beginPath()
      g.arc(x, 400, discRadius * H, 0, Math.PI * 2)
      stroke(ink, 3)
      if (id === 1) label(x, 400, i ? '背面 · 180°' : '正面 · 0°', 25)
      else label(x, 400, i ? '南极 · S' : '北极 · N', 25)
      for (let j = 0; j < 4; j++) {
        let f =
          id === 1
            ? [
                ['北极', '东 90°', '南极', '西 90°'],
                ['北极', '西 90°', '南极', '东 90°'],
              ]
            : [
                ['背面', '东 90°', '正面', '西 90°'],
                ['正面', '东 90°', '背面', '西 90°'],
              ]
        label(x + Math.sin(j * Math.PI * 0.5) * 320, 400 - Math.cos(j * Math.PI * 0.5) * 330, f[i][j])
      }
    }
  } else if (id === 4) {
    // Matching letters denote non-adjacent edges of the unfolded cube.
    const sides = [
      ['A', '', 'D', 'G'],
      ['', '', '', ''],
      ['C', '', 'F', ''],
      ['B', 'G', 'E', ''],
      ['B', 'C', '', 'A'],
      ['', 'F', 'E', 'D'],
    ]
    cubeCells.forEach(([a, b], f) => {
      g.beginPath()
      g.rect(a * 400, b * 400, 400, 400)
      stroke(ink, 3)
      label(a * 400 + 200, b * 400 + 200, faceNames[f], 25)
      sides[f].forEach((s, i) => {
        if (s)
          label(
            a * 400 + 200 + 172 * Math.sin(i * Math.PI * 0.5),
            b * 400 + 200 - 172 * Math.cos(i * Math.PI * 0.5),
            s,
          )
      })
    })
  } else {
    const n = id === 3 ? 9 : 1
    for (let j = 0; j < n; j++) {
      let x = ((j + 0.5) * W) / n
      for (let sign of [-1, 1]) {
        g.beginPath()
        for (let k = 0; k <= 200; k++)
          g.lineTo(x + ((sign * W * 0.5) / n) * Math.sin((Math.PI * k) / 200), (H * k) / 200)
        stroke(ink, 3)
      }
      label(
        x,
        H * 0.5,
        id === 3
          ? j === 4
            ? '05 · 正面'
            : String(j + 1).padStart(2, '0') + ' · ' + (j - 4) * 40 + '°'
          : '正面 · 0°',
        id === 3 ? 18 : 24,
      )
    }
    if (id === 5) {
      label(400, 400, '西 90°')
      label(1200, 400, '东 90°')
    }
    label(800, 82, '北极')
    label(800, 718, '南极')
  }
  // Each dashed circle has a geodesic radius of 5 degrees, even in the polar area.
  if (labels) {
    g.setLineDash([5, 4])
    for (const lat of [-60, -30, 0, 30, 60])
      for (const lon of id === 3
        ? [-160, -120, -80, -40, 0, 40, 80, 120, 160]
        : [-150, -105, -60, -30, 30, 60, 105, 150]) {
        const b = lat * rad,
          d = 5 * rad
        curve(
          (t) => {
            const angle = t * 2 * Math.PI
            const phi = Math.asin(
              Math.sin(b) * Math.cos(d) + Math.cos(b) * Math.sin(d) * Math.cos(angle),
            )
            const dl = Math.atan2(
              Math.sin(angle) * Math.sin(d) * Math.cos(b),
              Math.cos(d) - Math.sin(b) * Math.sin(phi),
            )
            return [wrap(0.5 + lon / 360 + dl / (2 * Math.PI)), 0.5 - phi / Math.PI]
          },
          64,
          '#30bebe',
          3,
        )
      }
  }
  return c
}
// Draw a true circular cap one latitude strip at a time. The longitude span
// follows the spherical cosine rule, including full rows at a pole.
function capSpan(latitude, center, radius) {
  const c = Math.cos(latitude) * Math.cos(center)
  if (c < 1e-11) return Math.abs(latitude - center) <= radius ? Math.PI : 0
  return Math.acos(clamp((Math.cos(radius) - Math.sin(latitude) * Math.sin(center)) / c, -1, 1))
}
function sphericalSegment(g, w, h, a, b, diameter) {
  const R = h / Math.PI,
    radius = Math.min(Math.PI, diameter / (2 * R))
  function direction(pt) {
    const lon = pt[0] / R - Math.PI,
      lat = Math.PI / 2 - pt[1] / R
    return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
  }
  const start = direction(a),
    end = direction(b)
  const angle = Math.acos(clamp(start[0] * end[0] + start[1] * end[1] + start[2] * end[2], -1, 1))
  const count = Math.max(1, Math.ceil(angle / Math.max(1 / R, radius * 0.5)))
  const scale = 1 / Math.sin(angle || 1)
  for (let i = 1; i <= count; i++) {
    const A = angle < 1e-6 ? 0 : scale * Math.sin(angle * (1 - i / count))
    const B = angle < 1e-6 ? 1 : scale * Math.sin((angle * i) / count)
    const cx = (Math.PI + Math.atan2(A * start[0] + B * end[0], A * start[2] + B * end[2])) * R
    const center = Math.asin(clamp(A * start[1] + B * end[1], -1, 1))
    const low = Math.max(0, Math.floor((Math.PI / 2 - center - radius) * R))
    const high = Math.min(h, Math.ceil((Math.PI / 2 - center + radius) * R))
    for (let row = low; row < high; row++) {
      const dx = R * capSpan(Math.PI / 2 - (row + 0.5) / R, center, radius)
      if (dx <= 0) continue
      g.rect(cx - dx, row, 2 * dx, 1)
      if (cx - dx < 0) g.rect(cx - dx + w, row, 2 * dx, 1)
      if (cx + dx > w) g.rect(cx - dx - w, row, 2 * dx, 1)
    }
  }
}
// Paths in an unfolded sheet are clipped against its own valid faces.
// Stop sampling through the blank space between separate lobes or discs.
function pageShape(g, w, h, start, pt, mode, size) {
  const [x, y] = uvToPage(layout, start[0] / w, start[1] / h),
    [u, v] = uvToPage(layout, pt[0] / w, pt[1] / h)
  function section(fn, length) {
    let last = null,
      prevCell
    const steps = Math.max(1, Math.ceil((length * w) / Math.max(1, size * 0.34)))
    for (let k = 0; k <= steps; k++) {
      const p = pageToUV(layout, ...fn(k / steps))
      if (!p) {
        last = null
        continue
      }
      const q = [p[0] * w, p[1] * h]
      if (size > 1) sphericalSegment(g, w, h, last && prevCell === p[2] ? last : q, q, size)
      else g.rect(Math.floor(q[0]), Math.floor(q[1]), 1, 1)
      last = q
      prevCell = p[2]
    }
  }
  const dx = u - x,
    dy = v - y
  if (mode === 'line') section((t) => [x + dx * t, y + dy * t], Math.hypot(dx, dy))
  else if (mode === 'circle')
    section(
      (t) => [
        x + (dx * (1 + Math.cos(t * 2 * Math.PI))) / 2,
        y + (dy * (1 + Math.sin(t * 2 * Math.PI))) / 2,
      ],
      Math.PI * Math.max(Math.abs(dx), Math.abs(dy)),
    )
  else {
    for (const h of [y, v]) section((t) => [x + t * dx, h], Math.abs(dx))
    for (const l of [x, u]) section((t) => [l, y + t * dy], Math.abs(dy))
  }
}

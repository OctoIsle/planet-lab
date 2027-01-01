// A position is a unit vector. Terrain and coastline detail are sampled in 3D,
// independent of any map seam. Landmarks are placed in local tangent frames.
const planetStories = [
  ['星芽牧场', '草原', '居民在小屋前照看星星长出的幼苗。越过风车丘，海的另一边还有一座白塔。'],
  ['花信湖', '春日', '樱林围住了小小的茶亭。居民在树下等一阵带着花瓣的风。'],
  ['晚安灯塔', '夜航', '居民点亮海岬的灯塔，一串暖光穿过深蓝色海峡。'],
  ['云鲸洄游', '海洋', '岛屿散落在浅海。长着小树的云鲸浮上海面，来找岸边的朋友。'],
  ['落星沙丘', '荒漠', '沙丘间的绿洲藏着一座观星台，居民每晚都来这里数星星。'],
  ['月霜松林', '雪国', '极地积雪接上冻湖。居民在杉林间为回家的旅人留了一扇亮窗。'],
]
const firstPlanet = worlds.length
worlds.push(...planetStories)
const planetIDs = planetStories.map((_, i) => firstPlanet + i)
function sphereXYZ(lon, lat) {
  const c = Math.cos(lat * rad)
  return [c * Math.sin(lon * rad), Math.sin(lat * rad), c * Math.cos(lon * rad)]
}
function randomSeries(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function volumeNoise(seed) {
  const r = randomSeries(seed),
    v = new Float32Array(64 * 64 * 64)
  for (let i = 0; i < v.length; i++) v[i] = r() * 2 - 1
  return (x, y, z) => {
    x += 24.4
    y += 27.8
    z += 31.3
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z)
    x -= ix
    y -= iy
    z -= iz
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    z *= z * (3 - 2 * z)
    const a = ix & 63,
      b = (ix + 1) & 63,
      c = (iy & 63) * 64,
      d = ((iy + 1) & 63) * 64,
      e = (iz & 63) * 4096,
      f = ((iz + 1) & 63) * 4096
    return (
      ((v[a + c + e] * (1 - x) + v[b + c + e] * x) * (1 - y) +
        (v[a + d + e] * (1 - x) + v[b + d + e] * x) * y) *
        (1 - z) +
      ((v[a + c + f] * (1 - x) + v[b + c + f] * x) * (1 - y) +
        (v[a + d + f] * (1 - x) + v[b + d + f] * x) * y) *
        z
    )
  }
}
const planetColors = [
  '142c72 1357a2 1186bb 1fbdcb 89ebcf fff3bd ebc574 a7d956 81c744 49a64b 237d51 456446',
  '2f478a 417ac0 62b1dd 63cfd6 abf3dc fff3cc edb483 e4ca82 b9cf7c 8cba82 608c80 624e69',
  '090d2c 101e52 1c3477 2357a2 468ece 96d4de 6b6993 2c7190 245484 263c71 212951 171a3e',
  '143d7c 1162a4 148ebe 0cb7c3 72ead5 fffaee ffd994 9ad656 45be6d 1ca58a 147370 0e5055',
  '233a6a 315881 358598 47bcb5 7fddd1 fff5c3 f9e4a4 f5c97a eca161 da7353 b45449 78334b',
  '112d62 204b82 2e89ad 66bfdc 98ebf0 e1ffff c0d9eb 9ac8eb b5def9 e6f6ff f4feff cddaea',
]
const landmarksOnSphere = [
  [
    [-6, 7, 32],
    [-39, 23, 25],
    [37, -25, 25],
    [68, 44, 24],
    [112, 8, 32],
    [153, -46, 29],
    [-149, 28, 32],
    [-95, -30, 27],
    [-107, 55, 20],
    [5, -64, 12],
  ],
  [
    [-7, 2, 30],
    [25, 26, 30],
    [-46, -25, 19],
    [92, 12, 30],
    [116, -22, 28],
    [-128, 43, 34],
    [171, -12, 29],
    [-74, 1, 19],
    [-29, 64, 15],
  ],
  [
    [-8, -4, 31],
    [-41, -21, 24],
    [48, 21, 29],
    [122, -35, 39],
    [-166, 19, 31],
    [-81, 30, 21],
    [175, 39, 31],
    [61, -67, 12],
  ],
  [
    [-23, 5, 11],
    [19, -23, 17],
    [-53, 25, 14],
    [142, 5, 21],
    [91, 42, 15],
    [46, 16, 14],
    [-109, -26, 20],
    [-158, 33, 20],
    [-57, -51, 13],
  ],
  [
    [0, 7, 40],
    [-35, -36, 27],
    [44, 22, 39],
    [91, -3, 24],
    [115, -27, 31],
    [-128, -16, 43],
    [-174, 36, 31],
    [-90, 42, 34],
    [133, 56, 21],
  ],
  [
    [-6, -3, 34],
    [-42, 22, 26],
    [54, -29, 31],
    [20, 35, 25],
    [100, 33, 39],
    [-155, -20, 30],
    [-70, -51, 22],
    [-34, 71, 28],
  ],
]
function planetStops(id) {
  const points = landmarksOnSphere[id - firstPlanet]
  return [points[4], points[6], [0, 0]].map(([lon, lat]) => ({ lon, lat }))
}
function terrainField(id) {
  const field = volumeNoise(2818 + id * 538),
    caps = landmarksOnSphere[id].map(([a, b, c]) => [...sphereXYZ(a, b), Math.cos(c * rad)])
  return function height(x, y, z) {
    let h = -1
    for (let i = 0; i < caps.length; i++) {
      const q = caps[i]
      h = Math.max(h, x * q[0] + y * q[1] + z * q[2] - q[3])
    }
    const a = field(x * 3.6, y * 3.6, z * 3.6),
      b = field(x * 9.1, y * 9.1, z * 9.1)
    const c = field(x * 21, y * 21, z * 21),
      d = field(x * 54, y * 54, z * 54)
    const noise =
      0.132 * a + 0.07 * b + 0.037 * c + 0.019 * d + 0.009 * field(x * 119, y * 119, z * 119)
    const pole = (Math.abs(y) - (id === 5 ? 0.79 : 0.952)) * 0.99
    const land = Math.max(h, pole, 0.052 * a + 0.062 * b - 0.086)
    const level = land + noise * (id === 3 ? 0.65 : 1)
    return id === 3
      ? Math.min(level, 0.78 - z + noise * 0.5)
      : Math.max(level, 0.066 - 0.75 * (1 - z) + noise * 0.22)
  }
}
function sphericalPlanet(id, width = 2048) {
  const r = randomSeries(3800 + id * 97),
    n = volumeNoise(23 + id * 381),
    field = terrainField(id)
  const w = Math.min(1280, width),
    h = w / 2,
    canvas = surface(w, h),
    g = canvas.getContext('2d')
  const image = g.createImageData(w, h),
    pixels = image.data,
    height = new Float32Array(w * h)
  const colors = planetColors[id]
    .split(' ')
    .map((s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)))
  const sin = [],
    cos = []
  for (let i = 0; i < w; i++) {
    sin[i] = Math.sin(((i + 0.5) / w - 0.5) * Math.PI * 2)
    cos[i] = Math.cos(((i + 0.5) / w - 0.5) * Math.PI * 2)
  }
  for (let j = 0; j < h; j++) {
    const v = (0.5 - (j + 0.5) / h) * Math.PI,
      y = Math.sin(v),
      c = Math.cos(v)
    for (let i = 0; i < w; i++) height[i + j * w] = field(c * sin[i], y, c * cos[i])
  }
  for (let j = 0; j < h; j++) {
    const lat = (0.5 - (j + 0.5) / h) * Math.PI,
      y = Math.sin(lat),
      c = Math.cos(lat)
    for (let i = 0; i < w; i++) {
      const index = i + w * j,
        t = 4 * index,
        x = sin[i] * c,
        z = cos[i] * c,
        d = height[index]
      const fine = n(x * 47, y * 47, z * 47),
        broad = n(x * 8, y * 8, z * 8)
      const coast = d < 0.0068
      let val = coast
        ? 4.87 + Math.max(-4.72, d * 24) + 0.4 * broad + 0.12 * fine
        : d < 0.019
          ? 5.6 + (d - 0.007) * 50
          : 7 + Math.min(3.92, Math.max(0, (d - 0.025) * 15 + fine * 0.32 + broad * 0.6))
      if (id === 4 && d > 0.027) val += Math.sin(d * 210 + 4 * broad) * 0.4
      const ice = Math.abs(y) > (id === 5 ? 0.8 : 0.96) + 0.035 * broad
      val = clamp(val, 0, 10.99)
      const cell = val | 0,
        blend = val - cell
      const dx = height[j * w + ((i + 1) % w)] - height[j * w + ((i + w - 1) % w)],
        dy = (height[index + w] ?? d) - (height[index - w] ?? d)
      let shade =
        clamp((dx / Math.max(0.12, c) + dy) * (d > 0 ? 6.8 : 1.3), -0.32, 0.21) +
        fine * 0.035 +
        0.04 * broad
      if (d > -0.034 && d < -0.029) shade += 0.25
      if (d > -0.085 && d < -0.082) shade += 0.09
      const snow = ice ? clamp((Math.abs(y) - 0.912 + 0.07 * broad) * 20, 0, 1) : 0
      for (let k = 0; k < 3; k++) {
        const channel = colors[cell][k] * (1 - blend) + colors[cell + 1][k] * blend
        pixels[t + k] =
          (channel * (1 - snow) + (id === 2 ? 104 + 50 * k : 217 + 20 * k) * snow) * (1 + shade)
      }
      pixels[t + 3] = 255
    }
  }
  g.putImageData(image, 0, 0)
  const result = surface(width, width / 2),
    out = result.getContext('2d')
  out.drawImage(canvas, 0, 0, width, width / 2)
  const radius = width / (Math.PI * 2)
  function stamp(sprite, lon, lat, size, angle = 0, opacity = 1) {
    const obj = {
      img: sprite,
      x: wrap(lon / 360 + 0.5) * width,
      y: ((0.5 - lat / 180) * width) / 2,
      width: 2 * radius * Math.sin((size * rad) / 2),
      angle,
    }
    const { layer, left, top } = projectedLayer(obj, width, width / 2)
    out.globalAlpha = opacity
    out.drawImage(layer, left, top)
    if (left < 0) out.drawImage(layer, left + width, top)
    if (left + layer.width > width) out.drawImage(layer, left - width, top)
    out.globalAlpha = 1
  }
  const art = planetArt(id),
    things = []
  const directions = (lon, lat) => sphereXYZ(lon, lat)
  const keepClear = [4, 6].map((i) => directions(...landmarksOnSphere[id][i]))
  function protectedSite(x, y, z) {
    return keepClear.some(([a, b, c]) => x * a + y * b + z * c > 0.952)
  }
  // A golden-angle sequence covers the sphere uniformly; independent jitter breaks visible rows.
  const total = width < 600 ? 1700 : 3700
  for (let j = 0; j < total; j++) {
    const y = 1 - (2 * (j + 0.5)) / total,
      lat = Math.asin(y) / rad,
      lon = wrap(j * 137.50776 + 18 * r(), 360) - 180
    const [x, , z] = directions(lon, lat),
      d = field(x, y, z),
      patch = n(x * 5, y * 5, z * 5)
    if (z > 0.91 || Math.abs(y) > 0.991 || protectedSite(x, y, z)) continue
    if (d > 0.028 && patch > -0.25 && r() < 0.66) {
      let plant = d > 0.154 && patch > 0.08 ? 'peak' : r() < 0.63 ? 'tree' : 'small'
      let size = plant === 'peak' ? 10 + r() * 8 : 3.2 + r() * 5
      if (id === 4 && plant === 'tree' && r() < 0.68) continue
      things.push([art[plant], lon, lat, size, r() * 12 - 6])
      if (plant === 'tree' && r() < 0.5)
        things.push([
          art.small,
          lon + (size * 0.41) / Math.cos(lat * rad),
          lat - size * 0.25,
          size * 0.72,
        ])
    } else if (d < -0.04 && r() < 0.29)
      things.push([art.wave, lon, lat, 1.5 + r() * 5, r() * 16 - 8, 0.6])
    else if (d > 0.01 && r() < 0.7) things.push([art.flower, lon, lat, 1.3 + 2 * r()])
  }
  things.sort((a, b) => b[2] - a[2]).forEach((t) => stamp(...t))
  // Same angular scale at any latitude, including the rear meridian and polar caps.
  for (const k of [4, 6]) {
    const [lon, lat] = landmarksOnSphere[id][k]
    stamp(k === 4 ? art.mill : art.tower, lon, lat, 21)
    stamp(art.tree, lon + 10, lat - 4, 11)
    stamp(art.small, lon - 11, lat - 5, 9)
  }
  for (let k = 0; k < 27; k++) {
    const lon = r() * 360 - 180,
      lat = Math.asin(r() * 2 - 1) / rad
    if ((Math.abs(lon) < 34 && Math.abs(lat) < 36) || protectedSite(...directions(lon, lat))) continue
    const d = field(...directions(lon, lat))
    if (d < -0.075 && k % 3 === 0 && Math.abs(lat) < 64) stamp(art.boat, lon, lat, 7 + r() * 5)
    else stamp(art.cloud, lon, lat, 10 + r() * 21, r() * 28 - 14, id === 2 ? 0.42 : 0.77)
  }
  if (id !== 3) {
    stamp(art.path, -1, -11, 29)
    stamp(art.tree, -17, 7, 15)
    stamp(art.small, -22, 0, 11)
    stamp(art.tree, 13, 5, 17)
    stamp(art.small, 18, 0, 11)
    stamp(
      [art.home, art.pagoda, art.tower, art.whale, art.observatory, art.home][id],
      -4,
      5,
      id === 2 ? 28 : 25,
    )
    stamp(art.flower, -12, -9, 5)
    stamp(art.flower, 14, -8, 5)
    stamp(art.friend, 6, -8, 14)
    stamp(art.tree, -16, -12, 11)
  } else {
    stamp(art.whale, -3, 2, 49)
    stamp(art.friend, 5, 12, 12)
    stamp(art.tree, -10, 12, 12)
  }
  stamp(art.cloud, -27, 26, 20, -8, 0.87)
  stamp(art.cloud, 29, -20, 15, 8, 0.87)
  return result
}
function planetArt(id) {
  const spring = id === 1,
    night = id === 2,
    snow = id === 5,
    dry = id === 4
  const ink = night ? '#182044' : '#263550',
    wood = '#80423a',
    milk = '#fff2bf',
    red = '#ef5140',
    blue = '#23568c'
  const shade = 'rgba(18,34,68,.27)',
    gold = '#ffdb65',
    leaves = [
      ['#115845', '#219751', '#8ed83a'],
      ['#a74972', '#f782ad', '#ffd0d8'],
      ['#131b4b', '#204877', '#388ca1'],
      ['#02526e', '#0e9776', '#5adf95'],
      ['#9e543b', '#e67a2c', '#ffd354'],
      ['#2e527d', '#659acf', '#eefaff'],
    ][id]
  const stamps = {}
  let g
  function draw(name, fn) {
    const canvas = surface(180)
    g = canvas.getContext('2d')
    g.scale(1.8, 1.8)
    g.lineCap = g.lineJoin = 'round'
    fn()
    stamps[name] = canvas
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fill()
  }
  function path(c, d, w = 0) {
    if (w) {
      g.strokeStyle = c
      g.lineWidth = w
      g.stroke(new Path2D(d))
    } else {
      g.fillStyle = c
      g.fill(new Path2D(d))
    }
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function glow(x, y, r, c) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r)
    fill.addColorStop(0, c)
    fill.addColorStop(1, '#fff08000')
    oval(x, y, r, r, fill)
  }
  function star(x, y, s, c) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    path(c, 'M0 -1 Q.14 -.14 .84 0 Q.14 .12 0 1 Q-.14 .12 -.84 0 Q-.14 -.14 0 -1')
    g.restore()
  }
  draw('wave', () => {
    if (night) {
      glow(50, 50, 46, '#f6d569ef')
      star(50, 50, 21, milk)
    } else path('#f2ffffab', 'M7 48 Q22 54 39 46 T72 46 L91 46', 6)
  })
  draw('cloud', () => {
    const base = night ? '#4674b7' : '#b2e2f5',
      bright = night ? '#86b5fc' : '#fffef7'
    oval(52, 64, 44, 10, shade)
    for (const [x, y, r] of [
      [24, 52, 14],
      [42, 42, 21],
      [66, 48, 18],
      [83, 55, 10],
    ]) {
      oval(x, y, r, r, base)
      oval(x - 2, y - 4, r * 0.95, r * 0.86, bright)
    }
    oval(48, 55, 41, 8, bright)
  })
  draw('boat', () => {
    oval(50, 82, 46, 7, '#9debf2')
    path(wood, 'M6 66 H93 L76 84 H27Z')
    rect(45, 8, 4, 61, wood)
    path('#fffbdf', 'M41 15 V62 H6 Z M52 22 L85 62 H52Z')
    path(red, 'M48 8 L73 14 L48 22Z')
  })
  draw('flower', () => {
    if (night) glow(48, 50, 45, '#ffda59')
    oval(48, 70, 32, 14, shade)
    for (let i = 0; i < 5; i++)
      oval(
        50 + 21 * Math.sin(i * 1.256),
        50 + 21 * Math.cos(i * 1.256),
        14,
        14,
        night ? gold : spring ? '#fff' : milk,
      )
    oval(50, 50, 14, 14, red)
  })
  for (const type of ['tree', 'small'])
    draw(type, () => {
      oval(56, 83, 35, 11, shade)
      rect(42, 48, 12, 36, wood)
      if (spring || dry || (type === 'small' && !snow)) {
        for (let [x, y, r] of [
          [30, 50, 23],
          [67, 51, 23],
          [49, 36, 30],
          [44, 57, 21],
        ]) {
          oval(x + 2, y + 6, r, r, leaves[0])
          oval(x, y, r, r, leaves[1])
          oval(x - 6, y - 7, r * 0.75, r * 0.68, leaves[2])
        }
        if (spring)
          for (let [x, y] of [
            [35, 31],
            [56, 42],
            [20, 57],
            [51, 24],
            [66, 66],
          ])
            oval(x, y, 4, 4, '#fff3e1')
      } else {
        for (let j = 0; j < 3; j++) {
          g.save()
          g.translate(50, 72 - j * 18)
          g.scale(1 - 0.19 * j, 1 - 0.08 * j)
          path(leaves[0], 'M-36 0 L0 -41 36 0 Q8 13 -36 0')
          path(leaves[1], 'M-36 0 L0 -41 11 -3 Q-14 4 -36 0')
          path(leaves[2], 'M-34 -2 L0 -41 -4 -14Z')
          if (snow) path('#e4fbff', 'M-25 -12 L0 -43 24 -12 8 -15 -4 -6 -14 -14Z')
          g.restore()
        }
      }
    })
  draw('peak', () => {
    oval(53, 80, 43, 10, shade)
    path(dry ? '#b65031' : night ? '#192960' : '#536b84', 'M2 78 L45 9 57 16 98 78 65 85 39 82Z')
    path(dry ? '#ee974d' : night ? '#3a5487' : '#99adad', 'M2 78 L45 9 55 26 34 71 25 65Z')
    path(dry ? '#ffca6b' : night ? '#8bcbee' : '#f5fdff', 'M19 51 L45 9 56 14 77 49 55 38 48 54 36 40Z')
  })
  draw('path', () => {
    path('#a16a46bb', 'M38 10 Q17 41 48 45 T44 89', 14)
    path('#fce3a6', 'M38 8 Q17 39 48 43 T44 87', 11)
    path('#fffdd5', 'M8 28 L39 25 M66 26 L96 24 M12 21 V34 M28 20 V33 M76 19 V33 M91 18 V32', 4)
  })
  draw('home', () => {
    oval(53, 81, 42, 10, shade)
    rect(15, 46, 68, 34, wood)
    rect(18, 45, 38, 32, '#fff5c5')
    rect(56, 44, 24, 33, '#e3ac65')
    rect(65, 11, 10, 23, wood)
    rect(63, 9, 14, 5, '#f8c28e')
    path(wood, 'M5 51 34 16 H67 L96 52 90 56 51 56Z')
    path(snow ? '#88acdc' : '#ce3441', 'M34 16 H69 L96 51 H55Z')
    path(milk, 'M12 48 35 22 57 48Z')
    path(snow ? '#fff' : '#ff6945', 'M5 48 34 13 H68 L78 26 H44 L36 22 12 54Z')
    path('#ffda86', 'M9 48 35 16 H67', 3)
    rect(27, 57, 14, 23, '#79412e')
    oval(34, 57, 7, 7, '#79412e')
    oval(37, 67, 1.8, 1.8, gold)
    rect(59, 55, 16, 15, wood)
    rect(61, 57, 12, 11, snow ? gold : blue)
    path('#fff1b7', 'M67 57 V68 M61 62 H73', 1.5)
    oval(35, 40, 5, 5, blue)
    if (snow) glow(67, 62, 19, '#ffdb58ad')
    oval(72, 4, 6, 3, '#fffbecbb')
  })
  draw('tower', () => {
    oval(54, 88, 35, 10, shade)
    path('#f5eece', 'M40 32 H61 L74 86 H25Z')
    path(red, 'M35 47 H65 L68 58 H32Z M29 71 H70 L73 81 H26Z')
    path(shade, 'M53 32 H61 L74 86 H56Z')
    rect(32, 14, 36, 22, ink)
    rect(37, 18, 26, 15, gold)
    rect(30, 33, 40, 4, ink)
    path(red, 'M29 15 50 2 71 15Z')
    if (night) {
      path('#fff4b66b', 'M51 23 100 6 V37Z')
      glow(50, 25, 45, '#ffcb43')
      star(50, 25, 19, '#fff')
    }
  })
  draw('mill', () => {
    oval(50, 85, 35, 8, shade)
    path(milk, 'M27 86 38 36 H62 L74 86Z')
    path(wood, 'M23 38 50 14 77 38Z')
    rect(45, 69, 10, 16, wood)
    g.translate(50, 46)
    g.rotate(0.6)
    for (let i = 0; i < 4; i++) {
      rect(-2, 0, 5, 42, wood)
      rect(2, 9, 12, 33, '#fffde2')
      g.rotate(Math.PI / 2)
    }
    oval(0, 0, 6, 6, red)
  })
  draw('pagoda', () => {
    oval(50, 86, 41, 9, shade)
    for (let i = 0; i < 3; i++) {
      g.save()
      g.translate(50, 84 - 22 * i)
      g.scale(1 - i * 0.17, 1)
      rect(-26, -21, 52, 21, '#be4252')
      for (let j = -2; j <= 2; j++) rect(10 * j - 3, -18, 6, 15, milk)
      path('#363558', 'M-43 -29 Q-20 -23 0 -43 19 -23 43 -29 L35 -19 H-35Z')
      path('#616282', 'M-43 -29 Q-20 -23 0 -43 19 -23 43 -29', 4)
      g.restore()
    }
    rect(48, 1, 4, 9, gold)
  })
  draw('observatory', () => {
    oval(56, 82, 43, 10, shade)
    rect(18, 52, 64, 30, milk)
    oval(50, 50, 32, 32, blue)
    oval(44, 45, 26, 26, '#3d93a2')
    rect(14, 49, 72, 35, milk)
    rect(14, 49, 72, 6, wood)
    for (let j = 0; j < 4; j++) rect(24 + j * 16, 61, 6, 15, blue)
    path(ink, 'M47 35 79 9', 13)
    path('#6eaac9', 'M44 32 76 6', 6)
    path(ink, 'M71 4 84 18', 8)
  })
  draw('whale', () => {
    oval(48, 66, 41, 13, '#00559168')
    path('#fff7dc', 'M4 55 Q1 26 35 26 Q68 26 76 49 Q84 54 89 38 L96 44 Q86 77 39 75 Q9 78 4 55')
    path('#4581c4', 'M4 55 Q1 24 35 24 Q68 24 76 48 Q84 54 89 38 L96 44 Q75 66 4 55')
    path(
      '#315c9d',
      'M88 47 Q73 40 74 27 Q84 26 88 37 Q91 26 99 25 Q102 41 88 47 M37 60 Q51 75 68 65 L56 54Z',
    )
    oval(21, 48, 3, 4, ink)
    oval(15, 51, 4, 2, '#f7b8b5')
    star(54, 42, 8, milk)
    star(62, 48, 4, milk)
  })
  draw('friend', () => {
    oval(53, 86, 38, 9, shade)
    path(ink, 'M23 73 Q6 28 39 24 Q70 22 65 69 L59 80 35 82Z')
    rect(26, 66, 11, 20, ink)
    rect(49, 66, 11, 20, ink)
    oval(41, 51, 25, 25, '#fffbdf')
    oval(34, 48, 3, 6, ink)
    oval(51, 48, 3, 6, ink)
    path(red, 'M20 66 Q46 76 65 64 L73 70', 8)
    path(leaves[0], 'M74 82 Q83 58 76 38', 4)
    oval(72, 65, 8, 4, leaves[2])
    glow(77, 34, 23, '#ffcb2c')
    star(77, 36, 16, gold)
  })
  return stamps
}

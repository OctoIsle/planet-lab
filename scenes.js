// Original equirectangular test worlds. All drawing uses a seeded, repeatable sequence.
const worlds = [
  ['晴湾群岛', '像素画', '碧海、松林和红顶小屋。检查海岸线与角色细节。'],
  ['樱花之森', '手绘', '粉色树冠和曲折的河道。检查邻近色与细线。'],
  ['极光雪境', '低多边形', '冷色雪坡与高亮雪线。检查明暗层次。'],
  ['落日沙洲', '微缩景观', '暖金色沙丘与绿洲。检查色带与阴影。'],
  ['星夜灯火', '像素画', '深蓝夜海与零星窗灯。检查暗部和光晕。'],
  ['熔岩之心', '低多边形', '高反差熔岩边界。检查高亮颜色溢出。'],
  ['像素测试图', '校准', 'RGB 色阶、灰阶、单像素条纹和棋盘格。'],
]
function surface(w, h = w) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  return a
}
function makeWorld(id = 0) {
  const w = 640,
    h = 320,
    c = surface(w, h),
    g = c.getContext('2d')
  if (id === 6) {
    c.width = 512
    c.height = 256
    for (let i = 0; i < 512; i++) {
      let q = i >> 1
      ;[
        [q, q, q],
        [q, 0, 0],
        [0, q, 0],
        [0, 0, q],
      ].forEach((a, j) => {
        g.fillStyle = 'rgb(' + a.join(',') + ')'
        g.fillRect(i, j * 32, 1, 32)
      })
      for (let j = 0; j < 128; j++) {
        let n = 1 << (i >> 7)
        g.fillStyle = (((i / n) | 0) + ((j / n) | 0)) % 2 ? '#fff' : '#000'
        g.fillRect(i, 128 + j, 1, 1)
      }
    }
    return c
  }
  const pink = id === 1,
    ice = id === 2,
    sand = id === 3,
    night = id === 4,
    fire = id === 5
  let seed = 97331 + id * 7982
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const col = (s) => s.split(' ').map((x) => '#' + x)
  const pal = [
    '091f61 103a8d 0958ab 0778c5 069ad5 12c4d9 66e6dc d0fcdb fce593 f0ab51 c36639 903c32 28653b 61a63e 96cb43 bddf53 ebe775',
    '263177 35469a 526cbe 519ada 72c4e0 94dde0 beeadf ffe8ce ffd8a3 e59177 9f5966 653756 547848 99b759 ccd367 ebdd89 f5e2aa',
    '131d51 263880 2f51a2 3372c2 339ed6 5bcdfa 89ebff d9faff d4edff 80b0df 5474b2 364980 5481b6 7cb3e5 a5def6 d5f3ff fffcff',
    '462253 78375e b65262 dc7052 eb884c f6ad57 f9cb72 fff2af ffd896 e68842 a94931 722739 b7662e e09335 f7b947 fbd16a ffeb96',
    '080e30 0d1948 132367 1c3886 2456b4 3778de 44bcf7 8acffd 8b81b6 695599 46357a 2a1951 1e3760 205280 276c96 258797 6bbbaa',
    '370d27 881425 c0251e ee431b ff7322 ffa439 ffd44a ffff9d de5832 a12931 552136 32142a 2a192c 39243b 533149 6a3b4a 945050',
  ][id]
    .split(' ')
    .map((x) => parseInt(x, 16))
  const p = pal.map((x) => '#' + x.toString(16).padStart(6, '0'))
  function box(x, y, a, b, f) {
    g.fillStyle = f
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b))
  }
  function poly(f, ...v) {
    g.beginPath()
    for (let i = 0; i < v.length; i += 2) g.lineTo(v[i], v[i + 1])
    g.closePath()
    g.fillStyle = f
    g.fill()
  }
  function oval(x, y, a, b, f) {
    g.beginPath()
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    g.fillStyle = f
    g.fill()
  }
  function line(f, n, ...v) {
    g.beginPath()
    g.moveTo(v[0], v[1])
    for (let i = 2; i < v.length; i += 2) g.lineTo(v[i], v[i + 1])
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = n
    g.strokeStyle = f
    g.stroke()
  }
  const noise = new Float32Array(256 * 256).map(() => r() - 0.5)
  function N(x, y, scale) {
    x /= scale
    y /= scale
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b
    const e = (i, j) => noise[(((i + w / scale) % (w / scale)) & 255) + (j & 255) * 256]
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    return (
      ((1 - u) * e(a, b) + u * e(a + 1, b)) * (1 - v) +
      ((1 - u) * e(a, b + 1) + u * e(a + 1, b + 1)) * v
    )
  }
  // Periodic archipelago terrain, shallow shelves and cliff overhangs
  const islands = [
    [315, 158, 81, 62],
    [355, 145, 60, 43],
    [261, 175, 38, 39],
    [351, 194, 37, 21],
    [135, 95, 60, 44],
    [86, 119, 42, 37],
    [100, 72, 37, 26],
    [158, 123, 42, 30],
    [523, 206, 67, 48],
    [572, 168, 38, 45],
    [544, 175, 57, 46],
    [494, 167, 39, 34],
    [443, 68, 34, 18],
    [596, 74, 20, 19],
    [90, 245, 30, 25],
    [160, 225, 22, 17],
    [231, 61, 17, 12],
    [395, 257, 26, 16],
    [284, 253, 14, 9],
    [194, 167, 10, 9],
    [455, 126, 12, 10],
    [640, 220, 18, 11],
    [333, 61, 14, 8],
    [206, 249, 12, 8],
    [37, 159, 12, 10],
    [460, 234, 15, 9],
  ]
  const dist = new Float32Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = x + y * w
      let d = -250,
        xx = x + N(x, y, 16) * 21 + N(x, y, 8) * 8,
        yy = y + N(x + 48, y, 16) * 20 + N(x + 48, y, 8) * 9
      for (const [a, b, s, t] of islands) {
        let dx = Math.abs(xx - a)
        dx = Math.min(dx, w - dx)
        d = Math.max(d, t - Math.sqrt(((dx * t) / s) ** 2 + (yy - b) ** 2))
      }
      dist[i] = d + N(x, y, 4) * 4 + N(x, y, 2) * 2
    }
  let img = g.createImageData(w, h),
    b = img.data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        d = dist[i],
        u = dist[i - 6 * w] || 0,
        m = dist[i - 3 * w] || 0
      const v = N(x, y, 16) * 0.8 + N(x, y, 8) * 0.35 + N(x, y, 4) * 0.35 + r() * 0.11
      let k =
        d > 4
          ? Math.max(12, Math.min(16, Math.floor(13.5 + Math.min(d / 12, 1.4) + v * 4)))
          : d > 2
            ? 8
            : d > 0
              ? 9
              : d > -1.4
                ? 10
                : u > 2 || m > 2
                  ? Math.floor(x % 7) < 3
                    ? 11
                    : 10
                  : d > -3.1
                    ? 7
                    : d > -6
                      ? 6
                      : d > -10
                        ? 5
                        : Math.min(5, Math.max(0, Math.floor(5.1 + d / 23 + v * 2.7)))
      let z = pal[k],
        l = 1 + (v - 0.06) * 0.14 + (r() - 0.5) * 0.054
      b[i * 4] = Math.min(255, (z >> 16) * l)
      b[i * 4 + 1] = Math.min(255, ((z >> 8) & 255) * l)
      b[i * 4 + 2] = Math.min(255, (z & 255) * l)
      b[i * 4 + 3] = 255
    }
  g.putImageData(img, 0, 0)
  for (let i = 0; i < 7500; i++) {
    const x = (r() * w) | 0,
      y = (r() * h) | 0,
      k = dist[x + y * w]
    if (k < -3) {
      box(x, y, 1 + 6 * r() ** 3, 1, r() < 0.6 ? '#a2ebff3f' : '#00143e2b')
      if (r() < 0.04) {
        box(x, y, 3, 1, '#ffffdcb5')
        box(x + 1, y - 1, 1, 3, '#ffffff98')
      }
    } else if (k > 4) {
      box(x, y, 1 + 2 * r(), 1, r() < 0.47 ? '#ffffa472' : '#21364544')
    }
  }
  const treeColor = col(
    [
      '123b34 0d6245 188140 45ae39 a9da39',
      '713753 ad5076 ed79a0 ffadba ffe4cc',
      '183360 136ba0 52aacc b2e7ff ffffff',
      '523332 60602a 729735 b7c333 ffec52',
      '181d41 193560 135a7d 118b99 77d9ac',
      '211428 501e33 962834 d54426 ffb034',
    ][id],
  )
  function pine(x, y, s) {
    const [a, b, c, d, e] = treeColor
    oval(x + 2, y, s * 0.4, s * 0.11, '#11183446')
    box(x - s * 0.06, y - s * 0.45, s * 0.12, s * 0.46, '#62352b')
    if (pink || sand) {
      for (let i = 0; i < 3; i++)
        oval(x + (i - 1) * s * 0.21, y - s * (0.57 + (i % 2) * 0.15), s * 0.24, s * 0.32, b)
      for (let i = 0; i < 28; i++) {
        let t = r() * 6.28,
          h = r() ** 0.5
        oval(
          x - s * 0.04 + Math.sin(t) * h * s * 0.4,
          y - s * 0.71 + Math.cos(t) * h * s * 0.27,
          s * 0.14,
          s * 0.14,
          [c, d, e][Math.max(0, Math.min(2, Math.round(1 - Math.cos(t) * h - Math.sin(t) * h)))],
        )
      }
    } else
      for (let i = 0; i < 3; i++) {
        let q = y - s * (0.1 + i * 0.21),
          k = s * (0.32 - i * 0.05)
        poly(a, x - k, q, x, q - s * 0.56, x + k, q, x, q + s * 0.06)
        poly(b, x - k, q, x, q - s * 0.56, x, q)
        poly(c, x - k, q - s * 0.035, x, q - s * 0.56, x + k * 0.6, q - s * 0.12, x, q - s * 0.045)
        poly(d, x - k, q - s * 0.035, x, q - s * 0.56, x - 0.05 * s, q - s * 0.18)
        if (i === 2)
          poly(
            e,
            x - k * 0.72,
            q - s * 0.2,
            x,
            q - s * 0.56,
            x + 0.1 * s,
            q - s * 0.29,
            x,
            q - s * 0.32,
          )
      }
  }
  function mountain(x, y, s) {
    const [a, b, c, d, e, f] = col(
      fire
        ? '271428 4d2434 783549 b64a3c f77022 fff581'
        : sand
          ? '783236 a84227 d46527 f29237 ffd274 ffe4a1'
          : night
            ? '181837 2a2e68 434e9e 546ad6 8badfd bff5ff'
            : '344661 516785 778a9a a3aca3 baddf6 fffef4',
    )
    poly(a, x - s * 0.91, y, x - s * 0.15, y - s * 0.93, x, y - s, x + s * 0.83, y, x, y + s * 0.05)
    poly(b, x - s * 0.6, y, x, y - s, x + s * 0.5, y - 0.08 * s, x + s * 0.16, y - 0.21 * s, x, y)
    poly(
      c,
      x - s * 0.91,
      y,
      x,
      y - s,
      x - 0.15 * s,
      y - 0.32 * s,
      x - 0.46 * s,
      y - 0.12 * s,
      x - 0.34 * s,
      y - 0.45 * s,
    )
    poly(d, x - s * 0.87, y, x, y - s, x - s * 0.22, y - s * 0.53, x - s * 0.44, y - s * 0.38)
    poly(
      e,
      x - s * 0.5,
      y - s * 0.43,
      x,
      y - s * 1.02,
      x + s * 0.48,
      y - 0.43 * s,
      x + 0.22 * s,
      y - s * 0.58,
      x + 0.13 * s,
      y - s * 0.41,
      x - 0.055 * s,
      y - s * 0.62,
      x - 0.28 * s,
      y - s * 0.33,
      x - 0.26 * s,
      y - s * 0.55,
    )
    poly(
      f,
      x - s * 0.5,
      y - s * 0.43,
      x,
      y - s * 1.02,
      x + 0.08 * s,
      y - 0.72 * s,
      x,
      y - s * 0.81,
      x - 0.08 * s,
      y - s * 0.61,
      x - 0.15 * s,
      y - s * 0.69,
    )
    if (fire) {
      oval(x, y - s + 1, s * 0.1, 3, f)
      for (let i = 0; i < 22; i++) box(x + (r() - 0.5) * s * 0.5, y - s - r() * s * 0.6, 1, 2, e)
    }
  }
  function home(x, y, s) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    oval(4, 0, 25, 6, '#42243456')
    box(-17, -18, 33, 20, '#713d30')
    box(-16, -18, 21, 17, night ? '#8f5768' : '#ffe5a0')
    box(5, -18, 10, 17, night ? '#64394f' : '#d78d4d')
    box(6, -36, 5, 14, '#8e4136')
    box(5, -37, 7, 3, '#5f3035')
    box(6, -36, 4, 1, '#ffcf95')
    poly('#592438', -22, -16, -6, -36, 7, -36, 21, -16)
    poly('#ffac3c', -19, -19, -6, -34, 7, -34, 19, -19)
    poly(ice ? '#a7cfff' : '#f04b1b', -4, -33, 7, -33, 19, -19, 7, -19)
    poly(ice ? '#eaffff' : '#ffdf9b', -17, -16, -6, -30, 5, -16)
    line('#9c2b21', 3, -20, -17, -6, -34, 7, -17)
    line('#ff6440', 2, -20, -19, -6, -35, 6, -20)
    box(-10, -12, 8, 13, '#733a2b')
    box(-9, -11, 5, 11, '#b05b30')
    box(-6, -6, 1, 2, '#ffdc72')
    for (let [a, b] of [
      [-6, -20],
      [10, -10],
      [-14, -8],
      [2, -8],
    ]) {
      box(a - 2, b - 3, 5, 6, '#652733')
      box(a - 1, b - 2, 3, 4, night ? '#fff477' : '#4b909c')
      box(a - 1, b - 2, 1, 2, '#fffaaf')
      if (night) {
        g.save()
        g.globalCompositeOperation = 'lighter'
        let grad = g.createRadialGradient(a, b, 0, a, b, 12)
        grad.addColorStop(0, '#ff8e00cf')
        grad.addColorStop(1, '#ed5f0000')
        oval(a, b, 12, 12, grad)
        g.restore()
      }
    }
    for (let i = 0; i < 5; i++)
      oval(8 + i * 2 + Math.sin(i) * 2, -41 - i * 4, 1.5 + i * 0.45, 1.7 + i * 0.36, '#fffcebaf')
    g.restore()
  }
  function landmark(x, y, s, region) {
    if (s <= 0.6 || (region === 315 && !pink && !fire && !ice && !sand)) return home(x, y, s)
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    oval(4, 0, 27, 6, '#34193256')
    if (region === 103) {
      // Lighthouse
      poly('#efdbc2', -14, 0, -8, -51, 8, -51, 14, 0)
      for (let i = 0; i < 3; i++) {
        let a = i * 16,
          k = 9 + i * 2
        poly('#ff4427', -k, -46 + a, k, -46 + a, k + 1, -38 + a, -k - 1, -38 + a)
        box(-2, -37 + a, 4, 6, '#232b47')
      }
      poly('#6e20415c', 5, -51, 8, -51, 14, 0, 4, 0)
      box(-12, -64, 24, 16, '#372c40')
      for (let j = -1; j <= 1; j++) box(j * 7 - 2, -62, 5, 10, '#ffe969')
      poly('#ff6334', -15, -64, 0, -76, 15, -64)
      box(-14, -51, 28, 4, '#462337')
    } else if (region === 525) {
      // Windmill
      poly('#ffda8c', -15, 0, -10, -34, 10, -34, 15, 0)
      poly('#8c4739', -18, -32, 0, -51, 18, -32)
      box(-4, -13, 8, 13, '#753e32')
      g.translate(0, -33)
      g.rotate(-0.68)
      for (let i = 0; i < 4; i++) {
        box(-1, -34, 2, 34, '#5e3333')
        box(1, -33, 9, 24, '#fffbd7')
        for (let j = 0; j < 4; j++) box(1, -33 + 7 * j, 9, 1, '#dfa067')
        g.rotate(Math.PI / 2)
      }
      oval(0, 0, 4, 4, '#b95d29')
    } else if (pink) {
      for (let j = 0; j < 3; j++) {
        g.save()
        g.translate(0, -j * 16)
        g.scale(1 - 0.15 * j, 1)
        box(-16, -13, 32, 13, '#a92f35')
        for (let k = -2; k <= 2; k++) box(k * 6 - 2, -12, 4, 9, '#ffe296')
        poly('#3b2f4d', -27, -18, -14, -17, 0, -27, 14, -17, 27, -18, 21, -12, -21, -12)
        line('#715272', 2, -26, -20, -14, -17, 0, -27, 14, -17, 26, -20)
        g.restore()
      }
      box(-1, -68, 2, 10, '#ffbe64')
      oval(0, -66, 3, 3, '#ffe68d')
    } else if (ice) {
      for (let [u, v, l] of [
        [-19, 0, 26],
        [18, 0, 31],
        [0, 0, 44],
      ]) {
        box(u - 8, v - l, 16, l, '#eeeefe')
        box(u, v - l, 8, l, '#7db2ef')
        for (let i = 0; i < 2; i++) box(u - 3, -l + 4 + i * 13, 5, 9, '#3756b6')
        poly('#5f77ce', u - 12, -l, u, -l - 24, u + 12, -l)
        poly('#3457aa', u, -l, u, -l - 24, u + 12, -l)
        poly('#ff7d63', u, -l - 22, u, -l - 35, u + 17, -l - 30)
      }
      box(-6, -11, 12, 12, '#accfff')
      box(-3, -10, 6, 12, '#ffc15e')
    } else if (sand) {
      for (let [u, v, l] of [
        [22, -6, 25],
        [-8, 2, 42],
      ]) {
        poly('#80402d6b', u - l, -1, u + l * 1.3, -31, u + l, 0, u + 9, 6)
        poly('#fbc154', u - l, v, u + 1, v - l * 1.35, u + l, v - 4, u + 8, v + 4)
        poly('#b74e26', u + 8, v + 4, u + 1, v - l * 1.35, u + l, v - 4)
        poly('#ffdf72', u + 1, v - l * 1.35, u + 4, v - l * 0.9, u - l * 0.3, v - l * 0.93)
        for (let i = 0; i < 55; i++) box(u - r() * l * 0.56, -r() * l * 0.55, 3, 1, '#c25c244d')
      }
    } else if (fire) {
      mountain(0, -2, 68)
      line('#ff4613', 9, -2, -67, -8, -40, -2, -34, -12, -18, -14, 1, 0, 10)
      line('#ffda41', 4, -2, -67, -8, -40, -2, -34, -12, -18, -14, 1, 0, 10)
      let a = g.createRadialGradient(0, -69, 0, 0, -69, 49)
      a.addColorStop(0, '#fff3ae')
      a.addColorStop(0.18, '#ffb12bcc')
      a.addColorStop(1, '#ff480000')
      oval(0, -69, 50, 50, a)
    }
    g.restore()
  }
  function boat(x, y, s) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    oval(0, 1, 14, 2, '#dcfaffaa')
    poly('#6a2d33', -11, -3, 10, -3, 6, 2, -6, 2)
    box(-8, -2, 15, 2, '#f3a94a')
    box(-1, -23, 1, 20, '#793c39')
    poly('#fffeda', -2, -20, -2, -5, -11, -5)
    poly('#fff9ce', 1, -19, 10, -6, 1, -5)
    box(-1, -24, 6, 3, '#ff5930')
    g.restore()
  }
  for (let [x, y, s] of [
    [103, 114, 0.86],
    [525, 192, 0.84],
    [315, 165, 1],
    [440, 69, 0.4],
    [91, 247, 0.45],
    [397, 257, 0.4],
  ]) {
    let main = s > 0.6
    if (main) {
      let path = [
        x,
        y - 33,
        x + 5,
        y - 14,
        x - 12,
        y,
        x - 27,
        y + 10,
        x - 27,
        y + 16,
        x - 13,
        y + 27,
        x - 16,
        y + 37,
        x - 26,
        y + (x === 315 ? 49 : x === 525 ? 44 : 36),
      ]
      line(p[7], 10, ...path)
      line(p[5], 8, ...path)
      line(p[4], 4, ...path)
      if (x === 315 && !sand)
        for (let j = 0; j < 4; j++)
          mountain(x + (j - 2) * 23, y - 23 - r() * 7, (25 + r() * 24) * (ice ? 1.4 : 1))
      if (x !== 103 && !sand)
        for (let j = 0; j < 3; j++) mountain(x + (j - 1) * 26 + 36, y - 26 + r() * 9, 20 + r() * 25)
      line(p[9], 5, x - 47, y + 20, x - 8, y + 16, x + 16, y + 27, x + 30, y + 25)
      line(p[8], 4, x - 47, y + 20, x - 8, y + 16, x + 16, y + 27, x + 30, y + 25)
      box(x - 35, y + 13, 22, 7, '#642f22')
      for (let i = 0; i < 7; i++) box(x - 35 + i * 3, y + 13, 2, 6, '#f5aa4e')
    }
  }
  let objs = []
  for (let i = 0; i < 4900; i++) {
    let x = (r() * w) | 0,
      y = (r() * h) | 0
    if (dist[x + y * w] < 6 || (sand && r() < 0.55)) continue
    if (
      [
        [103, 114],
        [525, 192],
        [315, 165],
      ].some(([a, b]) => x > a - 50 && x < a + 43 && y > b - 50 && y < b + 37)
    )
      continue
    objs.push([y, () => pine(x, y, 6 + r() ** 2 * 17)])
  }
  for (let [x, y, s] of [
    [103, 114, 0.72],
    [525, 192, 0.83],
    [315, 165, 1],
    [440, 69, 0.4],
    [91, 247, 0.45],
    [397, 257, 0.4],
  ]) {
    if (s > 0.6)
      for (let j = 0; j < 22; j++) {
        const a = x + (j % 2 ? -1 : 1) * (35 + r() * 20),
          b = y + r() * 41 - 19
        objs.push([b, () => pine(a, b, 13 + r() * 18)])
      }
    objs.push([y + 11 * s, () => landmark(x + 7 * s, y + 11 * s, s, x)])
    if (s > 0.6) {
      objs.push([
        y + 30,
        () => {
          pine(x + 28, y + 21, 24)
          pine(x + 36, y + 28, 17)
          pine(x + 23, y + 24, 15)
        },
      ])
    }
  }
  objs.sort((a, b) => a[0] - b[0]).forEach((a) => a[1]())
  // Tiny resident, separate from the terrain silhouette
  box(320, 190, 2, 3, '#412e42')
  box(326, 190, 2, 3, '#412e42')
  oval(324, 185, 6, 6, '#fff6cc')
  box(320, 184, 2, 3, '#242237')
  box(325, 184, 2, 3, '#242237')
  box(320, 189, 9, 2, '#fb461e')
  if (!fire)
    for (let [x, y, s] of [
      [200, 120, 0.85],
      [414, 212, 1],
      [330, 256, 0.7],
      [50, 200, 0.58],
      [511, 82, 0.65],
      [591, 257, 0.67],
      [242, 226, 0.78],
    ])
      boat(x, y, s)
  for (let i = 0; i < (night ? 320 : 24); i++) {
    let x = r() * w,
      y = r() * h
    if (dist[(x | 0) + w * (y | 0)] > -17) continue
    if (night) {
      oval(x, y, 1, 1, '#fff794')
      if (i % 4 === 0) {
        box(x - 2, y, 5, 1, '#ffe388')
        box(x, y - 2, 1, 5, '#fffac1')
      }
    } else {
      let s = 2 + r() * 5
      for (let j = -2; j <= 2; j++)
        oval(
          x + j * s * 1.1,
          y,
          s * 1.6,
          s * (3 - Math.abs(j)) * 0.63,
          fire ? '#34203099' : '#dcfbff7f',
        )
    }
  }
  if (pink) for (let i = 0; i < 320; i++) oval(r() * w, r() * h, 1.5, 1, '#ffd4dcad')
  if (night || fire) {
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 120; i++) {
      let x = (r() * w) | 0,
        y = (r() * h) | 0
      if (dist[x + w * y] < 7) continue
      let a = g.createRadialGradient(x, y, 0, x, y, 8)
      a.addColorStop(0, fire ? '#ff612ccc' : '#ffb745cc')
      a.addColorStop(1, '#ee550000')
      oval(x, y, 8, 8, a)
      box(x, y, 1.5, 1.5, '#ffdb63')
    }
  }
  return c
}

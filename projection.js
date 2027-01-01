// Orthographic decals. Invert the view centred on the object's longitude
// and latitude; this compensates both polar compression and the map seam.
const sourcePixels = new WeakMap(),
  projected = new WeakMap()
function projectedLayer(o, w, h) {
  let key = [w, h, o.x, o.y, o.width, o.angle].join()
  let cached = projected.get(o)
  if (cached?.key === key) return cached
  const radius = w / (Math.PI * 2),
    origin = Math.PI * (0.5 - o.y / h)
  const cp = Math.cos(origin),
    sp = Math.sin(origin),
    ca = Math.cos(o.angle * rad),
    sa = Math.sin(o.angle * rad)
  const width = o.width,
    height = (width * o.img.height) / o.img.width
  const angle = Math.asin(Math.min(1, (0.5 * Math.hypot(width, height)) / radius))
  const top = Math.max(0, Math.floor(o.y - radius * angle)),
    bottom = Math.min(h, Math.ceil(o.y + radius * angle))
  const extent =
    angle + Math.abs(origin) >= Math.PI / 2
      ? w / 2
      : Math.ceil(radius * Math.asin(Math.sin(angle) / cp)) + 1
  const left = Math.floor(o.x - extent),
    nx = 2 * extent,
    ny = bottom - top
  const layer = surface(nx, ny),
    g = layer.getContext('2d'),
    pixels = g.createImageData(nx, ny)
  let source = sourcePixels.get(o.img)
  if (!source) {
    source = new Uint32Array(
      o.img.getContext('2d').getImageData(0, 0, o.img.width, o.img.height).data.buffer,
    )
    sourcePixels.set(o.img, source)
  }
  let dest = new Uint32Array(pixels.data.buffer)
  const sx = new Float32Array(nx),
    cx = new Float32Array(nx)
  for (let i = 0; i < nx; i++) {
    let lon = (left + i + 0.5 - o.x) / radius
    sx[i] = Math.sin(lon)
    cx[i] = Math.cos(lon)
  }
  for (let j = 0; j < ny; j++) {
    let lat = Math.PI / 2 - (top + j + 0.5) / radius
    let sn = Math.sin(lat),
      cs = Math.cos(lat)
    for (let i = 0; i < nx; i++) {
      if (sn * sp + cs * cp * cx[i] <= 0) continue
      const x = radius * cs * sx[i],
        y = radius * (sp * cs * cx[i] - cp * sn)
      const u = (x * ca + y * sa) / width + 0.5,
        v = (-x * sa + y * ca) / height + 0.5
      if (u >= 0 && u < 1 && v >= 0 && v < 1)
        dest[j * nx + i] =
          source[Math.floor(u * o.img.width) + Math.floor(v * o.img.height) * o.img.width]
    }
  }
  g.putImageData(pixels, 0, 0)
  const info = { key, layer, left, top }
  projected.set(o, info)
  return info
}
function viewPoint(u, v, view, device) {
  const lat = Math.PI * (0.5 - v),
    lon = (u - 0.5 - view.lon / 360) * Math.PI * 2
  let x = Math.cos(lat) * Math.sin(lon),
    y = Math.sin(lat),
    z = Math.cos(lat) * Math.cos(lon)
  let b = view.lat * rad
  ;[y, z] = [y * Math.cos(b) - z * Math.sin(b), z * Math.cos(b) + y * Math.sin(b)]
  const k = view.scale,
    den = 1 + z + k * k * (1 - z)
  x = (x * 2 * k) / den
  y = (y * 2 * k) / den
  z = (1 + z - k * k * (1 - z)) / den
  if (
    z <= 0 ||
    y * Math.cos(view.eye * rad) + z * Math.sin(view.eye * rad) < -Math.cos(device.cap * rad)
  )
    return
  return [(x + 1) / 2, (1 - y) / 2]
}
function correlate(c, pt) {
  const m = el('cursorMark')
  m.hidden = true
  if (!pt || page !== 'studio' || focus || playing || drag || (c !== map && c !== globe)) return
  const uv = [pt[0] / map.width, pt[1] / map.height],
    target = c === map ? globe : map
  const xy = c === map ? viewPoint(...uv, view, device) : uvToPage(layout, ...uv)
  if (!xy) return
  const a = target.getBoundingClientRect(),
    b = target.closest('.stage').getBoundingClientRect()
  const x = a.left + a.width * xy[0],
    y = a.top + a.height * xy[1]
  if (x < b.left || x > b.right || y < b.top || y > b.bottom) return
  m.hidden = false
  m.style.left = x + 'px'
  m.style.top = y + 'px'
}

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const el = (id) => document.getElementById(id)
const safe = (s) => String(s).replace(/[<>&"']/g, (t) => '&#' + t.charCodeAt(0) + ';')
const num = (n) => n.toLocaleString('en-US')
const btn = (action, label, ico = '', cls = '', tip = '') =>
  '<button data-action="' +
  action +
  '" class="' +
  cls +
  '" title="' +
  safe(tip || label) +
  '" aria-label="' +
  safe(tip || label) +
  '">' +
  (ico ? icon(ico, 17) : '') +
  label +
  '</button>'
const pages = { studio: '美术工作台', lab: '硬件实验室', templates: '模板中心', library: '资源库' }
const tools = {
  cursor: ['选择物件', 'V'],
  hand: ['移动画布', 'H'],
  brush: ['画笔', 'B'],
  eraser: ['橡皮擦', 'E'],
  fill: ['填充', 'F'],
  dropper: ['吸管', 'I'],
  line: ['直线', 'L'],
  rect: ['矩形', 'R'],
  circle: ['椭圆', 'O'],
  sticker: ['添加物件', 'A'],
  layers: ['管理图层', 'K'],
}
const colors = [
  '#70adff',
  '#ff535e',
  '#ffcf4d',
  '#71cf88',
  '#39cdd9',
  '#3d62d8',
  '#ac86ff',
  '#ffffff',
  '#151720',
]
const scenes = [],
  thumbs = []
const map = el('map'),
  ctx = map.getContext('2d', { willReadFrequently: true }),
  globe = el('globe')
const defaultDevice = {
  cols: 0,
  rows: 0,
  cm: 18,
  pitch: 1.5,
  equal: true,
  cap: 0,
  led: true,
  dot: 89,
  bright: 105,
  soft: 28,
  time: 0,
}
const initView = { lon: 0, lat: 0, eye: 0, scale: 1 }
const freshLab = () =>
  [
    [16, 2],
    [18, 2],
    [18, 1.5],
    [20, 1.5],
  ].map(([cm, pitch]) => ({ ...defaultDevice, cm, pitch }))
let device = { ...defaultDevice },
  view = { ...initView },
  profiles = freshLab(),
  chosen = 2,
  simScale = false,
  subject = 18
let sheetZoom = 1,
  pan = [0, 0],
  ballZoom = 1,
  playing = false,
  focus = '',
  page = 'studio',
  tool = 'brush',
  color = colors[0],
  stroke = 14,
  alpha = 100,
  grid = false
let base,
  objects = [],
  selected = -1,
  world = 0,
  title = worlds[0][0],
  savedId = null,
  dirty = false,
  stamp = 0,
  ballPaint = false
let undoStack = [],
  redoStack = [],
  drag,
  frame,
  actionDialog,
  toastTimer
let prevTime = 0,
  speed = 6,
  pxPerCM = 38,
  distance = 55,
  actual = false
try {
  pxPerCM = Number(localStorage.getItem('planet-cm')) || 38
} catch {}
function toast(msg) {
  clearTimeout(toastTimer)
  el('toast').textContent = msg
  el('toast').className = 'show'
  toastTimer = setTimeout(() => (el('toast').className = ''), 2700)
}
function simpleDialog(name, html, custom = '') {
  const d = el('dialog')
  d.className = custom
  d.innerHTML =
    '<div class="dialogTitle"><h2>' +
    safe(name) +
    '</h2>' +
    btn('close', '', 'close', '', '关闭') +
    '</div><div class="content">' +
    html +
    '</div>'
  if (!d.open) d.showModal()
}
function hide() {
  el('dialog').close()
}
function ask(text, fn) {
  simpleDialog(
    '保留当前编辑？',
    '<p>' +
      text +
      '，将替换当前画稿。未保存的更改会丢失。</p><div class="row end">' +
      btn('close', '取消') +
      btn('discard', '直接替换', '', 'outline') +
      btn('saveNext', '保存并继续', '', 'primary') +
      '</div>',
  )
  actionDialog = fn
}
function colorOptions() {
  return (
    '<div class="swatches">' +
    colors
      .map(
        (c) =>
          '<button style="background:' +
          c +
          '" class="' +
          (color === c ? 'current' : '') +
          '" data-color="' +
          c +
          '" title="' +
          c +
          '"></button>',
      )
      .join('') +
    '<label title="自定义颜色" class="customColor"><input aria-label="自定义颜色" type="color" value="' +
    color +
    '"></label></div>'
  )
}
function range(key, label, value, lo, hi, step, unit = '', group = 'dev') {
  const attr =
    'data-key="' +
    key +
    '" data-group="' +
    group +
    '" min="' +
    lo +
    '" max="' +
    hi +
    '" step="' +
    step +
    '" value="' +
    value +
    '" aria-label="' +
    label +
    '"'
  return (
    '<div class="field"><label>' +
    label +
    '<span class="unit"><input type="number" ' +
    attr +
    '>' +
    unit +
    '</span></label><input type="range" ' +
    attr +
    ' style="--fill:' +
    (100 * (value - lo)) / (hi - lo) +
    '%"></div>'
  )
}
function syncRange(input, val) {
  const f = input.closest('.field')
  for (const i of f.querySelectorAll('input')) {
    i.value = val
    i.style.setProperty('--fill', (100 * (val - i.min)) / (i.max - i.min) + '%')
  }
}
const sw = (key, data, active) =>
  '<div class="segment">' +
  data.map(([v, label, ic]) => btn(key + '-' + v, label, ic, active === v ? 'on' : '')).join('') +
  '</div>'
function setColor(c) {
  color = c
  el('ink').style.background = c
  all('input[type=color]').forEach((i) => (i.value = c))
  all('[data-color]').forEach((b) => b.classList.toggle('current', b.dataset.color === c))
}
function chooseTool(t) {
  if (t === 'sticker') return importFile(true)
  if (t === 'layers') return layersDialog()
  tool = t
  if (t === 'hand') ballPaint = false
  $('[data-action=paintBall]').classList.toggle('selected', ballPaint)
  all('#rail button').forEach((b) => b.classList.toggle('selected', b.dataset.tool === t))
  map.style.cursor = t === 'hand' ? 'grab' : t === 'cursor' ? 'default' : 'crosshair'
  globe.style.cursor = ballPaint ? 'crosshair' : 'grab'
  const o = objects[selected]
  const shape = ['brush', 'eraser', 'rect', 'circle', 'line'].includes(t)
  el('toolOptions').innerHTML =
    t === 'cursor'
      ? o
        ? range(
            'width',
            '宽度',
            o.width,
            2,
            o.projected ? Math.max(2, Math.floor(map.width / Math.PI)) : map.width,
            1,
            'px',
            'obj',
          ) +
          range('angle', '旋转', o.angle, -180, 180, 1, '°', 'obj') +
          btn(
            'projectObj',
            '',
            o.projected ? 'globe' : 'map',
            o.projected ? 'selected' : '',
            '切换平铺与球面投影',
          ) +
          btn('deleteObj', '', 'trash', '', '删除物件')
        : '选择画布上的物件，或' + btn('sticker', '添加物件', 'plus', 'outline')
      : t === 'hand'
        ? '拖动平面画布 · 滚轮缩放'
        : (shape ? range('stroke', '大小', stroke, 1, 200, 1, 'px', 'pen') : '') +
          (t === 'dropper' ? '点击画面取色' : t === 'fill' ? '填充相邻同色区域' : '') +
          (t !== 'eraser' ? colorOptions() : '') +
          (shape ? btn('pen', '', 'settings', '', '画笔不透明度') : '')
  status()
}
function status() {
  el('cursorMark').hidden = true
  el('name').textContent = title
  el('dimensions').textContent = map.width + ' × ' + Math.round(map.width / layoutRatio(layout))
  el('state').innerHTML =
    '<em style="' +
    (dirty ? 'background:var(--accent)' : '') +
    '"></em>' +
    (dirty ? '有未保存的更改' : savedId ? '已保存到本机' : '本地工作区') +
    (watched ? ' · PNG 联动' : '')
  el('hint').innerHTML =
    icon('mouse', 15) +
    (page === 'studio'
      ? ballPaint
        ? '在球面绘制 · 按住空格拖动旋转'
        : '拖动球面旋转 · 滚轮缩放'
      : '数据仅保存在本机')
  el('coords').textContent =
    page === 'studio'
      ? layouts[layout].name + ' · ' + (layout === 4 ? '4:3' : '2:1')
      : 'OctoIsle / Planet Lab'
  $('[data-action=undo]').disabled = !undoStack.length
  $('[data-action=redo]').disabled = !redoStack.length
  all('.preset').forEach((b) => b.classList.toggle('active', b.dataset.action === 'scene-' + world))
}
function changed() {
  dirty = true
  status()
}
function scene(index) {
  if (index < firstPlanet) return (scenes[index] ??= makeWorld(index))
  // Keep at most one full-size generated world alongside the editable master.
  for (let i of planetIDs) if (i !== index) scenes[i] = null
  return (scenes[index] ??= sphericalPlanet(index - firstPlanet))
}
function thumb(i) {
  if (i >= firstPlanet) return 'previews/planet-' + (i - firstPlanet) + '.png'
  if (!thumbs[i]) {
    const can = surface(420, 210),
      g = can.getContext('2d')
    const scale = [1.8, 2.35, 2.5, 1.7, 2, 2.2, 1][i]
    let src = scene(i),
      w = src.width / scale,
      h = src.height / scale
    g.drawImage(
      src,
      src.width / 2 - w / 2,
      src.height / 2 - h / 2 - (i === 6 ? 0 : 10),
      w,
      h,
      0,
      0,
      420,
      210,
    )
    thumbs[i] = can.toDataURL()
  }
  return thumbs[i]
}
function resetDoc() {
  exitActual()
  if (focus) toggleFocus(focus)
  stopWatch()
  layout = 0
  undoStack = []
  redoStack = []
  objects = []
  selected = -1
  savedId = null
  dirty = false
  stroke = base.width <= 512 ? 1 : 14
  view = { ...initView }
  playing = false
  sheetZoom = ballZoom = 1
  pan = [0, 0]
  actual = false
  ballPaint = false
  chooseTool('brush')
  fit()
  updateDocks()
}
function loadScene(index) {
  if (dirty) return ask('载入「' + worlds[index][0] + '」', () => loadScene(index))
  world = index
  title = worlds[index][0]
  base = surface(index === 6 ? 512 : 2048, index === 6 ? 256 : 1024)
  const b = base.getContext('2d')
  b.imageSmoothingEnabled = false
  b.drawImage(scene(index), 0, 0, base.width, base.height)
  const previous = layout
  resetDoc()
  layout = index >= firstPlanet ? previous : 0
  compose()
  openPage('studio')
}
function cloneCanvas(src) {
  let copy = surface(src.width, src.height)
  copy.getContext('2d').drawImage(src, 0, 0)
  return copy
}
function snapshot() {
  return { base, objects: objects.map((o) => ({ ...o })), selected }
}
function checkpoint(pixel = false) {
  if (pixel && watched) {
    stopWatch()
    toast('已切换到本机编辑，文件联动已停止')
  }
  undoStack.push(snapshot())
  const max = Math.min(40, Math.floor(140000000 / (base.width * base.height * 4)))
  if (undoStack.length > max) undoStack.shift()
  if (pixel) base = cloneCanvas(base)
  redoStack = []
  changed()
}
function historyStep(back) {
  let from = back ? undoStack : redoStack,
    to = back ? redoStack : undoStack
  if (!from.length) return
  to.push(snapshot())
  ;({ base, objects, selected } = from.pop())
  chooseTool(tool)
  compose()
  changed()
}
function drawObject(g, o) {
  if (o.hidden) return
  if (o.projected) {
    const { layer, left, top } = projectedLayer(o, map.width, map.height)
    g.save()
    g.globalAlpha = o.alpha / 100
    for (let x of [left, left - map.width, left + map.width]) g.drawImage(layer, x, top)
    g.restore()
    return
  }
  const w = o.width,
    h = (w * o.img.height) / o.img.width
  for (let x of [o.x, o.x - map.width, o.x + map.width]) {
    g.save()
    g.translate(x, o.y)
    g.rotate(o.angle * rad)
    g.globalAlpha = o.alpha / 100
    g.drawImage(o.img, -w / 2, -h / 2, w, h)
    g.restore()
  }
}
function compose() {
  const resize = map.width !== base.width
  if (resize) {
    map.width = base.width
    map.height = base.height
  }
  ctx.clearRect(0, 0, map.width, map.height)
  ctx.drawImage(base, 0, 0)
  for (let o of objects) drawObject(ctx, o)
  stamp++
  if (resize) fit()
  paintAtlas()
  drawGuides()
  refresh()
}
function guides(g, w, h, labels = true) {
  g.save()
  g.scale(w / 1200, h / 600)
  g.fillStyle = '#5694de3d'
  g.fillRect(0, 0, 1200, 100)
  g.fillRect(0, 500, 1200, 100)
  g.lineWidth = 1.4
  g.strokeStyle = '#ffffffaf'
  g.beginPath()
  for (let x = 0; x <= 1200; x += 100) {
    g.moveTo(x, 0)
    g.lineTo(x, 600)
  }
  for (let y = 0; y <= 600; y += 100) {
    g.moveTo(0, y)
    g.lineTo(1200, y)
  }
  g.stroke()
  g.strokeStyle = '#69b4ff'
  g.lineWidth = 3
  g.setLineDash([10, 6])
  g.strokeRect(1, 1, 1198, 598)
  if (labels) {
    g.shadowBlur = 5
    g.shadowColor = 'black'
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.font = 'bold 21px sans-serif'
    ;['BACK', 'LEFT', 'FRONT', 'RIGHT', 'BACK'].forEach((label, i) =>
      g.fillText(label, [45, 300, 600, 900, 1155][i], 292),
    )
    ;['90° N', '60° N', '30° N', '0°', '30° S', '60° S', '90° S'].forEach((label, i) =>
      g.fillText(label, 60, i === 6 ? 590 : i * 100 + 24),
    )
  }
  g.restore()
}
function drawGuides() {
  let c = el('guides'),
    g = c.getContext('2d')
  if (layout) {
    const atlas = el('atlas')
    if (c.width !== atlas.width || c.height !== atlas.height) {
      c.width = atlas.width
      c.height = atlas.height
    }
    g.clearRect(0, 0, c.width, c.height)
    if (grid) {
      const key = layout + '-' + c.width
      if (c.guideKey !== key) {
        c.guideKey = key
        c.guide = atlasGuide(layout, c.width, false)
      }
      g.drawImage(c.guide, 0, 0)
    }
    if (tool === 'cursor' && selected >= 0) {
      let o = objects[selected],
        [x, y] = uvToPage(layout, o.x / map.width, o.y / map.height)
      g.strokeStyle = '#152435'
      g.lineWidth = c.width / 180
      g.beginPath()
      g.arc(x * c.width, y * c.height, c.width / 65, 0, Math.PI * 2)
      g.stroke()
      g.strokeStyle = 'white'
      g.lineWidth = c.width / 330
      g.stroke()
    }
    return
  }
  if (c.width !== map.width || c.height !== map.height) {
    c.width = map.width
    c.height = map.height
  }
  g.clearRect(0, 0, c.width, c.height)
  if (grid) {
    guides(g, c.width, c.height)
    if (c.width <= 512) {
      g.fillStyle = '#1119'
      for (let i = 0; i < c.width; i++) g.fillRect(i, 0, 0.16, c.height)
      for (let i = 0; i < c.height; i++) g.fillRect(0, i, c.width, 0.16)
    }
  }
  if (tool === 'cursor' && selected >= 0) {
    const o = objects[selected],
      w = o.width,
      h = (w * o.img.height) / o.img.width
    if (o.projected) {
      g.strokeStyle = 'white'
      g.lineWidth = ((4 / sheetZoom) * c.width) / 1200
      g.beginPath()
      g.arc(o.x, o.y, g.lineWidth * 4, 0, Math.PI * 2)
      g.stroke()
      return
    }
    g.save()
    g.translate(o.x, o.y)
    g.rotate(o.angle * rad)
    g.lineWidth = ((3 / sheetZoom) * c.width) / 1200
    g.strokeStyle = '#fff'
    g.setLineDash([8, 6])
    g.strokeRect(-w / 2, -h / 2, w, h)
    g.restore()
  }
}
function fit() {
  const st = el('mapStage'),
    sheet = el('sheet')
  const aspect = layoutRatio(layout)
  let w =
    Math.min(
      st.clientWidth - (layout ? 30 : 48),
      (st.clientHeight - (layout === 1 || layout === 2 ? 145 : 100)) * aspect,
    ) * sheetZoom
  if (w > 0) {
    pan = pan.map((x, j) => clamp(x, -w / (j ? 2 * aspect : 2), w / (j ? 2 * aspect : 2)))
    sheet.style.cssText =
      'width:' +
      w +
      'px;height:' +
      w / aspect +
      'px;transform:translate(' +
      pan[0] +
      'px,' +
      pan[1] +
      'px)'
    map.style.imageRendering = w >= map.width ? 'pixelated' : 'auto'
  }
  el('zoomValue').textContent = Math.round(sheetZoom * 100) + '%'
  refresh()
}
function updateDocks() {
  all('.play').forEach((b) => {
    b.innerHTML = icon(playing ? 'pause' : 'play', 14) + (playing ? '暂停' : '自动旋转')
    b.setAttribute('aria-pressed', playing)
  })
  const label = playing
    ? '视角'
    : view.eye
      ? '桌面视角'
      : view.lat === 90
        ? '顶部'
        : view.lat === -90
          ? '底部'
          : view.lat === 0 && wrap(view.lon, 90) === 0
            ? ['正面', '右侧', '背面', '左侧'][wrap(view.lon, 360) / 90]
            : '自由视角'
  el('viewpoint').title = '视角、缩放与巡航'
  el('viewpoint').innerHTML = label + '<span>' + icon('down', 14) + '</span>'
}
// Ease an event into the centre, keeping the route across the longitude seam short.
let tour = null
function startTour(points, repeat) {
  playing = true
  let index = 0
  if (repeat) {
    let next = points.findIndex(
      (p) => Math.abs(wrap(p.lon - view.lon + 180, 360) - 180) + Math.abs(p.lat - view.lat) > 1,
    )
    if (next >= 0) index = next
  }
  tour = { points, repeat, index, elapsed: 0, from: { ...view } }
  updateDocks()
  refresh()
}
function advanceTour(dt) {
  const target = tour.points[tour.index]
  const duration = tour.repeat ? 2600 : 650
  tour.elapsed += dt
  const t = Math.min(1, tour.elapsed / duration),
    u = t * t * (3 - 2 * t)
  const start = tour.from
  view.lon = wrap(start.lon + u * (wrap(target.lon - start.lon + 180, 360) - 180), 360)
  view.lat = start.lat + (target.lat - start.lat) * u
  if (t >= 1 && !tour.repeat) {
    playing = false
    tour = null
    updateDocks()
  } else if (tour.elapsed >= duration + 2200) {
    tour.index = (tour.index + 1) % tour.points.length
    tour.elapsed = 0
    tour.from = { ...view }
  }
}
function landmarks() {
  const targets = objects
    .filter((o) => !o.hidden)
    .map((o) => ({ lon: (o.x / map.width) * 360 - 180, lat: 90 - (o.y / map.height) * 180 }))
  if (planetIDs.includes(world)) targets.push(...planetStops(world))
  if (world >= 0 && world < 6)
    targets.push({ lon: 118, lat: -16 }, { lon: -118, lat: 27 }, { lon: 0, lat: 0 })
  if (targets.length < 2)
    targets.push({ lon: 90, lat: 15 }, { lon: 180, lat: 0 }, { lon: 270, lat: -15 }, { lon: 0, lat: 0 })
  return targets
}
function schedule() {
  frame = requestAnimationFrame(render)
}
function refresh() {
  if (!frame) schedule()
}
function render(t) {
  frame = null
  if (playing) {
    el('cursorMark').hidden = true
    const dt = Math.min(64, t - prevTime)
    if (tour) advanceTour(dt)
    else view.lon = wrap(view.lon + (speed * dt) / 1000, 360)
  }
  prevTime = t
  const draw = (c, d, px) => {
    if (px < 1) return
    c.render ??= createGlobe(c)
    c.style.width = c.style.height = px + 'px'
    c.render(
      map,
      stamp,
      view,
      d,
      clamp(Math.round(px * Math.max(1.7, window.devicePixelRatio)), 128, 1860),
    )
  }
  if (page === 'studio' && focus !== 'flat') {
    const st = el('ballStage')
    const size = actual
      ? (device.cm * pxPerCM * 55) / distance
      : Math.min(st.clientWidth * 0.82, st.clientHeight - 94) * ballZoom
    draw(globe, device, size)
    el('ballStage').classList.toggle('desktop', view.eye > 0)
    st.style.setProperty('--ball', size + 'px')
  } else if (page === 'lab') {
    all('.sample').forEach((c, i) => {
      let parent = c.parentNode,
        d = profiles[i]
      let ratio = simScale ? d.cm / Math.max(...profiles.map((p) => p.cm)) : 1
      draw(c, d, Math.min(parent.clientWidth - 12, parent.clientHeight - 12) * ratio)
    })
  }
  if (playing && ((page === 'studio' && focus !== 'flat') || page === 'lab')) schedule()
}
function settings(d, lab = false) {
  const deviceFields =
    range('cm', '球体直径', d.cm, 8, 25, 0.5, 'cm') +
    (d.cols
      ? '<div class="pair"><span>赤道 × 行数</span>' +
        btn('resolution', d.cols + ' × ' + d.rows, 'grid', 'outline') +
        '</div>'
      : range('pitch', 'LED 点间距', d.pitch, 0.8, 5, 0.05, 'mm')) +
    '<label class="pair">灯珠排列<select data-layout><option value="equal">近似等间距</option><option value="regular" ' +
    (!d.equal ? 'selected' : '') +
    '>等经纬网格</option></select></label>'
  return (
    '<div class="asideTitle"><h3>' +
    icon('settings') +
    (lab ? '方案 ' + String.fromCharCode(65 + chosen) : '模拟参数') +
    '</h3>' +
    btn('defaults', '', 'reset', '', '恢复默认参数') +
    '</div>' +
    '<div class="block"><h3>显示模式</h3>' +
    sw(
      'led',
      [
        [0, '原始贴图', 'image'],
        [1, 'LED 模拟', 'dot'],
      ],
      +d.led,
    ) +
    '</div>' +
    '<div class="block"><div class="pair"><h3 style="color:var(--text)">硬件规格</h3>' +
    btn('resolution', d.cols ? '按点距计算' : '指定分辨率', '', 'link') +
    '</div>' +
    deviceFields +
    '<div class="stats" data-metrics title="按逐纬线像素数求和，未计入实际模组拼缝"></div></div>' +
    '<div class="block"><h3>发光效果</h3>' +
    range('bright', '亮度', d.bright, 0, 160, 1, '%') +
    (d.led
      ? range('dot', '灯珠大小', d.dot, 25, 100, 1, '%') +
        range('soft', '柔光强度', d.soft, 0, 100, 1, '%')
      : '') +
    '</div>' +
    '<div class="block"><h3>观察环境</h3>' +
    sw(
      'time',
      [
        [0, '白昼', 'sun'],
        [1, '黄昏', 'sunset'],
        [2, '夜晚', 'moon'],
      ],
      d.time,
    ) +
    range('cap', '底部遮挡角', d.cap, 0, 60, 1, '°') +
    btn('view', '观察视角与内容缩放', 'eye', 'outline') +
    (lab
      ? range('subject', '物件高度', subject, 3, 50, 1, 'mm', 'lab') +
        btn('readStudio', '从工作台载入参数', 'settings', 'outline') +
        btn('allLight', '同步四组光效', 'sun', 'outline') +
        btn('useProfile', '应用到工作台', 'check', 'primary')
      : btn('size', actual ? '退出实物尺寸' : '实物尺寸预览', 'ruler', 'outline')) +
    btn('saveProfile', '保存设备方案', 'save', 'subtle') +
    '</div>'
  )
}
function metrics(d) {
  const { cols, count, rows } = geometry(d)
  const s = page === 'lab' ? '#lab ' : '#inspector '
  $(s + '[data-metrics]').innerHTML =
    '<div><small>赤道像素</small><b>' +
    cols +
    '<small>px</small></b></div><div><small>预计灯珠数</small><b>' +
    num(count) +
    '</b></div>'
  $(s + '[data-metrics]').title = '赤道 ' + cols + ' px · ' + rows + ' 行，灯珠按各行求和估算'
  if (page === 'lab')
    profiles.forEach((p, i) => {
      const geo = geometry(p)
      el('profile' + i).textContent = deviceName(p)
      el('spec' + i).textContent =
        geo.cols +
        ' px 赤道   ·   ' +
        num(geo.count) +
        ' 颗   ·   ' +
        subject +
        ' mm ≈ ' +
        (subject / verticalPitch(p)).toFixed(1) +
        ' px'
      el('model' + i).textContent = p.led ? 'LED' : '原图'
    })
}
function currentDevice() {
  return page === 'lab' ? profiles[chosen] : device
}
function inspector() {
  const d = currentDevice()
  if (page === 'lab') $('#lab aside').innerHTML = settings(d, true)
  else el('inspector').innerHTML = settings(d)
  metrics(d)
  refresh()
}
function openPage(id) {
  el('cursorMark').hidden = true
  if (page !== id && window.innerWidth <= 840) window.scrollTo(0, 0)
  if (id !== 'studio') exitActual()
  page = id
  all('main').forEach((m) => (m.hidden = m.id !== id))
  all('nav button').forEach((b) => b.classList.toggle('on', b.dataset.page === id))
  if (id === 'lab') buildLab()
  if (id === 'templates') templates()
  if (id === 'library') library()
  if (id === 'studio') {
    inspector()
    fit()
  }
  updateDocks()
  status()
  refresh()
}
function buildLab() {
  if (!$('#lab aside')) {
    el('lab').innerHTML =
      '<section class="labBody"><div class="toolbar"><h2>同步对比</h2><div class="spacer"></div>' +
      btn('labScale', '等大预览', 'swap', 'outline') +
      btn('view', '视角', 'eye', 'outline') +
      btn('resetView', '', 'reset', '', '重置视角') +
      btn('play', '', '', 'play outline') +
      '</div><div class="samples">' +
      profiles
        .map(
          (p, i) =>
            '<section class="sampleBox" data-sample="' +
            i +
            '"><div class="row"><b>' +
            String.fromCharCode(65 + i) +
            '</b><h3 id="profile' +
            i +
            '"></h3><small id="model' +
            i +
            '"></small><div class="spacer"></div>' +
            btn('profile-' + i, '编辑', 'settings', 'link') +
            '</div><div class="holder"><canvas class="sample"></canvas></div><small id="spec' +
            i +
            '"></small></section>',
        )
        .join('') +
      '</div><p>拖动任一球面同步旋转。像素高度按物件沿球面的长度估算，灯珠数按每行求和，未计入模组拼缝。</p></section><aside></aside>'
    all('.sample').forEach(bindDrawing)
    all('.holder').forEach((n) => resize.observe(n))
  }
  all('.sampleBox').forEach((b, i) => b.classList.toggle('active', i === chosen))
  inspector()
}
let space = false
function point(e, c) {
  const box = c.getBoundingClientRect(),
    x = (e.clientX - box.left) / box.width,
    y = (e.clientY - box.top) / box.height
  let uv =
    c === map
      ? layout
        ? pageToUV(layout, x, y)
        : [clamp(x, 0, 0.9999999), clamp(y, 0, 0.9999999)]
      : uvAt(2 * x - 1, 1 - 2 * y, view, device)
  if (uv)
    return [
      clamp(uv[0] * map.width, 0, map.width - 0.00001),
      clamp(uv[1] * map.height, 0, map.height - 1),
    ]
}
function hit(pt) {
  const [x, y] = pt
  return objects.findLastIndex((o) => {
    if (o.hidden) return false
    if (o.projected) {
      const { layer, left, top } = projectedLayer(o, map.width, map.height)
      return layer.getContext('2d').getImageData(wrap(x - left, map.width), y - top, 1, 1).data[3] > 0
    }
    const h = (o.width * o.img.height) / o.img.width,
      dx = wrap(x - o.x + map.width / 2, map.width) - map.width / 2,
      dy = y - o.y
    let a = o.angle * rad
    return (
      Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= o.width / 2 &&
      Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) <= h / 2
    )
  })
}
function fill(pt) {
  const b = base.getContext('2d'),
    w = map.width,
    h = map.height
  let img = b.getImageData(0, 0, w, h),
    data = new Uint32Array(img.data.buffer),
    start = Math.floor(pt[1]) * w + Math.floor(pt[0]),
    target = data[start]
  const rgb = parseInt(color.slice(1), 16)
  const next = ((255 << 24) | ((rgb & 255) << 16) | (rgb & 65280) | (rgb >> 16)) >>> 0
  if (next === target) return
  let queue = new Uint32Array(data.length),
    n = 1
  queue[0] = start
  data[start] = next
  function add(i) {
    if (data[i] === target) {
      data[i] = next
      queue[n++] = i
    }
  }
  for (let q = 0; q < n; q++) {
    let i = queue[q]
    add(i % w === 0 ? i + w - 1 : i - 1)
    add(i % w === w - 1 ? i - w + 1 : i + 1)
    add(i - w)
    add(i + w)
  }
  b.putImageData(img, 0, 0)
}
function paint(pt) {
  const { mode, start, last, ball } = drag,
    shape = ['rect', 'circle', 'line'].includes(mode)
  const g = base.getContext('2d'),
    w = base.width,
    h = base.height
  if (shape) {
    g.clearRect(0, 0, w, h)
    g.drawImage(undoStack.at(-1).base, 0, 0)
  }
  let [x, y] = shape ? start : last || pt,
    [u, v] = pt
  if (ball && Math.abs(u - x) > w / 2) u += u < x ? w : -w
  g.save()
  g.globalCompositeOperation = mode === 'eraser' ? 'destination-out' : 'source-over'
  g.strokeStyle = g.fillStyle = color
  g.lineWidth = stroke
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.globalAlpha = alpha * 0.01
  if (drag.sheet && shape) {
    g.beginPath()
    pageShape(g, w, h, start, pt, mode, stroke)
    g.fill()
  } else if (ball && stroke > 1 && (!shape || mode === 'line')) {
    g.beginPath()
    sphericalSegment(g, w, h, [x, y], [u, v], stroke)
    g.fill()
  } else
    for (let dx of [-w, 0, w]) {
      g.save()
      g.translate(dx, 0)
      g.beginPath()
      if (stroke === 1 && ['brush', 'eraser', 'line'].includes(mode)) {
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))))
        for (let j = 0; j <= steps; j++) {
          const px = Math.floor(x + ((u - x) * j) / steps),
            py = Math.floor(y + ((v - y) * j) / steps)
          g.rect(px, py, 1, 1)
        }
        g.fill()
        g.restore()
        continue
      }
      if (mode === 'rect') g.rect(x, y, u - x, v - y)
      else if (mode === 'circle')
        g.ellipse((x + u) / 2, (y + v) / 2, Math.abs(u - x) / 2, Math.abs(v - y) / 2, 0, 0, 2 * Math.PI)
      else {
        g.moveTo(x, y)
        g.lineTo(x === u ? u + 0.001 : u, v)
      }
      g.stroke()
      g.restore()
    }
  g.restore()
  drag.last = pt
  compose()
}
function bindDrawing(c) {
  c.addEventListener('pointerleave', () => correlate(c))
  c.addEventListener('pointerdown', () => correlate(c))
  const ball = c !== map
  c.addEventListener('pointerdown', (e) => {
    if (e.button > 1 || drag) return
    e.preventDefault()
    const pt = point(e, c)
    if (c === map && pt && e.shiftKey) {
      startTour([{ lon: (pt[0] / map.width) * 360 - 180, lat: 90 - (pt[1] / map.height) * 180 }], false)
      return
    }
    if (ball || ballPaint) {
      playing = false
      updateDocks()
    }
    const mode =
      actual || space || e.button === 1 || tool === 'hand' || (ball && (!ballPaint || page === 'lab'))
        ? ball
          ? 'rotate'
          : 'pan'
        : tool
    if (!pt && mode !== 'rotate' && mode !== 'pan') return
    if (mode === 'dropper') {
      const rgb = ctx.getImageData(...pt, 1, 1).data
      chooseTool('brush')
      setColor('#' + [...rgb.slice(0, 3)].map((k) => k.toString(16).padStart(2, '0')).join(''))
      return
    }
    if (mode === 'cursor') {
      selected = hit(pt)
      chooseTool(tool)
      drawGuides()
      if (selected < 0) return
    }
    if (!['rotate', 'pan'].includes(mode)) checkpoint(mode !== 'cursor')
    if (mode === 'fill') {
      fill(pt)
      compose()
      return
    }
    drag = {
      id: e.pointerId,
      mode,
      ball: ball || !!layout,
      sheet: c === map && !!layout,
      start: pt,
      last: pt,
      x: e.clientX,
      y: e.clientY,
      view: { ...view },
      pan: [...pan],
      obj: { ...objects[selected] },
    }
    c.setPointerCapture(e.pointerId)
    if (!['rotate', 'pan', 'cursor'].includes(mode)) paint(pt)
  })
  c.addEventListener('pointermove', (e) => {
    const pt = point(e, c)
    correlate(c, pt)
    if (pt && page === 'studio')
      el('coords').textContent =
        'X ' +
        Math.floor(pt[0]) +
        '   Y ' +
        Math.floor(pt[1]) +
        '    ·    ' +
        ((360 * pt[0]) / map.width - 180).toFixed(1) +
        '°  /  ' +
        (90 - (180 * pt[1]) / map.height).toFixed(1) +
        '°'
    if (!drag || drag.id !== e.pointerId || !c.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (drag.mode === 'rotate') {
      view.lon = wrap(drag.view.lon - (155 * dx) / c.clientWidth, 360)
      view.lat = clamp(drag.view.lat + (155 * dy) / c.clientWidth, -90, 90)
      refresh()
      return
    }
    if (drag.mode === 'pan') {
      pan = [drag.pan[0] + dx, drag.pan[1] + dy]
      fit()
      return
    }
    if (!pt) {
      drag.last = null
      return
    }
    if (drag.mode === 'cursor') {
      const o = objects[selected]
      o.x = wrap(drag.obj.x + pt[0] - drag.start[0], map.width)
      o.y = clamp(drag.obj.y + pt[1] - drag.start[1], 0, map.height)
      compose()
    } else {
      if (drag.sheet && drag.last) {
        const a = uvToPage(layout, drag.last[0] / map.width, drag.last[1] / map.height)
        const b = uvToPage(layout, pt[0] / map.width, pt[1] / map.height)
        if (a[2] !== b[2]) drag.last = null
      }
      paint(pt)
    }
  })
  c.addEventListener('lostpointercapture', () => {
    drag = null
    updateDocks()
  })
  c.addEventListener(
    'wheel',
    (e) => {
      if (actual) return
      e.preventDefault()
      const by = Math.exp(-e.deltaY * 0.002)
      if (page === 'lab') view.scale = clamp(view.scale * by, 1, 4)
      else if (ball) {
        ballZoom = clamp(ballZoom * by, 0.4, 3)
      } else sheetZoom = clamp(sheetZoom * by, 0.25, 15)
      fit()
    },
    { passive: false },
  )
}
function viewDialog() {
  simpleDialog(
    '观察设置',
    '<h3>视角预设</h3><div class="row wrap">' +
      ['正面', '右侧', '背面', '左侧', '顶部', '底部', '桌面']
        .map((v, i) => btn('angle-' + i, v, '', 'outline'))
        .join('') +
      '</div>' +
      range('eye', '观察俯角', view.eye, 0, 60, 1, '°', 'view') +
      range('scale', '内容放大', +view.scale.toFixed(1), 1, 4, 0.1, '×', 'view') +
      range('speed', '自动旋转速度', speed, 1, 30, 1, '°/s', 'view') +
      '<p>俯角同时改变可见灯珠和观察中心。内容放大以当前视线为中心，灯珠尺寸保持不变。</p>' +
      btn('tour', '巡航地标与物件', 'orbit', 'outline') +
      btn('close', '完成', '', 'primary'),
  )
}
let previousFocus = ''
function exitActual() {
  if (!actual) return
  actual = false
  el('round').classList.remove('calibrated')
  el('measured').remove()
  el('ballStage').scrollTo(0, 0)
  if (previousFocus !== 'round') {
    toggleFocus('round')
    if (previousFocus === 'flat') toggleFocus('flat')
  }
  inspector()
  fit()
}
function enableSize() {
  if (actual) {
    exitActual()
    return
  }
  simpleDialog(
    '校准实物尺寸',
    '<p>用直尺校准下面的蓝色标线，使它在屏幕上正好长 5 厘米。更换显示器或浏览器缩放后请重新校准。</p><div class="scaleLine" style="width:' +
      pxPerCM * 5 +
      'px">5 cm</div>' +
      range('pxPerCM', '每厘米屏幕像素', pxPerCM, 15, 76, 0.1, 'px', 'size') +
      range('distance', '模拟观察距离', distance, 30, 150, 1, 'cm', 'size') +
      '<p>默认眼睛距屏幕 55 cm。模拟距离也为 55 cm 时显示校准后的物理直径，其余距离按比例换算。</p>' +
      btn('calibrated', '应用至球面', '', 'primary'),
  )
}
function toggleFocus(id) {
  focus = focus === id ? '' : id
  for (let p of ['flat', 'round']) {
    el(p).hidden = focus && p !== focus
    const b = $('[data-action=' + p + ']')
    b.innerHTML = icon(focus === p ? 'shrink' : 'expand')
    b.title = focus === p ? '恢复双视图' : '展开视图'
  }
  fit()
}
function layersDialog() {
  simpleDialog(
    '物件与图层',
    '<p>画笔编辑底图。选择独立物件后，拖动可移动，顶部可以缩放和旋转。</p>' +
      objects
        .map(
          (o, i) =>
            '<div class="row layer">' +
            btn('object-' + i, safe(o.name), 'sticker', i === selected ? 'selected' : '') +
            '<div class="spacer"></div>' +
            btn('visible-' + i, '', o.hidden ? 'eyeoff' : 'eye', '', '显示或隐藏') +
            btn('raise-' + i, '', 'up', '', '上移一层') +
            btn('remove-' + i, '', 'trash', '', '删除') +
            '</div>',
        )
        .reverse()
        .join('') +
      '<div class="row">' +
      icon('image') +
      ' 底图 · ' +
      safe(title) +
      '</div>' +
      btn('sticker', '导入透明 PNG 物件', 'plus', 'outline') +
      (objects.length ? btn('flatten', '合并至底图', '', 'subtle') : ''),
  )
}
function removeObj(i) {
  if (i < 0) return
  checkpoint()
  objects.splice(i, 1)
  selected = -1
  chooseTool(tool)
  compose()
}
function viewReset() {
  exitActual()
  view = { ...initView }
  actual = false
  ballZoom = 1
  playing = false
  updateDocks()
  inspector()
  refresh()
}
function resolutionDialog() {
  const d = currentDevice(),
    { cols, rows } = geometry(d)
  simpleDialog(
    '指定分辨率',
    '<p>按赤道一圈的像素数和从北到南的行数设置。若每行灯珠数固定，请在「灯珠排列」中选择等经纬网格。</p>' +
      '<div class="row wrap">' +
      [32, 64, 128, 256, 512, 1024]
        .map((n) => btn('res-' + n, n + ' × ' + n / 2, '', 'outline'))
        .join('') +
      '</div>' +
      '<label class="pair">赤道像素<input aria-label="赤道像素" type="number" min="8" max="2048" id="resCols" class="number" value="' +
      cols +
      '"></label>' +
      '<label class="pair">南北行数<input aria-label="南北行数" type="number" min="4" max="1024" id="resRows" class="number" value="' +
      rows +
      '"></label>' +
      '<div class="row end">' +
      btn('physical', '按点间距计算', '', 'outline') +
      btn('applyRes', '应用分辨率', '', 'primary') +
      '</div>',
  )
}
function updateTheme() {
  const light = document.documentElement.dataset.theme === 'light'
  const b = el('theme')
  b.innerHTML = icon(light ? 'moon' : 'sun', 19)
  b.title = light ? '切换到深色模式' : '切换到浅色模式'
  b.setAttribute('aria-label', b.title)
}
const actions = {
  theme: () => {
    const v = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = v
    try {
      localStorage.setItem('planet-theme', v)
    } catch {}
    updateTheme()
  },
  layoutExport: () => layoutDialog(layout),
  calibrateAgain: () => {
    exitActual()
    enableSize()
  },
  link: () => (watched ? (stopWatch(), status(), hide(), toast('已停止文件联动')) : linkImage()),
  projectObj: () => {
    if (selected < 0) return
    checkpoint()
    const o = objects[selected]
    o.projected = !o.projected
    if (o.projected) o.width = Math.min(o.width, Math.max(2, Math.floor(map.width / Math.PI)))
    chooseTool(tool)
    compose()
    toast(o.projected ? '已启用局部球面投影' : '已切换为平面物件')
  },
  readStudio: () => {
    profiles[chosen] = { ...device }
    inspector()
    changed()
  },
  resolution: resolutionDialog,
  res: (n) => {
    el('resCols').value = n
    el('resRows').value = n / 2
  },
  physical: () => {
    Object.assign(currentDevice(), { cols: 0, rows: 0 })
    hide()
    inspector()
    changed()
  },
  applyRes: () => {
    for (let name of ['resRows', 'resCols']) {
      let f = el(name)
      if (!f.value || !f.reportValidity()) {
        f.focus()
        return
      }
    }
    Object.assign(currentDevice(), { cols: +el('resCols').value, rows: +el('resRows').value })
    hide()
    inspector()
    changed()
  },
  close: hide,
  undo: () => historyStep(true),
  redo: () => historyStep(false),
  flat: () => toggleFocus('flat'),
  round: () => toggleFocus('round'),
  grid: () => {
    grid = !grid
    $('[data-action=grid]').classList.toggle('selected', grid)
    drawGuides()
  },
  zoomIn: () => {
    sheetZoom = Math.min(15, sheetZoom * 1.25)
    fit()
  },
  zoomOut: () => {
    sheetZoom = Math.max(0.25, sheetZoom * 0.8)
    fit()
  },
  fit: () => {
    sheetZoom = 1
    pan = [0, 0]
    fit()
  },
  resetView: viewReset,
  tour: () => {
    hide()
    startTour(landmarks(), true)
  },
  play: () => {
    tour = null
    playing = !playing
    updateDocks()
    refresh()
  },
  defaults: () => {
    Object.assign(currentDevice(), defaultDevice)
    inspector()
    changed()
  },
  view: viewDialog,
  size: enableSize,
  calibrated: () => {
    try {
      localStorage.setItem('planet-cm', pxPerCM)
    } catch {}
    hide()
    previousFocus = focus
    actual = true
    if (focus !== 'round') toggleFocus('round')
    el('round').classList.add('calibrated')
    let diameter = (device.cm * pxPerCM * 55) / distance
    const overflow = diameter > Math.min(window.innerHeight - 90, window.innerWidth - 30)
    el('round').style.setProperty('--physical', diameter + 'px')
    el('round').insertAdjacentHTML(
      'beforeend',
      '<div id="measured" class="row"><h3>' +
        icon('ruler') +
        device.cm +
        ' cm</h3><span>观察距离 ' +
        distance +
        ' cm</span><div class="spacer"></div>' +
        (overflow ? '<small>画面超出窗口，请滚动查看</small>' : '') +
        btn('calibrateAgain', '重新校准', '', 'outline') +
        btn('size', '退出实物尺寸', 'close', 'primary') +
        '</div>',
    )
    inspector()
    fit()
    requestAnimationFrame(() => {
      const s = el('ballStage')
      s.scrollTo((s.scrollWidth - s.clientWidth) / 2, (s.scrollHeight - s.clientHeight) / 2)
    })
  },
  paintBall: () => {
    ballPaint = !ballPaint
    if (ballPaint) {
      playing = false
      if (tool === 'hand') tool = 'brush'
    }
    $('[data-action=paintBall]').classList.toggle('selected', ballPaint)
    chooseTool(tool)
    updateDocks()
    toast(ballPaint ? '球面绘制已开启 · 空格拖动旋转' : '拖动球面旋转')
  },
  deleteObj: () => removeObj(selected),
  flatten: () => {
    stopWatch()
    checkpoint()
    base = cloneCanvas(map)
    objects = []
    selected = -1
    compose()
    chooseTool(tool)
    hide()
  },
  sticker: () => {
    hide()
    importFile(true)
  },
  import: () => {
    hide()
    importFile(false)
  },
  pen: () =>
    simpleDialog(
      '画笔设置',
      range('alpha', '不透明度', alpha, 1, 100, 1, '%', 'pen') +
        colorOptions() +
        btn('close', '完成', '', 'primary'),
    ),
  labScale: () => {
    simScale = !simScale
    $('[data-action=labScale]').innerHTML = icon('swap', 16) + (simScale ? '按球径比例' : '等大预览')
    refresh()
  },
  allLight: () => {
    const { time, dot, bright, soft, led } = profiles[chosen]
    profiles.forEach((p) => Object.assign(p, { time, dot, bright, soft, led }))
    metrics(currentDevice())
    refresh()
    changed()
    toast('已同步四组显示模式与光效')
  },
  useProfile: () => {
    device = { ...profiles[chosen] }
    openPage('studio')
    changed()
  },
  discard: () => {
    hide()
    dirty = false
    actionDialog()
  },
  saveNext: async () => {
    if (await saveWork()) {
      hide()
      actionDialog()
    }
  },
  save: () => saveWork(),
  saveProfile: () => saveProfile(),
  export: exportMenu,
  capture: () => capture(),
  file: fileMenu,
  help: showHelp,
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) {
    const box = e.target.closest('.sampleBox')
    if (box && !e.target.matches('canvas')) {
      chosen = Number(box.dataset.sample)
      buildLab()
    }
    return
  }
  const ds = b.dataset
  if (ds.page) return openPage(ds.page)
  if (ds.tool) {
    chooseTool(ds.tool)
    drawGuides()
    return
  }
  if (ds.color) {
    setColor(ds.color)
    return
  }
  if (!ds.action) return
  const [name, ...parts] = ds.action.split('-'),
    s = parts.join('-'),
    i = Number(s)
  if (actions[name]) return actions[name](i)
  if (handleLayoutAction(name, i)) return
  if (name === 'scene') loadScene(i)
  else if (name === 'profile') {
    chosen = i
    buildLab()
  } else if (name === 'time' || name === 'led') {
    currentDevice()[name] = name === 'time' ? i : !!i
    inspector()
    changed()
  } else if (name === 'angle') {
    Object.assign(view, {
      lon: i < 4 ? 90 * i : 0,
      lat: i === 4 ? 90 : i === 5 ? -90 : i === 6 ? 26 : 0,
      eye: i === 6 ? 26 : 0,
    })
    playing = false
    hide()
    updateDocks()
    refresh()
  } else if (name === 'object') {
    selected = i
    hide()
    chooseTool('cursor')
    drawGuides()
  } else if (name === 'remove') {
    removeObj(i)
    layersDialog()
  } else if (name === 'visible' || name === 'raise') {
    checkpoint()
    if (name === 'visible') objects[i].hidden = !objects[i].hidden
    else if (i + 1 < objects.length) {
      ;[objects[i], objects[i + 1]] = [objects[i + 1], objects[i]]
      selected = -1
    }
    chooseTool(tool)
    compose()
    layersDialog()
  } else fileAction(name, s)
})
function updateField(e) {
  const f = e.target
  if (f.type === 'color') return setColor(f.value)
  if (f.matches('[data-layout]')) {
    currentDevice().equal = f.value === 'equal'
    metrics(currentDevice())
    refresh()
    changed()
    return
  }
  const { key, group } = f.dataset
  if (!group) return
  if (f.type === 'number' && e.type === 'input') return
  const n = +clamp(Math.round(f.value / f.step) * f.step, +f.min, +f.max).toFixed(3)
  syncRange(f, n)
  if (group === 'dev') {
    currentDevice()[key] = n
    metrics(currentDevice())
    changed()
  }
  if (group === 'view') {
    if (key === 'speed') speed = n
    else if (key === 'eye') {
      view.lat = clamp(view.lat + n - view.eye, -90, 90)
      view.eye = n
    } else view[key] = n
    updateDocks()
  }
  if (group === 'lab') {
    subject = n
    metrics(currentDevice())
  }
  if (group === 'size') {
    if (key === 'pxPerCM') {
      pxPerCM = n
      $('.scaleLine').style.width = n * 5 + 'px'
    } else distance = n
  }
  if (group === 'pen') {
    if (key === 'stroke') stroke = n
    else alpha = n
  }
  if (group === 'obj' && objects[selected]) {
    if (!f.dataset.editing && objects[selected][key] !== n) checkpoint()
    objects[selected][key] = n
    compose()
    f.dataset.editing = e.type === 'change' ? '' : '1'
  }
  refresh()
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.type === 'number') e.target.blur()
  if (e.key === 'Enter' && e.target.id === 'titleBox') fileAction('rename')
})
document.addEventListener('input', updateField)
document.addEventListener('change', (e) => {
  if (['range', 'number'].includes(e.target.type)) updateField(e)
})
document.addEventListener('keydown', (e) => {
  if (el('dialog').open || e.target.matches('select,input') || drag) return
  let k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (k === 's' || k === 'z') {
      e.preventDefault()
      if (k === 's') saveWork()
      else historyStep(!e.shiftKey)
    }
    return
  }
  if (page !== 'studio') return
  if (k === ' ') {
    space = true
    e.preventDefault()
  }
  if (actual) {
    if (k === 'escape') exitActual()
    return
  }
  if (k === 'escape' && focus) toggleFocus(focus)
  if (k === 'g') actions.grid()
  if ((k === 'backspace' || k === 'delete') && tool === 'cursor') removeObj(selected)
  const t = Object.keys(tools).find((t) => tools[t][1].toLowerCase() === k)
  if (t) {
    chooseTool(t)
    drawGuides()
  }
})
document.addEventListener('keyup', () => (space = false))
window.addEventListener('blur', () => (space = false))
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault()
    e.returnValue = true
  }
})
el('dialog').addEventListener('click', (e) => {
  if (e.target !== el('dialog')) return
  const r = e.target.getBoundingClientRect()
  if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) hide()
})
all('[data-i]').forEach((b) => {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.i))
  if (b.title) b.setAttribute('aria-label', b.title)
})
el('nav').innerHTML = Object.keys(pages)
  .map((p) => '<button data-page="' + p + '">' + icon(p, 18) + pages[p] + '</button>')
  .join('')
el('rail').innerHTML =
  Object.keys(tools)
    .map(
      (t) =>
        (['brush', 'line', 'sticker'].includes(t) ? '<i></i>' : '') +
        '<button aria-label="' +
        tools[t][0] +
        '" title="' +
        tools[t].join(' · ') +
        '" data-tool="' +
        t +
        '">' +
        icon(t, 20) +
        '</button>',
    )
    .join('') + '<i></i><label id="ink" title="前景色"><input type="color" aria-label="前景色"></label>'
$('#round .spacer').insertAdjacentHTML('afterend', btn('paintBall', '', 'brush', '', '切换球面绘制'))
const resize = new ResizeObserver(fit)
resize.observe(el('mapStage'))
resize.observe(el('ballStage'))
bindDrawing(map)
bindDrawing(globe)
el('layoutChoice').innerHTML = layouts
  .map(({ name }, i) => '<option value="' + i + '">' + name + '</option>')
  .join('')
el('layoutChoice').addEventListener('change', (e) => {
  setLayout(+e.target.value)
  e.target.blur()
})
updateTheme()
loadScene(firstPlanet)
setColor(color)
$('.presets').innerHTML = planetIDs
  .map(
    (i) =>
      '<button data-action="scene-' +
      i +
      '" class="preset"><span class="thumb"></span>' +
      worlds[i][0] +
      '</button>',
  )
  .join('')
status()
all('.thumb').forEach((n, i) => (n.style.backgroundImage = 'url(' + thumb(planetIDs[i]) + ')'))

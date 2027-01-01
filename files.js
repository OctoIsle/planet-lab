// File interchange, local workspace and artist guides. No network or external assets.
function download(file, name) {
  const url = URL.createObjectURL(file),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
function png(c, name) {
  c.toBlob((b) => (b ? download(b, name + '.png') : toast('图片编码失败')))
}
function json(obj, name) {
  download(new Blob([JSON.stringify(obj)], { type: 'application/json' }), name)
}
function fileMenu() {
  simpleDialog(
    '当前作品',
    '<input type="text" aria-label="作品名称" maxlength="60" value="' +
      safe(title) +
      '" id="titleBox">' +
      btn('rename', '更新名称', '', 'primary') +
      '<div class="row wrap">' +
      btn('blank', '新建画布', 'new', 'outline') +
      btn('import', '导入图片或工程', 'upload', 'outline') +
      btn('duplicate', '另存副本', 'copy', 'outline') +
      '</div>' +
      (window.showOpenFilePicker
        ? btn('link', watched ? '断开 PNG 联动' : '连接本地 PNG 自动刷新', 'image', 'outline') +
          '<p>仅连接等距圆柱 2:1 PNG，在绘画软件中导出覆盖同一文件即可刷新。自动刷新会清空撤销记录。在工作台直接绘制时自动断开。</p>'
        : ''),
  )
}
function blankDialog() {
  simpleDialog(
    '新建 2:1 画布',
    sizeSelect() +
      '<p>底图默认为透明，球面上的透明区域显示为熄灭状态。可用填充工具铺底色。</p>' +
      btn('createBlank', '新建画布', '', 'primary'),
  )
}
function exportMenu() {
  simpleDialog(
    '导出 · ' + title,
    '<div class="exports">' +
      btn('flatpng', '等距圆柱 PNG', 'image', 'outline') +
      btn('layoutExport', '按投影导出', 'map', 'outline') +
      btn('capture', '球面快照 PNG', 'camera', 'outline') +
      btn('project', '可编辑工程 .planet', 'folder', 'outline') +
      btn('deviceJSON', '设备配置 JSON', 'settings', 'outline') +
      (page === 'lab' ? btn('labshot', '四组对比图 PNG', 'lab', 'outline') : '') +
      '</div><p>画稿保留原始分辨率，不含经纬辅助线。工程包括底图、独立物件、设备参数、视角与四组对比方案。</p>',
  )
}
function capture() {
  hide()
  const c = surface(1500),
    src = page === 'lab' ? all('.sample')[chosen] : globe
  if (!src.render) src.render = createGlobe(src)
  src.render(map, stamp, view, currentDevice(), 1500)
  c.getContext('2d').drawImage(src, 0, 0, 1500, 1500)
  refresh()
  png(c, title + '-sphere')
}
function labshot() {
  const c = surface(2048, 2120),
    g = c.getContext('2d')
  g.fillStyle = '#131418'
  g.fillRect(0, 0, c.width, c.height)
  all('.sample').forEach((a, i) => {
    const d = profiles[i],
      x = (i % 2) * 1024,
      y = 1060 * (i >> 1),
      geo = geometry(d)
    const size = 880 * (simScale ? d.cm / Math.max(...profiles.map((x) => x.cm)) : 1)
    a.render(map, stamp, view, d, 920)
    g.drawImage(a, x + 512 - size / 2, y + 462 - size / 2, size, size)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.font = 'bold 36px DM'
    g.fillText(
      String.fromCharCode(i + 65) + '    ' + deviceName(d) + '   /   ' + (d.led ? 'LED' : '原图'),
      x + 512,
      y + 962,
    )
    g.font = '28px DM'
    g.fillStyle = '#b2b6be'
    g.fillText(
      geo.cols +
        ' px 赤道   ·   ' +
        num(geo.count) +
        ' 颗   ·   ' +
        subject +
        ' mm ≈ ' +
        (subject / verticalPitch(d)).toFixed(1) +
        ' px',
      x + 512,
      y + 1010,
    )
  })
  refresh()
  png(c, title + '-comparison')
}
function showHelp() {
  simpleDialog(
    'Planet Lab 使用指南',
    '<h3>选择地图投影</h3><p>平面画布右侧可切换投影。正背双半球适合构图，南北极双盘适合两极，九瓣地球仪适合控制物件大小。下载分层 PSD 或透明 PNG 后，在辅助线下另建图层。回导时选择相同投影，在绘画软件中合并前请隐藏辅助线。</p><h3>绘制星球</h3><p>从作品名旁的下拉菜单新建画布，或导入 2:1 展开图。球面默认可转动，点击球面预览右上角的画笔后可以直接绘画。按住空格拖动可临时旋转。按住 Shift 点选平面画布可以让指定地点转到面前。在视角菜单中选择巡航会依次展示物件与地标。1 px 画笔逐像素绘制。网格上下两条蓝色区域提示极区变形。</p>' +
      '<h3>物件与场景</h3><p>使用左侧贴纸工具导入透明 PNG，可单独移动、缩放、旋转。切换到局部球面投影可以补偿高纬度变形，图案超出半球的部分会裁切。橡皮擦编辑底图，物件可在图层列表内管理。球面预览下方的视角菜单可切换桌面观察并放大内容。</p>' +
      '<h3>设备选型</h3><p>点间距以毫米计。等间距模式按各纬圈周长估算灯珠数，等经纬网格每行像素相同。柔光、亮度及昼夜为视觉近似，打样前需用实物复核。点击硬件实验室中的编辑可更改对应方案。</p>' +
      '<h3>快捷键</h3><div class="shortcuts">' +
      Object.values(tools)
        .concat([
          ['参考网格', 'G'],
          ['保存', '⌘ / Ctrl S'],
          ['撤销', '⌘ / Ctrl Z'],
          ['重做', '⇧ ⌘ / Ctrl Z'],
        ])
        .map(([l, k]) => '<div>' + l + ' <kbd>' + k + '</kbd></div>')
        .join('') +
      '</div><p>资源仅在当前浏览器和地址中保存。清理浏览器数据前，请先导出 .planet 工程。</p>',
  )
}
function imageFrom(src) {
  return new Promise((ok, fail) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => fail(new Error('图片无法读取'))
    img.src = src
  })
}
let asObject = false,
  pendingImage
let requestedLayout = null
function importFile(object, projection = null) {
  requestedLayout = projection
  asObject = object
  el('fileInput').value = ''
  el('fileInput').click()
}
async function readImage(file) {
  if (!file) return
  try {
    if (file.name.endsWith('.planet')) {
      const doc = await decodeProject(JSON.parse(await file.text()))
      return confirmReplace('打开工程', () => applyProject(doc, null))
    }
    let img
    if (/\.psd$/i.test(file.name)) img = await readLayeredFile(file)
    else {
      if (!/^image\/(png|webp|jpeg|gif)$/.test(file.type)) throw Error()
      const url = URL.createObjectURL(file)
      try {
        img = await imageFrom(url)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    const name = file.name.replace(/\.[^.]*$/, '').slice(0, 60)
    let scale = Math.min(1, 4096 / Math.max(img.width, img.height))
    const source = surface(
      Math.max(1, Math.round(img.width * scale)),
      Math.max(1, Math.round(img.height * scale)),
    )
    source.getContext('2d').drawImage(img, 0, 0, source.width, source.height)
    pendingImage = { name, source }
    const chosenLayout = requestedLayout ?? detectLayout(name)
    requestedLayout = null
    if (asObject) return insertObject()
    simpleDialog(
      '导入图片',
      '<div class="importPreview"></div><strong>' +
        safe(name) +
        ' · ' +
        img.width +
        ' × ' +
        img.height +
        '</strong>' +
        '<label class="pair">画稿投影<select id="sourceLayout">' +
        layoutOptions(chosenLayout) +
        '</select></label>' +
        '<label class="pair" id="adaptLine">适配展开图<select id="adapt"><option value="fit">等比完整 · 透明补边</option><option value="crop">等比裁切</option><option value="stretch">拉伸至 2:1</option></select></label>' +
        '<p id="importNote"></p>' +
        '<div class="row end">' +
        btn('insert', '添加平面物件', 'sticker', 'outline') +
        btn('replace', '作为展开图', 'map', 'primary') +
        '</div>' +
        btn('projectInsert', '作为局部场景投影到球面', 'globe', 'subtle'),
    )
    $('.importPreview').append(source)
    el('sourceLayout').onchange = updateImportDialog
    updateImportDialog()
  } catch (e) {
    toast(
      e.message?.startsWith('仅支持') || e.message?.startsWith('请在')
        ? e.message
        : '文件读取失败，请选择有效图片、8 位 RGB PSD 或 .planet 工程',
    )
  }
}
function confirmReplace(msg, fn) {
  hide()
  if (dirty) ask(msg, fn)
  else fn()
}
function insertObject(projected = !!layout) {
  const { name, source } = pendingImage
  hide()
  checkpoint()
  const width = Math.max(
    2,
    Math.round(Math.min(map.width * 0.12, (map.height * 0.28 * source.width) / source.height)),
  )
  playing = false
  updateDocks()
  const [u, v] = uvAt(0, 0, view, device) || [0.5, 0.5]
  objects.push({
    img: source,
    projected,
    angle: 0,
    alpha: 100,
    width,
    name,
    x: map.width * u,
    y: map.height * v,
  })
  selected = objects.length - 1
  pendingImage = null
  chooseTool('cursor')
  compose()
  if (focus === 'round') {
    ballPaint = true
    chooseTool(tool)
  }
  toast('物件已添加，可拖动并调整大小')
}
function importBase() {
  const id = +el('sourceLayout').value,
    mode = el('adapt').value,
    { name, source } = pendingImage
  confirmReplace('导入图片', () => {
    const w = Math.max(
        2,
        Math.min(
          4096,
          Math.ceil((id ? source.width : Math.max(source.width, source.height * 2)) / 2) * 2,
        ),
      ),
      h = w / 2
    title = name
    world = -1
    if (id) base = convertLayout(source, id, w, true)
    else {
      base = surface(w, h)
      const f = (mode === 'crop' ? Math.max : Math.min)(w / source.width, h / source.height)
      const a = mode === 'stretch' ? w : source.width * f,
        b = mode === 'stretch' ? h : source.height * f
      base.getContext('2d').drawImage(source, (w - a) / 2, (h - b) / 2, a, b)
    }
    resetDoc()
    layout = id
    if (name.includes('-guide-') && source.width === w) {
      const ref = atlasGuide(id, w)
      // Original blank guides become an overlay, never painted into the LED pixels.
      if (source.height === ref.height && source.toDataURL() === ref.toDataURL()) base = surface(w, h)
      grid = true
      $('[data-action=grid]').classList.add('selected')
    }
    compose()
    openPage('studio')
    changed()
    pendingImage = null
  })
}
function project() {
  return {
    version: 1,
    layout,
    title,
    world,
    base: base.toDataURL(),
    objects: objects.map((o) => ({ ...o, img: o.img.toDataURL() })),
    device: { ...device },
    profiles: profiles.map((p) => ({ ...p })),
    view: { ...view },
    subject,
    chosen,
  }
}
function verifiedNumbers(src, ranges) {
  const result = {}
  for (const [key, [a, b]] of Object.entries(ranges)) {
    if (!Number.isFinite(src[key]) || src[key] < a || src[key] > b) throw Error('工程参数无效')
    result[key] = src[key]
  }
  return result
}
function readDevice(d) {
  let data = verifiedNumbers(d, {
    cm: [8, 25],
    pitch: [0.8, 5],
    cap: [0, 60],
    bright: [0, 160],
    soft: [0, 100],
    dot: [25, 100],
    time: [0, 2],
  })
  if (d.cols || d.rows) {
    Object.assign(data, verifiedNumbers(d, { cols: [8, 2048], rows: [4, 1024] }))
    data.cols = Math.round(data.cols)
    data.rows = Math.round(data.rows)
  } else data.cols = data.rows = 0
  return { ...data, time: Math.round(data.time), led: !!d.led, equal: !!d.equal }
}
async function decodeProject(p) {
  if (p.version !== 1 || p.profiles.length !== 4 || p.objects.length > 500) throw Error()
  async function imageDataURL(uri) {
    if (typeof uri !== 'string' || !uri.startsWith('data:image/png;base64,')) throw Error()
    const a = await imageFrom(uri)
    if (a.width > 4096 || a.height > 4096) throw Error()
    return cloneCanvas(a)
  }
  const base = await imageDataURL(p.base)
  if (base.width !== base.height * 2) throw Error()
  const objects = []
  for (const o of p.objects) {
    const fields = verifiedNumbers(o, {
      x: [0, base.width],
      y: [0, base.height],
      width: [2, base.width],
      angle: [-180, 180],
      alpha: [0, 100],
    })
    objects.push({
      ...fields,
      hidden: !!o.hidden,
      projected: !!o.projected,
      img: await imageDataURL(o.img),
      name: String(o.name).slice(0, 60),
    })
  }
  return {
    base,
    objects,
    title: String(p.title).slice(0, 60),
    world: Number.isInteger(p.world) ? p.world : -1,
    layout: Number.isInteger(p.layout) && layouts[p.layout] ? p.layout : 0,
    device: readDevice(p.device),
    profiles: p.profiles.map(readDevice),
    view: verifiedNumbers(p.view, { lon: [-360, 360], lat: [-90, 90], eye: [0, 60], scale: [1, 4] }),
    ...verifiedNumbers(p, { subject: [3, 50], chosen: [0, 3] }),
  }
}
function applyProject(p, id) {
  resetDoc()
  ;({ base, objects, title, world, device, profiles, view, subject } = p)
  layout = p.layout
  chosen = Math.round(p.chosen)
  savedId = id
  dirty = !id
  compose()
  openPage('studio')
  toast('已打开「' + title + '」')
}
function database(method, key) {
  return new Promise((ok, no) => {
    const req = indexedDB.open('OctoIsle-PlanetLab', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('works', { keyPath: 'id' })
    req.onerror = () => no(req.error)
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction('works', method.startsWith('get') ? 'readonly' : 'readwrite')
      const store = tx.objectStore('works')
      let result = method === 'getAll' ? store.getAll() : store[method](key)
      tx.oncomplete = () => {
        ok(result.result)
        db.close()
      }
      tx.onabort = () => {
        no(tx.error)
        db.close()
      }
    }
  })
}
function newKey() {
  return crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint32Array(4))].join('-')
}
async function saveWork(copy = false) {
  const newId = copy || !savedId ? newKey() : savedId
  try {
    let small = surface(460, 230)
    small.getContext('2d').drawImage(map, 0, 0, 460, 230)
    const data = project()
    if (copy) data.title = (data.title + ' 副本').slice(0, 60)
    await database('put', {
      id: newId,
      kind: 'work',
      time: Date.now(),
      preview: small.toDataURL(),
      data,
    })
    title = data.title
    savedId = newId
    dirty = false
    status()
    toast('作品已保存至本机资源库')
    if (page === 'library') library()
    return true
  } catch {
    toast('本机存储不可用或已满，请导出 .planet 工程备份')
    return false
  }
}
async function saveProfile() {
  try {
    await database('put', {
      id: newKey(),
      kind: 'device',
      time: Date.now(),
      data: { ...currentDevice() },
    })
    toast('设备方案已保存至资源库')
  } catch {
    toast('设备保存失败，请检查本机存储空间')
  }
}
async function library() {
  el('library').innerHTML =
    '<div class="pageTitle"><h1>资源库</h1><div class="spacer"></div>' +
    btn('save', '保存当前作品', 'save', 'primary') +
    '</div><p>当前浏览器的本地资料。跨设备使用时，请在工作台导出和导入 .planet 工程。</p>'
  try {
    const list = (await database('getAll')).sort((a, b) => b.time - a.time)
    for (let kind of ['work', 'device']) {
      const items = list.filter((item) => item.kind === kind)
      el('library').insertAdjacentHTML(
        'beforeend',
        '<h2>' +
          (kind === 'work' ? '我的作品' : '设备方案') +
          ' · ' +
          items.length +
          '</h2>' +
          (items.length
            ? '<div class="cards">' +
              items
                .map(({ id, data, preview, time }) => {
                  const desc =
                    kind === 'work'
                      ? '<div class="cover" style="background-image:url(' +
                        preview +
                        ')"></div><h3>' +
                        safe(data.title) +
                        '</h3>'
                      : '<h3>' +
                        icon('cube') +
                        deviceName(data) +
                        '</h3><p>' +
                        (data.equal ? '近似等间距' : '等经纬网格') +
                        ' · ' +
                        num(geometry(data).count) +
                        ' 颗</p>'
                  return (
                    '<article>' +
                    desc +
                    '<div class="row"><small>' +
                    new Date(time).toLocaleString('zh-CN', { dateStyle: 'short', timeStyle: 'short' }) +
                    '</small><div class="spacer"></div>' +
                    btn('erase-' + id, '', 'trash', '', '删除') +
                    btn('load-' + id, kind === 'work' ? '打开' : '应用', '', 'outline') +
                    '</div></article>'
                  )
                })
                .join('') +
              '</div>'
            : '<div class="empty">' +
              icon(kind === 'work' ? 'folder' : 'cube', 32) +
              '<p>' +
              (kind === 'work'
                ? '保存作品后，可以在这里继续编辑。'
                : '在模拟参数下方保存设备方案，随时应用于新画稿。') +
              '</p></div>'),
      )
    }
  } catch {
    el('library').insertAdjacentHTML(
      'beforeend',
      '<p>本地存储不可用，可导出 .planet 工程保留作品。</p>',
    )
  }
}
function sizeSelect() {
  return (
    '<label class="pair">绘制尺寸<select id="templateSize">' +
    [128, 256, 512, 1024, 2048, 4096]
      .map(
        (n) =>
          '<option value="' +
          n +
          '" ' +
          (n === 2048 ? 'selected' : '') +
          '>' +
          n +
          ' × ' +
          n / 2 +
          '</option>',
      )
      .join('') +
    '</select></label>'
  )
}
const references = [
  ['全球地形', '2:1 等距圆柱投影。包含经纬线、正面中心、接缝与极区提示。'],
  ['局部场景', '方形画布与圆形参考线。适合独立街区、山谷和森林。'],
  ['独立物件', '透明底图，包含中心线、落脚点与边距参考。'],
  ['昼夜与环境', '分层绘制海陆、地形、植被、居民、光效与天气。'],
]
function reference(i, w) {
  let h = i === 0 || i === 3 ? w / 2 : w,
    c = surface(w, h),
    g = c.getContext('2d')
  if (i === 0 || i === 3) guides(g, w, h)
  else {
    g.scale(w / 1000, h / 1000)
    g.strokeStyle = '#63aeff'
    g.lineWidth = 4
    g.setLineDash([14, 9])
    g.beginPath()
    g.moveTo(500, 0)
    g.lineTo(500, 1000)
    g.moveTo(0, 500)
    g.lineTo(1000, 500)
    g.stroke()
    g.strokeStyle = '#92bedf'
    g.setLineDash([])
    g.strokeRect(50, 50, 900, 900)
    if (i === 1) {
      g.beginPath()
      g.arc(500, 500, 435, 0, Math.PI * 2)
      g.stroke()
    } else {
      g.fillStyle = '#63aeff'
      g.fillRect(200, 890, 600, 5)
      g.beginPath()
      g.arc(500, 890, 14, 0, Math.PI * 2)
      g.fill()
    }
  }
  return c
}
function sceneSection(indices, heading) {
  return (
    '<h2>' +
    heading +
    '</h2><div class="cards">' +
    indices
      .map((i) => {
        const [name, style, desc] = worlds[i]
        return (
          '<article><div class="cover" style="background-image:url(' +
          thumb(i) +
          ')"></div><div class="pair"><h3>' +
          name +
          '</h3><small>' +
          style +
          '</small></div><p>' +
          desc +
          '</p><div class="row">' +
          btn('original-' + i, 'PNG', 'download', 'outline') +
          btn('scene-' + i, '在工作台打开', 'right', 'outline') +
          '</div></article>'
        )
      })
      .join('') +
    '</div>'
  )
}
function templates() {
  el('templates').innerHTML =
    layoutCards() +
    '<h2>局部与分层绘制</h2><div class="cards refs">' +
    references
      .slice(1)
      .map(
        ([name, desc], j) =>
          '<article><div class="guidePreview"></div><h3>' +
          name +
          '</h3><p>' +
          desc +
          '</p>' +
          btn('guide-' + (j + 1), '选择尺寸与格式', 'download', 'outline') +
          '</article>',
      )
      .join('') +
    '</div>' +
    sceneSection(planetIDs, '球面场景') +
    sceneSection([6, 0, 1, 2, 3, 4, 5], '标准测试图与旧版平面预设')
  all('.guidePreview').forEach((n, i) => n.append(reference(i + 1, 640)))
  pageCards(false)
}
function guideDialog(i) {
  const square = i === 1 || i === 2
  simpleDialog(
    references[i][0] + '模板',
    '<p>' +
      references[i][1] +
      '</p>' +
      (square ? sizeSelect().replace(/(\d+) × \d+/g, '$1 × $1') : sizeSelect()) +
      '<p>Photoshop / Procreate 可选分层 PSD，像素绘画可在 Aseprite 中将透明 PNG 置于最上层。高分辨率 PSD 文件较大。</p><div class="row end">' +
      btn('refpng-' + i, '透明 PNG', 'download', 'outline') +
      btn('refpsd-' + i, '分层 PSD', 'download', 'primary') +
      '</div>',
  )
}
async function fileAction(name, key) {
  const i = Number(key)
  if (name === 'blank') return blankDialog()
  if (name === 'createBlank') {
    let w = Number(el('templateSize').value)
    confirmReplace('新建画布', () => {
      title = '未命名星球'
      world = -1
      base = surface(w, w / 2)
      resetDoc()
      compose()
      openPage('studio')
    })
    return
  }
  if (name === 'insert' || name === 'projectInsert')
    return insertObject(name === 'projectInsert')
  if (name === 'replace') return importBase()
  if (name === 'rename') {
    title = el('titleBox').value.trim() || title
    changed()
  }
  if (name === 'duplicate') await saveWork(true)
  if (name === 'flatpng') png(map, title)
  if (name === 'project') json(project(), title + '.planet')
  if (name === 'labshot') labshot()
  if (name === 'deviceJSON')
    json(
      { device: currentDevice(), estimated: geometry(currentDevice()), comparison: profiles },
      title + '-device.json',
    )
  if (name === 'guide') return guideDialog(i)
  if (name === 'refpng' || name === 'refpsd') {
    let w = Number(el('templateSize').value),
      c = reference(i, w),
      n = 'OctoIsle-' + ['world', 'scene', 'object', 'environment'][i] + '-' + w
    if (name === 'refpng') png(c, n)
    else
      download(
        templatePSD(
          c,
          i === 3 ? ['Weather', 'Light', 'Resident', 'Vegetation', 'Terrain', 'Ocean'] : ['Artwork'],
        ),
        n + '.psd',
      )
  }
  if (name === 'original') png(scene(i), worlds[i][0])
  if (name === 'erase')
    return simpleDialog(
      '删除本机记录？',
      '<p>本操作无法撤销。当前画布不会被清除。</p>' +
        btn('confirmErase-' + key, '确认删除', '', 'primary'),
    )
  if (name === 'confirmErase') {
    await database('delete', key)
    if (savedId === key) {
      savedId = null
      changed()
    }
    library()
  }
  if (name === 'load') {
    try {
      const r = await database('get', key)
      if (r.kind === 'work') {
        let decoded = await decodeProject(r.data)
        return confirmReplace('打开已存作品', () => applyProject(decoded, key))
      }
      device = readDevice(r.data)
      openPage('studio')
      changed()
      toast('已应用设备方案')
    } catch {
      toast('本地记录不可用')
    }
  }
  hide()
}
document.addEventListener('DOMContentLoaded', () => {
  el('fileInput').addEventListener('change', (e) => readImage(e.target.files[0]))
  el('workspace').addEventListener('dragover', (e) => e.preventDefault())
  el('workspace').addEventListener('drop', (e) => {
    e.preventDefault()
    asObject = false
    requestedLayout = null
    readImage(e.dataTransfer.files[0])
  })
})
// PSD v1, 8-bit RGB with a merged alpha channel. The independent empty
// drawing layers have empty bounds, avoiding full-canvas zero buffers.
function templatePSD(guide, names) {
  const width = guide.width,
    height = guide.height
  const pixels = guide.getContext('2d').getImageData(0, 0, width, height).data
  const planes = [0, 1, 2, 3].map((i) => {
    const a = new Uint8Array(width * height)
    for (let n = 0; n < a.length; n++) a[n] = pixels[n * 4 + i]
    return a
  })
  const word = (n) => Uint8Array.of(n >> 8, n)
  const long = (n) => Uint8Array.of(n >>> 24, n >> 16, n >> 8, n)
  let meta = [],
    contents = []
  for (const name of [...names].reverse().concat(['Guides - hide before export'])) {
    let isGuide = name.startsWith('Guides'),
      n = isGuide ? width * height : 0
    const label = new Uint8Array(Math.ceil((name.length + 1) / 4) * 4)
    label[0] = name.length
    label.set(new TextEncoder().encode(name), 1)
    meta.push(long(0), long(0), long(isGuide ? height : 0), long(isGuide ? width : 0), word(4))
    for (let i = 0; i < 4; i++) {
      meta.push(word(i === 3 ? -1 : i), long(2 + n))
      contents.push(word(0))
      if (isGuide) contents.push(planes[i])
    }
    meta.push('8BIMnorm', Uint8Array.of(255, 0, 8, 0), long(8 + label.length), long(0), long(0), label)
  }
  const layers = new Blob([word(-names.length - 1), ...meta, ...contents])
  const masks = new Blob([long(layers.size), layers, long(0)])
  // A PSD composite uses white-matted colors, individual layers use straight alpha.
  for (let i = 0; i < width * height; i++) {
    const a = planes[3][i]
    if (a && a < 255)
      for (let k = 0; k < 3; k++) planes[k][i] = 255 - a + Math.round((planes[k][i] * a) / 255)
  }
  return new Blob(
    [
      '8BPS',
      word(1),
      new Uint8Array(6),
      word(4),
      long(height),
      long(width),
      word(8),
      word(3),
      long(0),
      long(0),
      long(masks.size),
      masks,
      word(0),
      ...planes,
    ],
    { type: 'image/vnd.adobe.photoshop' },
  )
}
// An optional, read-only link to a user-selected 2:1 PNG. No handles are persisted.
let watched = null
function stopWatch() {
  if (watched) clearTimeout(watched.timer)
  watched = null
}
async function linkImage() {
  hide()
  if (!window.showOpenFilePicker) {
    toast('当前浏览器不支持文件联动，请使用导入图片')
    return
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: '2:1 PNG', accept: { 'image/png': ['.png'] } }],
    })
    const file = await handle.getFile(),
      newBase = await linkedCanvas(file)
    confirmReplace('连接本地 PNG', () => {
      resetDoc()
      base = newBase
      world = -1
      title = file.name.replace(/\.png$/i, '')
      watched = { handle, modified: file.lastModified }
      compose()
      openPage('studio')
      pollImage(watched)
      toast('已连接本地 PNG，覆盖保存文件后将自动刷新')
    })
  } catch (e) {
    if (e.name !== 'AbortError') toast('请选择等距圆柱 2:1 PNG，其他投影请使用导入图片')
  }
}
async function linkedCanvas(file) {
  const image = await createImageBitmap(file)
  try {
    if (image.width !== image.height * 2 || image.width > 4096 || detectLayout(file.name) > 0)
      throw Error()
    return cloneCanvas(image)
  } finally {
    image.close()
  }
}
async function pollImage(link) {
  if (watched !== link) return
  if (!document.hidden && !drag && !el('dialog').open) {
    try {
      const file = await link.handle.getFile()
      if (file.lastModified !== link.modified) {
        const source = await linkedCanvas(file)
        if (watched !== link) return
        if (drag || el('dialog').open) {
          link.timer = setTimeout(() => pollImage(link), 1700)
          return
        }
        if (source.width !== base.width) {
          stopWatch()
          status()
          toast('图片尺寸改变，已暂停联动，请重新连接')
          return
        }
        link.modified = file.lastModified
        base = source
        undoStack = []
        redoStack = []
        compose()
        changed()
        toast('已同步本地 PNG')
      }
      link.failed = 0
    } catch {
      if ((link.failed = (link.failed || 0) + 1) >= 3) {
        stopWatch()
        status()
        toast('无法读取源文件，已停止联动')
        return
      }
    }
  }
  if (watched === link) link.timer = setTimeout(() => pollImage(link), 1700)
}

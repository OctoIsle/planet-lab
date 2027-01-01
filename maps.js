// Portable file names encode layout to disambiguate the five 2:1 page types.
function detectLayout(name) {
  const match = layouts.findIndex((spec) => name.toLowerCase().includes('octoisle-' + spec.slug + '-'))
  return match >= 0 ? match : 0
}
function layoutOptions(chosen) {
  return layouts
    .map(
      (v, i) =>
        '<option value="' + i + '" ' + (chosen === i ? 'selected' : '') + '>' + v.name + '</option>',
    )
    .join('')
}
function showMapPreview(target, id, withArt) {
  target.replaceChildren()
  const src = withArt ? convertLayout(map, id, 512) : atlasGuide(id, 640)
  target.append(src)
}
function layoutDialog(id) {
  const data = layouts[id]
  const options = [512, 1024, 2048, 4096]
    .map(
      (w) =>
        '<option value="' +
        w +
        '" ' +
        (w === 2048 ? 'selected' : '') +
        '>' +
        w +
        ' × ' +
        Math.round(w / layoutRatio(id)) +
        '</option>',
    )
    .join('')
  simpleDialog(
    data.name + ' · 绘制模板',
    '<div class="projectionPreview"></div><p>' +
      data.description +
      '</p>' +
      '<label class="pair">画布尺寸<select id="pageWidth">' +
      options +
      '</select></label>' +
      '<label class="pair">模板内容<select id="pageArt"><option value="0">空白辅助线</option><option value="1">当前画稿</option></select></label>' +
      '<p>PSD 的辅助线可单独隐藏。PNG 可选透明辅助线或无网格画稿。回导时请保留整张画布及文件名中的投影标识。</p>' +
      '<div class="row downloadRow">' +
      btn('newPage-' + id, '在线新建', 'new', 'subtle') +
      btn('pagepng-' + id, 'PNG', 'download', 'outline') +
      btn('pagepsd-' + id, '分层 PSD', 'download', 'primary') +
      '</div>',
  )
  const update = () => showMapPreview($('#dialog .projectionPreview'), id, el('pageArt').value === '1')
  el('pageArt').onchange = update
  update()
}
function newLayout(id, w) {
  confirmReplace('新建「' + layouts[id].name + '」画布', () => {
    base = surface(w, w / 2)
    title = layouts[id].name + '画稿'
    world = -1
    resetDoc()
    layout = id
    grid = true
    $('[data-action=grid]').classList.add('selected')
    compose()
    openPage('studio')
  })
}
function layoutCards() {
  return (
    '<div class="pageTitle"><h1>模板中心</h1><div class="spacer"></div>' +
    btn('mapImport', '导入画稿', 'upload', 'outline') +
    btn('blank', '新建画布', 'plus', 'primary') +
    '</div><p>点击预览，用当前画稿切换投影。下载模板后可在绘画软件中离线创作，保留完整画布，按对应投影导回。</p>' +
    '<div class="layoutTitle"><h2>球面展开方式</h2><div class="spacer"></div>' +
    sw(
      'sampleMode',
      [
        [0, '当前画稿', 'image'],
        [1, '模板辅助线', 'grid'],
      ],
      0,
    ) +
    '</div>' +
    '<div class="cards maps">' +
    [1, 2, 3, 4, 5, 0]
      .map((id) => {
        const spec = layouts[id]
        return (
          '<article><button class="projectionPreview" data-action="applyLayout-' +
          id +
          '" title="在工作台查看' +
          spec.name +
          '"></button><div class="pair"><h3>' +
          spec.name +
          '</h3><small>' +
          (id === 4 ? '4:3' : '2:1') +
          '</small></div><p>' +
          spec.description +
          '</p><div class="row">' +
          btn('layoutFile-' + id, '导入画稿', 'upload', 'subtle') +
          btn('layoutDialog-' + id, '下载模板', 'download', 'outline') +
          '</div></article>'
        )
      })
      .join('') +
    '</div><p class="atlasNote">青色虚线圈在球面上的直径均为 10°。纸面上被拉长的方向，铺回球面时会收窄。绘制同等大小的物件时，可参考附近虚线圈的比例。</p>'
  )
}
function pageCards(guide) {
  for (const b of all('[data-action^="sampleMode-"]'))
    b.classList.toggle('on', b.dataset.action === 'sampleMode-' + Number(guide))
  const source = convertLayout(map, 0, 768)
  all('.maps .projectionPreview').forEach((b) => {
    const id = +b.dataset.action.split('-')[1]
    b.replaceChildren(guide ? atlasGuide(id, 768) : convertLayout(source, id, 512))
  })
}
let psdLoad
async function psdLibrary() {
  if (!psdLoad)
    psdLoad = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'vendor/ag-psd.js'
      script.onload = () => resolve(window.agPsd)
      script.onerror = () => {
        psdLoad = null
        reject(new Error('PSD 组件未能载入'))
      }
      document.head.append(script)
    })
  return psdLoad
}
async function readLayeredFile(file) {
  const { readPsd } = await psdLibrary()
  const bytes = await file.arrayBuffer(),
    header = new DataView(bytes)
  const h = header.getUint32(14),
    w = header.getUint32(18)
  if (!h || !w || Math.max(w, h) > 4096 || header.getUint16(22) !== 8 || header.getUint16(24) !== 3)
    throw Error('仅支持最长边 4096 px 以内的 8 位 RGB PSD，请导出 PNG 后导入。')
  const doc = readPsd(bytes, { skipThumbnail: true })
  const guide = (layer) => /^Guides - hide before export/.test(layer.name || '')
  // Standard external PSDs use their compatibility composite. For our own visible
  // guide, ignore it and rebuild only ordinary visible raster layers.
  if (doc.canvas && !doc.children?.some((layer) => guide(layer) && !layer.hidden)) return doc.canvas
  const canvas = surface(w, h),
    g = canvas.getContext('2d')
  function flatten(layer) {
    if (layer.hidden || guide(layer)) return
    if (
      (layer.blendMode && !['normal', 'pass through'].includes(layer.blendMode)) ||
      layer.mask ||
      layer.effects ||
      layer.clipping ||
      layer.adjustment
    )
      throw Error('请在绘画软件中隐藏辅助线，导出合并后的 PNG 或兼容 PSD。')
    g.save()
    g.globalAlpha *= layer.opacity ?? 1
    if (layer.children) layer.children.forEach(flatten)
    else if (layer.canvas) g.drawImage(layer.canvas, layer.left || 0, layer.top || 0)
    g.restore()
  }
  doc.children?.forEach(flatten)
  return canvas
}
async function saveLayout(id, psd) {
  const w = +el('pageWidth').value,
    artwork = el('pageArt').value === '1'
  const filename = 'OctoIsle-' + layouts[id].slug + '-' + (artwork ? 'artwork' : 'guide') + '-' + w
  const guide = atlasGuide(id, w)
  const art = artwork ? convertLayout(map, id, w) : null
  if (!psd) png(art || guide, filename)
  else if (!art) download(templatePSD(guide, ['Artwork']), filename + '.psd')
  else {
    try {
      const { writePsd } = await psdLibrary()
      const combined = cloneCanvas(art)
      combined.getContext('2d').drawImage(guide, 0, 0)
      const data = writePsd({
        width: w,
        height: guide.height,
        canvas: combined,
        children: [
          { name: 'Artwork', canvas: art },
          { name: 'Guides - hide before export', canvas: guide },
        ],
      })
      download(new Blob([data], { type: 'image/vnd.adobe.photoshop' }), filename + '.psd')
    } catch {
      el('dialog').querySelector('.content p').textContent =
        'PSD 导出失败。请尝试较小的画布或导出 PNG。'
      return
    }
  }
  hide()
}
function updateImportDialog() {
  const id = +el('sourceLayout').value,
    { source } = pendingImage,
    ratio = source.width / source.height
  const error = id > 0 && Math.abs(ratio - layoutRatio(id)) > 0.004
  el('adaptLine').hidden = !!id
  el('importNote').textContent = error
    ? '此模板的画布比例应为 ' + (id === 4 ? '4:3' : '2:1') + '，请检查投影类型或是否裁切。'
    : id
      ? layouts[id].description + ' 将按此投影还原球面。'
      : '整图将替换当前画稿，独立物件可拖动调整。'
  el('dialog').querySelector('[data-action="replace"]').disabled = error
  el('dialog').querySelector('[data-action="replace"]').innerHTML =
    icon('globe', 17) + (id ? '按投影导入' : '作为展开图')
}
function handleLayoutAction(name, id) {
  switch (name) {
    case 'applyLayout':
      if (focus === 'round') toggleFocus('round')
      setLayout(id)
      openPage('studio')
      break
    case 'mapImport':
      importFile(false)
      break
    case 'layoutFile':
      importFile(false, id)
      break
    case 'sampleMode':
      pageCards(!!id)
      break
    case 'layoutDialog':
      layoutDialog(id)
      break
    case 'pagepsd':
    case 'pagepng':
      saveLayout(id, name === 'pagepsd')
      break
    case 'newPage':
      newLayout(id, +el('pageWidth').value)
      break
    default:
      return false
  }
  return true
}

// Run with node --test. The renderer's geometry is shared with the canvas fallback.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const modules = ['globe.js', 'projection.js'].map((p) => readFileSync(join(__dirname, '..', p), 'utf8'))
const { geometry, uvAt, viewPoint, verticalPitch } = vm.runInNewContext(
  modules.join('\n') + '\n;({geometry,uvAt,viewPoint,verticalPitch})',
)
const hardware = { cm: 18, pitch: 1.5, equal: true, cap: 0 }
const front = { eye: 0, lon: 0, lat: 0, scale: 1 }
test('Equidistant rows approximate area / pitch squared', () => {
  for (const cm of [8, 16, 18, 20, 25]) {
    const { cols, rows, count } = geometry({ ...hardware, cm })
    assert.equal(cols, Math.round((Math.PI * 10 * cm) / 1.5))
    assert.equal(rows, Math.round((Math.PI * 5 * cm) / 1.5))
    const ideal = Math.PI * ((cm * 10) / 1.5) ** 2
    assert.ok(Math.abs(count - ideal) / ideal < 0.01)
  }
})
test('Explicit dimensions override pitch, and hidden rows do not count', () => {
  const grid = { ...hardware, cols: 128, rows: 64, equal: false }
  assert.equal(geometry(grid).count, 8192)
  assert.equal(geometry({ ...grid, cap: 45 }).count, 128 * 48)
  assert.equal(verticalPitch(grid), (Math.PI * 90) / 64)
  assert.ok(geometry({ ...grid, equal: true }).count < 8192)
})
test('Centre, reverse seam, and physical mask', () => {
  assert.equal(uvAt(0, 0, front, hardware)[0], 0.5)
  assert.equal(uvAt(0, 0, { ...front, lon: 180 }, hardware)[0], 0)
  assert.equal(uvAt(1, 0.01, front, hardware), undefined)
  assert.equal(uvAt(0, -0.96, front, { ...hardware, cap: 30 }), undefined)
})
test('Flat map and globe are inverse mappings, including zoom and rotation', () => {
  for (let eye of [0, 26, 60])
    for (let lat of [-90, -40, 0, 40, 90])
      for (let lon of [0, 95, 179, 250])
        for (let scale of [1, 1.35, 4]) {
          const view = { eye, lat, lon, scale }
          for (let i = -6; i <= 6; i++)
            for (let j = -6; j <= 6; j++) {
              const x = i / 7,
                y = j / 7
              if (x * x + y * y >= 0.99999) continue
              const [u, v] = uvAt(x, y, view, hardware)
              const [a, b] = viewPoint(u, v, view, hardware)
              assert.ok(Math.abs(a * 2 - 1 - x) < 1e-7 && Math.abs(1 - 2 * b - y) < 1e-7)
            }
        }
})

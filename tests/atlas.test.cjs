const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path')
const code = ['globe.js', 'scenes.js', 'spheres.js', 'atlas.js']
  .map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))
  .join('\n')
const { uvToPage, pageToUV, capSpan, terrainField, sphereXYZ, layouts } = vm.runInNewContext(
  code + '\n;({uvToPage,pageToUV,capSpan,terrainField,sphereXYZ,layouts})',
)
function near(a, b, e = 1e-8) {
  assert.ok(Math.abs(a - b) < e, a + ' vs ' + b)
}
for (let id = 0; id < layouts.length; id++)
  test(layouts[id].slug + ' uses one consistent sphere in both directions', () => {
    for (let x = 0; x < 103; x++)
      for (let y = 0; y < 67; y++) {
        let u = (x + 0.391) / 103,
          v = (y + 0.261) / 67
        const [a, b] = uvToPage(id, u, v)
        const [s, t] = pageToUV(id, a, b)
        near(u, s)
        near(v, t)
        const p = pageToUV(id, u, v)
        if (p) {
          let [a, b] = uvToPage(id, p[0], p[1])
          near(u, a)
          near(v, b)
        }
      }
  })
test('Front faces, backs, poles and gutters', () => {
  near(pageToUV(1, 0.25, 0.5)[0], 0.5)
  near(pageToUV(1, 0.75, 0.5)[0], 0)
  near(pageToUV(2, 0.25, 0.5)[1], 0)
  near(pageToUV(2, 0.75, 0.5)[1], 1)
  near(pageToUV(4, 1.5 / 4, 1.5 / 3)[0], 0.5)
  near(pageToUV(4, 3.5 / 4, 1.5 / 3)[0], 0)
  near(pageToUV(4, 1.5 / 4, 0.5 / 3)[1], 0)
  near(pageToUV(4, 1.5 / 4, 2.5 / 3)[1], 1)
  near(pageToUV(4, 0.5 / 4, 1.5 / 3)[0], 0.25)
  near(pageToUV(4, 2.5 / 4, 1.5 / 3)[0], 0.75)
  for (let i = 1; i < 6; i++) assert.equal(pageToUV(i, 0.01, 0.02), undefined)
})
test('One angular brush covers the same area over the equator and both poles', () => {
  const d = 0.05,
    expected = 2 * Math.PI * (1 - Math.cos(d))
  for (let lat of [0, 30, 60, 89, 90, -89, -90]) {
    const center = (lat * Math.PI) / 180,
      step = 0.0001
    let area = 0
    for (let phi = -Math.PI / 2 + step / 2; phi < Math.PI / 2; phi += step)
      area += 2 * capSpan(phi, center, d) * Math.cos(phi) * step
    assert.ok(Math.abs(area - expected) < expected * 0.003, lat + '°')
  }
})
test('All six terrain functions are continuous at the meridian and each pole', () => {
  for (let id = 0; id < 6; id++) {
    let field = terrainField(id)
    for (let lat = -90; lat <= 90; lat += 5)
      near(field(...sphereXYZ(-180, lat)), field(...sphereXYZ(180, lat)))
    for (let lat of [90, -90])
      for (let lon = 0; lon < 360; lon += 5)
        near(field(...sphereXYZ(0, lat)), field(...sphereXYZ(lon, lat)))
  }
})

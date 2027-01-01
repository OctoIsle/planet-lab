const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const wrap = (x, m = 1) => ((x % m) + m) % m
const rad = Math.PI / 180
function verticalPitch(d) {
  return d.rows ? (Math.PI * 5 * d.cm) / d.rows : d.pitch
}
function deviceName(d) {
  return d.cm + ' cm · ' + (d.cols ? d.cols + ' × ' + d.rows : 'P' + d.pitch)
}
function geometry(d) {
  const cols = d.cols || Math.round((Math.PI * 10 * d.cm) / d.pitch)
  const rows = d.rows || Math.round((Math.PI * 5 * d.cm) / d.pitch)
  let count = 0
  for (let i = 0; i < rows; i++)
    if (((i + 0.5) * 180) / rows <= 180 - d.cap)
      count += d.equal ? Math.max(1, Math.round(cols * Math.sin((Math.PI * (i + 0.5)) / rows))) : cols
  return { rows, cols, count }
}
// The eye moves independently of the content. This keeps the physical LED grid stationary.
function uvAt(x, y, v, d) {
  if (x * x + y * y > 1) return
  let a = v.eye * rad,
    b = v.lat * rad,
    z = Math.sqrt(1 - x * x - y * y)
  let sy = y * Math.cos(a) + z * Math.sin(a)
  if (sy < -Math.cos(d.cap * rad)) return
  // Stereographic magnification about the centre of the visible disk.
  const k = v.scale,
    den = k * k * (1 + z) + 1 - z
  x *= (2 * k) / den
  y *= (2 * k) / den
  z = (k * k * (1 + z) - 1 + z) / den
  let u = wrap(0.5 + Math.atan2(x, z * Math.cos(b) - y * Math.sin(b)) / (2 * Math.PI) + v.lon / 360)
  return [u, 0.5 - Math.asin(clamp(y * Math.cos(b) + z * Math.sin(b), -1, 1)) / Math.PI]
}
const vertex = `#version 300 es
out vec2 pos;
void main(){
  pos=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(pos,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec4 grid, view, light, device;
uniform vec3 tint;
in vec2 pos;
out vec4 outColor;
const float pi=3.1415926536;
vec3 pitch(vec3 p,float a){
  float co=cos(a),si=sin(a);
  return vec3(p.x,co*p.y+si*p.z,co*p.z-si*p.y);
}
void main(){
  float rr=dot(pos,pos);
  if(rr>1.)discard;
  vec3 p=vec3(pos,sqrt(1.-rr));
  vec3 loc=pitch(p,view.w);
  if(loc.y < grid.w){
    outColor=vec4(vec3(.09,.10,.125)*(.7+.32*p.z),1.);
    return;
  }
  float mask=1., lod=0.;
  vec3 q=p;
  float soft=light.z;
  float resolution=float(textureSize(art,0).x);
  if(device.x>.5){
    float row=(.5-asin(clamp(loc.y,-1.,1.))/pi)*grid.y;
    float angle=(.5-(floor(row)+.5)/grid.y)*pi;
    float n=grid.z>.5?max(1.,round(grid.x*cos(angle))):grid.x;
    float col=(.5+atan(loc.x,loc.z)/(2.*pi))*n;
    float theta=((floor(col)+.5)/n-.5)*2.*pi;
    vec2 offset=fract(vec2(col,row))-.5;
    vec3 samplePoint=vec3(cos(angle)*sin(theta),sin(angle),cos(angle)*cos(theta));
    float dist=length(offset);
    float pitchPx=pi*device.y/(2.*grid.y);
    float aa=min(.22,.6/max(pitchPx,.2));
    float core=1.-smoothstep(light.y*.50-aa,light.y*.50+aa,dist);
    float gap=.09+.88*soft;
    mask=mix(gap,1.14,core);
    mask=mix(1.,mask,smoothstep(.7,2.6,pitchPx*sqrt(p.z)));
    q=normalize(mix(pitch(samplePoint,-view.w),p,.52*soft*soft));
    lod=max(0.,log2(resolution/(min(grid.x,grid.y*2.)*view.z))-.60+soft*1.85);
  }else{
    lod=max(0.,log2(resolution/(pi*device.y*view.z)));
  }
  float k2=view.z*view.z;
  float den=k2*(1.+q.z)+1.-q.z;
  q=vec3(q.xy*2.*view.z/den,(k2*(1.+q.z)-1.+q.z)/den);
  q=pitch(q,view.y);
  vec2 uv=vec2(.5+atan(q.x,q.z)/(2.*pi)+view.x,.5-asin(clamp(q.y,-1.,1.))/pi);
  vec4 tex=textureLod(art,uv,lod);
  vec3 color=mix(vec3(.035,.045,.065),tex.rgb,tex.a);
  float edge=pow(1.-p.z,2.);
  float falloff=.68+.32*smoothstep(0.,.92,p.z)+.085*p.y-.058*p.x;
  color=color*falloff*tint*light.x*mask;
  color+=vec3(.10,.20,.31)*edge*light.x;
  outColor=vec4(color,1.);
}`
const tints = [
  [1, 1, 1],
  [1.12, 0.78, 0.61],
  [0.56, 0.68, 0.96],
]
function createGlobe(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return cpuGlobe(canvas)
  const program = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const uniform = (name) => gl.getUniformLocation(program, name)
  const uniforms = ['grid', 'view', 'light', 'device', 'tint'].map(uniform)
  let previous = -1
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.render = createGlobe(canvas)
    refresh()
  })
  return (art, stamp, v, d, size) => {
    const { cols, rows } = geometry(d)
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size
      gl.viewport(0, 0, size, size)
    }
    if (previous !== stamp) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art)
      gl.generateMipmap(gl.TEXTURE_2D)
      previous = stamp
    }
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform4f(uniforms[0], cols, rows, +d.equal, -Math.cos(d.cap * rad))
    gl.uniform4f(uniforms[1], v.lon / 360, v.lat * rad, v.scale, v.eye * rad)
    gl.uniform4f(uniforms[2], d.bright / 100, d.dot / 100, d.soft / 100, 0)
    gl.uniform4f(uniforms[3], +d.led, size, 0, 0)
    gl.uniform3fv(uniforms[4], tints[d.time])
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
// Canvas fallback for embedded browsers without WebGL 2
function cpuGlobe(canvas) {
  const ctx = canvas.getContext('2d')
  let prev = -1,
    pixels,
    src = surface(1024, 512),
    s = src.getContext('2d', { willReadFrequently: true })
  return (art, stamp, v, d, size) => {
    if (stamp !== prev) {
      s.clearRect(0, 0, 1024, 512)
      s.drawImage(art, 0, 0, 1024, 512)
      pixels = s.getImageData(0, 0, 1024, 512).data
      prev = stamp
    }
    const n = Math.min(560, size),
      a = v.eye * rad,
      { cols, rows } = geometry(d)
    canvas.width = canvas.height = n
    let frame = ctx.createImageData(n, n)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let x = (2 * (i + 0.5)) / n - 1,
          y = 1 - (2 * (j + 0.5)) / n,
          z = Math.sqrt(1 - x * x - y * y),
          idx = 4 * (j * n + i)
        if (!Number.isFinite(z)) continue
        frame.data[idx + 3] = 255
        let k = (0.68 + 0.32 * z + 0.08 * y - 0.06 * x) * d.bright * 0.01
        if (d.led) {
          const lat = Math.asin(y * Math.cos(a) + z * Math.sin(a)),
            row = (0.5 - lat / Math.PI) * rows
          const f = (0.5 - (Math.floor(row) + 0.5) / rows) * Math.PI
          let width = d.equal ? Math.max(1, Math.round(cols * Math.cos(f))) : cols
          let u = (0.5 + Math.atan2(x, z * Math.cos(a) - y * Math.sin(a)) / (2 * Math.PI)) * width
          let angle = ((Math.floor(u) + 0.5) / width - 0.5) * Math.PI * 2
          let l = d.soft / 100
          if (Math.hypot((row % 1) - 0.5, (u % 1) - 0.5) > 0.005 * d.dot) k *= 0.12 + 0.87 * l
          x += (Math.cos(f) * Math.sin(angle) - x) * (1 - l * l)
          y +=
            (Math.sin(f) * Math.cos(a) - Math.cos(f) * Math.cos(angle) * Math.sin(a) - y) * (1 - l * l)
        }
        const uv = uvAt(x, y, v, d)
        if (!uv) continue
        let m = 4 * (((uv[0] * 1024) | 0) + 1024 * Math.min(511, (uv[1] * 512) | 0))
        for (let t = 0; t < 3; t++)
          frame.data[idx + t] = (pixels[m + t] * tints[d.time][t] * k * pixels[m + 3]) / 255
      }
    ctx.putImageData(frame, 0, 0)
  }
}

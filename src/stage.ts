import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildCity, SPOTS, type Place } from './city'
import { animate } from './kit'
import { hospital, kitchen, setClock, studio, type Room } from './rooms'
const { lerp, clamp } = THREE.MathUtils
// hour, sky top, sky bottom, sun colour, sun power, sky fill, lamps
const DAY: [number, string, string, string, number, number, number][] = [[6, '#5a4bd0', '#ff9f86', '#ffc59a', 2.2, .55, 1], [9, '#6f8bff', '#cfd8ff', '#fff0d2', 3.2, .8, .3], [13, '#5fa0ff', '#d8ecff', '#ffffff', 3.4, .9, .15], [17, '#6a4fe0', '#ff9d7a', '#ffb676', 3, .65, .8], [19, '#2b1478', '#b04fd8', '#ffb48a', 2.1, .5, 1.25], [23, '#130a3d', '#4a2ab0', '#a9b0ff', 1.5, .42, 1.5], [30, '#5a4bd0', '#ff9f86', '#ffc59a', 2.2, .55, 1]]
export class Stage {
  R: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, .1, 200); sun = new THREE.DirectionalLight('#fff', 3); fill = new THREE.HemisphereLight('#cfd8ff', '#7a4fd0', .8); rim = new THREE.DirectionalLight('#b58cff', .9)
  city = buildCity(); rooms: Partial<Record<Place, Room>> = {}; room: Room | null = null; place: Place | null = null; focus: Place | null = null; hour = 19; toHour = 19; az = 0; toAz = 0; mx = 0; my = 0; pos = new THREE.Vector3(...(innerWidth < 860 ? [26, 36, 58] : [11.4, 17.4, 24]) as [number, number, number]); look = new THREE.Vector3(0, .6, 0); shift = 0; panel = 0; raf = 0; onPick: (p: Place) => void = () => { /* set by the app */ }; pins: (p: Record<Place, [number, number]>) => void = () => { /* set by the app */ }; hop = 0; dead = false
  constructor(public canvas: HTMLCanvasElement) {
    this.R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.R.toneMapping = THREE.NeutralToneMapping; this.R.toneMappingExposure = 1.02; this.R.shadowMap.enabled = true; this.R.shadowMap.type = THREE.PCFSoftShadowMap
    const pm = new THREE.PMREMGenerator(this.R); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .38
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 60 }); s.shadow.bias = -.0004; s.shadow.normalBias = .03; s.shadow.radius = 5; this.rim.position.set(9, 7, -12); this.scene.add(s, this.fill, this.rim, this.city.root)
    let down: [number, number] | null = null; const xy = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) }
    canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] }); addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; if (down) { this.toAz += (e.clientX - down[0]) * -.004; this.toAz = clamp(this.toAz, -.75, .75); down[0] = e.clientX } }); addEventListener('pointerup', () => { down = null })
    canvas.addEventListener('click', e => { if (this.room) return; const ray = new THREE.Raycaster(); ray.setFromCamera(xy(e as PointerEvent), this.cam); const h = ray.intersectObjects(Object.values(this.city.places), true)[0]; let o: THREE.Object3D | null = h?.object ?? null; while (o && !o.userData.place) o = o.parent; if (o) this.onPick(o.userData.place) })
    this.size(); addEventListener('resize', this.size); let last = performance.now(); const loop = (now: number) => { if (this.dead) return; const dt = Math.min(.05, (now - last) / 1000); last = now; this.tick(dt, now / 1000); this.raf = requestAnimationFrame(loop) }; this.raf = requestAnimationFrame(loop)
  }
  size = () => { this.R.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix() }
  stop() { this.dead = true; cancelAnimationFrame(this.raf); removeEventListener('resize', this.size); this.R.dispose() }
  enter(p: Place) { this.place = p; this.rooms[p] = p === 'hospital' ? hospital() : p === 'studio' ? studio() : kitchen(); if (this.room) this.scene.remove(this.room.root); this.room = this.rooms[p]!; this.scene.add(this.room.root); this.city.root.visible = false; this.toAz = this.az = 0; this.pos.set(3, 9, 15) }
  /** A picture of the room for the card people share. */
  snap(w: number, h: number) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; if (!this.room) return c
    const cam = new THREE.PerspectiveCamera(28, w / h, .1, 200), d = 17.2 * Math.max(1, 1.72 / cam.aspect); cam.position.set(d * .52, d * .5, d * .82); cam.lookAt(0, .7, 0)
    const pr = this.R.getPixelRatio(); this.R.setPixelRatio(1); this.R.setSize(w, h, false); this.R.render(this.scene, cam); c.getContext('2d')!.drawImage(this.R.domElement, 0, 0); this.R.setPixelRatio(pr); this.size(); this.R.render(this.scene, this.cam); return c
  }
  leave() { if (this.room) this.scene.remove(this.room.root); this.room = null; this.city.root.visible = true; this.toHour = 19; this.pos.set(6, 9, 16) }
  tick(dt: number, t: number) {
    const narrow = innerWidth < 860; this.az += (this.toAz - this.az) * (1 - Math.exp(-dt * 6)); this.hour += (this.toHour - this.hour) * (1 - Math.exp(-dt * 1.6)); let i = 0; const h = this.hour < 6 ? this.hour + 24 : this.hour; while (i < DAY.length - 2 && h > DAY[i + 1][0]) i++
    const a = DAY[i], b = DAY[i + 1], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), c = (n: 1 | 2 | 3) => new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k); const st = document.documentElement.style; st.setProperty('--sky', '#' + c(1).getHexString()); st.setProperty('--low', '#' + c(2).getHexString())
    this.sun.color.copy(c(3)); this.sun.intensity = lerp(a[4], b[4], k); this.fill.intensity = lerp(a[5], b[5], k) * (this.room ? 1.5 : 1.25); const sa = (h - 6) / 13 * Math.PI, sx = -Math.cos(clamp(sa, .35, 2.7)); this.sun.position.set(sx * 13, 13, 10)
    const w = new THREE.Vector3(), l = new THREE.Vector3()
    if (this.room) { setClock(this.room.hour, this.hour); this.room.people.forEach(p => animate(p, dt)); this.room.tick(dt, t); const d = narrow ? 33 : 17.2 * Math.max(1, 1.72 / this.cam.aspect); w.set(d * .52, d * .5, d * .82); l.set(0, narrow ? -.6 : .9, 0) }
    else { this.city.people.forEach((p, n) => { animate(p, dt); if (p.userData.act === 'walk') { const v = n % 2 ? -.55 : .55; p.position.x += v * dt; p.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; if (p.position.x > 9.6) p.position.x = -9.6; if (p.position.x < -9.6) p.position.x = 9.6 } }); for (const q of this.city.cars) { q.x += q.v * dt; if (q.x > 10.6) q.x = -10.6; if (q.x < -10.6) q.x = 10.6; q.g.position.x = q.x; q.g.visible = Math.abs(q.x) < 9.6 } this.city.spin.forEach(s => { s.rotation.y = Math.sin(t * .7) * .5 })
      for (const [id, g] of Object.entries(this.city.places)) { const on = this.focus === id; g.position.y += ((on ? .28 + Math.sin(t * 3) * .05 : 0) - g.position.y) * (1 - Math.exp(-dt * 9)); g.scale.setScalar(g.scale.x + ((on ? 1.05 : 1) - g.scale.x) * (1 - Math.exp(-dt * 9))) }
      const f = this.focus && SPOTS[this.focus]; const d = narrow ? (this.focus ? 47 : 88) : 36 * (this.focus ? 1 : Math.max(1, 1.95 / this.cam.aspect)); if (f) { const z = narrow ? .56 : .6; w.set(f.x * .75 + d * .34 * z, d * .42 * z + 1, f.z * .6 + d * .72 * z); l.set(f.x, narrow ? -.4 : 1.4, f.z) } else { w.set(d * .36, d * .44, d * .72); l.set(0, narrow ? 1.6 : 1.1, narrow ? 0 : .3) } }
    const az = this.az + this.mx * .05, r = Math.hypot(w.x - l.x, w.z - l.z), th = Math.atan2(w.x - l.x, w.z - l.z) + az; w.set(l.x + Math.sin(th) * r, w.y - this.my * .4, l.z + Math.cos(th) * r); const e = 1 - Math.exp(-dt * 3.2); this.pos.lerp(w, e); this.look.lerp(l, e); this.cam.position.copy(this.pos); this.cam.lookAt(this.look)
    this.shift += (this.panel - this.shift) * e; if (!narrow) this.cam.setViewOffset(innerWidth, innerHeight, this.shift * innerWidth, 0, innerWidth, innerHeight); else this.cam.setViewOffset(innerWidth, innerHeight, 0, (this.room ? .27 : this.focus ? .19 : -.12) * innerHeight, innerWidth, innerHeight)
    this.R.render(this.scene, this.cam)
    if (!this.room) { const v = new THREE.Vector3(), o = {} as Record<Place, [number, number]>; for (const [id, s] of Object.entries(SPOTS) as [Place, typeof SPOTS['news']][]) { v.set(s.x, s.top, s.z).project(this.cam); const x = (v.x * .5 + .5) * innerWidth; o[id] = [narrow && !this.focus ? clamp(x, 48, innerWidth - 48) : x, (.5 - v.y * .5) * innerHeight] } if (narrow && !this.focus) o.hospital[0] = Math.max(48, Math.min(o.hospital[0], o.studio[0] - 128)); this.pins(o) }
  }
}

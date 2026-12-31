import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const cube = new T.BoxGeometry()
const sphere = new T.SphereGeometry(1, 12, 8)
const shapes = new Map<string, T.BufferGeometry>()
const finishes = new Map<string, T.MeshStandardMaterial>()
const axis = new T.Vector3(0, 1, 0)
const v = new T.Vector3()

// Bias only the printed faces a few depth units toward the viewer. At the far
// end of the platform their physical gap to the casing can be smaller than one depth step.
export const signFaceDepth = { polygonOffset: true, polygonOffsetUnits: -4 }

export function box(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number,
                    width: number, height: number, depth: number, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(cube, mat)
  m.position.set(x,y,z)
  m.scale.set(width,height,depth)
  m.rotation.set(rx,ry,rz)
  parent.add(m)
  return m
}

export function slab(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number,
                     w: number, h: number, d: number, radius: number, rx = 0, ry = 0, rz = 0) {
  const key = [w,h,d,radius].join('/')
  if (!shapes.has(key)) shapes.set(key, new RoundedBoxGeometry(w,h,d,1,radius))
  const m = new T.Mesh(shapes.get(key)!, mat)
  m.position.set(x,y,z)
  m.rotation.set(rx,ry,rz)
  parent.add(m)
  return m
}

export function rod(parent: T.Object3D, mat: T.Material, x1: number, y1: number, z1: number,
                    x2: number, y2: number, z2: number, radius: number, sides = 8) {
  const key = 'r'+sides
  if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(1,1,1,sides))
  const m = new T.Mesh(shapes.get(key)!, mat)
  v.set(x2-x1,y2-y1,z2-z1)
  m.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2)
  m.scale.set(radius,v.length(),radius)
  m.quaternion.setFromUnitVectors(axis,v.normalize())
  parent.add(m)
  return m
}

// A flat bar in a plane across the platform, for arches and trusses.
export function strut(parent: T.Object3D, mat: T.Material, x1: number, y1: number, x2: number, y2: number,
                      z: number, height: number, depth: number) {
  return box(parent,mat,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1)+height*.4,height,depth,0,0,Math.atan2(y2-y1,x2-x1))
}

// A flat panel with an arbitrary outline, given as [z, y] and standing on a
// plane of constant x, or as [x, y] at a constant z.
export function panel(parent: T.Object3D, mat: T.Material, outline: number[][], at: number, thickness: number, plane: 'x'|'z') {
  const shape = new T.Shape(outline.map(([a,b])=>new T.Vector2(plane==='x'?-a:a,b)))
  const m = new T.Mesh(new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false}),mat)
  if(plane==='x'){
    m.rotation.y=Math.PI/2
    m.position.x=at-thickness/2
  }else m.position.z=at-thickness/2
  parent.add(m)
  return m
}

export function ball(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number,
                     rx: number, ry: number, rz: number) {
  const m = new T.Mesh(sphere, mat)
  m.position.set(x,y,z)
  m.scale.set(rx,ry,rz)
  parent.add(m)
  return m
}

export function paint(color: T.ColorRepresentation, roughness=.65, metalness=.1, emissiveIntensity=0) {
  const k = [new T.Color(color).getHex(),roughness,metalness,emissiveIntensity].join('/')
  if (!finishes.has(k)) {
    finishes.set(k, new T.MeshStandardMaterial({
      color, roughness, metalness, emissive: color, emissiveIntensity
    }))
  }
  return finishes.get(k)!
}

export function label(width: number, height: number, draw: (ctx: CanvasRenderingContext2D)=>void, glow=0) {
  const canvas = document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return new T.MeshStandardMaterial({
    map, emissiveMap: glow ? map : null, emissive:0xffffff, emissiveIntensity:glow, roughness:.53
  })
}

// Both platforms are assembled by the same code. Share their printed
// textures and scanned surfaces so they also share draw calls and memory.
const shared = new Map<string, unknown>()
export function once<A>(key: string, make: () => A): A {
  if (!shared.has(key)) shared.set(key, make())
  return shared.get(key) as A
}

export const obstacles: {x: number,z: number,w: number,d: number,height:number}[] = []

// Furniture on the platforms of the line overhead, in world coordinates.
export const upperObstacles: typeof obstacles = []

// Whatever stands in the flooded tracks in 2126, in world coordinates. The
// height is that of the top, measured from the platforms.
export const sunken: typeof obstacles = []

export function block(x: number, z: number, width: number, depth: number,height=4) {
  obstacles.push({x,z,w:width/2,d:depth/2,height})
}

export function random(seed: number) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296)
}

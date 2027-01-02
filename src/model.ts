import * as T from 'three'
import { buildCanopy } from './canopy'
import { buildClimb, ruinClimb } from './climb'
import { buildMezzanines, ruinMezzanines } from './mezzanine'
import { buildFacilities, ruinFacilities } from './facilities'
import { buildDeck } from './deck'
import { buildStation } from './station'
import { buildPortals, buildRails } from './rails'
import { buildCity } from './city'
import { batchScene } from './batch'
import { afterCity } from './afterCity'
import { afterStation } from './afterStation'
import { afterRails } from './afterRails'
import { damageRoof } from './roofDecay'
import { reclaim } from './overgrowth'
import { ruinOverpass } from './overpass'
import { bend, islands } from './layout'
import { obstacles, sunken } from './parts'
import { yieldPage } from './startup'
import { buildUnderpass } from './underpass'

export async function buildModel() {
  const raw=new T.Group()
  for(const island of islands){
    await yieldPage()
    const root=new T.Group()
    root.name='platform'
    root.userData.curved=true
    root.position.x=island.x
    raw.add(root)
    const first=obstacles.length
    buildDeck(root,island)
    buildCanopy(root,island)
    buildClimb(root,island)
    await buildMezzanines(root,island)
    buildFacilities(root,island)
    await yieldPage()
    buildRails(root,island)
    await yieldPage()
    await buildStation(root,island)
    // Furniture is placed around the centre line of its own platform, which is
    // still straight here.
    for(const o of obstacles.slice(first))o.x=bend(o.x+island.x,o.z)
  }
  buildUnderpass(raw)
  buildPortals(raw)
  await yieldPage()
  await buildCity(raw)
  return raw
}

// Freeze the present geometry first. The ruined version can then break and
// reposition whole assemblies while retaining exactly the same walking space.
export async function futureModel(raw:T.Group) {
  const platforms=raw.children.filter(o=>o.name==='platform') as T.Group[]
  // The stairs down have filled with water and are walled off at the slab.
  for(const o of raw.children)if(o.name==='subway')o.visible=false
  for(const [i,island] of islands.entries()){
    const root=platforms[i]
    for(const o of root.children){
      if(o.name==='subway')o.visible=false
      if(o.name==='sealed')o.visible=true
    }
    damageRoof(root,island)
    ruinClimb(root,island)
    ruinMezzanines(root,island)
    ruinFacilities(root,island)
    afterStation(root,island)
    await yieldPage()
    afterRails(root,island)
    await yieldPage()
  }
  ruinOverpass(raw)
  afterCity(raw)
  await yieldPage()
  for(const [i,island] of islands.entries()){
    await reclaim(platforms[i],island)
    await yieldPage()
  }
  for(const o of sunken)o.x=bend(o.x,o.z)
  const materials=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>()
  raw.traverse(o=>{
    if(!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const source=o.material
    if(!materials.has(source)) {
      const m=source.clone()
      if(!m.userData.organic) {
        if(source.emissiveIntensity>1.8 && source.emissiveMap) m.color.multiplyScalar(.038)
        if(source.emissiveIntensity>1 && !source.map) m.color.setHex(0x8e8b79)
        m.emissiveIntensity=0
        m.emissiveMap=null
      }
      materials.set(source,m)
    }
    o.material=materials.get(source)!
  })
  return batchScene(raw)
}

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import './Product3DViewer.css'

type Props = { category:string; name:string; color?:string; modelUrl?:string }
type Environment = 'Coast'|'Forest'|'Alpine'|'Rooftop'|'Desert'
const environments:Environment[]=['Coast','Forest','Alpine','Rooftop','Desert']

function productModel(category:string,name:string,color:string) {
 const root=new THREE.Group()
 const body=new THREE.MeshStandardMaterial({color,metalness:.24,roughness:.36})
 const leather=new THREE.MeshStandardMaterial({color,metalness:.08,roughness:.72})
 const metal=new THREE.MeshStandardMaterial({color:'#c9a66b',metalness:.86,roughness:.2})
 const dark=new THREE.MeshStandardMaterial({color:'#20242c',metalness:.5,roughness:.3})
 const glass=new THREE.MeshPhysicalMaterial({color:'#d8e1e8',metalness:.12,roughness:.08,transparent:true,opacity:.42,clearcoat:1})
 const white=new THREE.MeshStandardMaterial({color:'#f4f1eb',roughness:.6})
 const add=(g:THREE.BufferGeometry,m:THREE.Material,p:[number,number,number]=[0,0,0],r:[number,number,number]=[0,0,0])=>{const o=new THREE.Mesh(g,m);o.position.set(...p);o.rotation.set(...r);o.castShadow=true;o.receiveShadow=true;root.add(o);return o}
 const box=(w:number,h:number,d:number,m:THREE.Material,p:[number,number,number],radius=.06)=>add(new RoundedBoxGeometry(w,h,d,4,Math.min(radius,w/4,h/4,d/4)),m,p)
 const cyl=(radius:number,height:number,m:THREE.Material,p:[number,number,number],segments=48)=>add(new THREE.CylinderGeometry(radius,radius,height,segments),m,p,[Math.PI/2,0,0])
 const tube=(points:THREE.Vector3[],radius:number,m:THREE.Material)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,radius,10,false),m)
 const torus=(major:number,tubeRadius:number,m:THREE.Material,p:[number,number,number],arc=Math.PI*2)=>add(new THREE.TorusGeometry(major,tubeRadius,16,72,arc),m,p)
 const k=(category+' '+name).toLowerCase()
 if(/watch|timepiece/.test(k)){
  box(.42,1.12,.13,leather,[0,0,0],.09)
  box(.34,.48,.12,metal,[0,.79,0],.08);box(.34,.48,.12,metal,[0,-.79,0],.08)
  cyl(.53,.18,dark,[0,0,.08]);torus(.49,.035,metal,[0,0,.18])
  add(new THREE.CircleGeometry(.43,64),white,[0,0,.176])
  for(let i=0;i<12;i++){const a=i*Math.PI/6;add(new THREE.BoxGeometry(.025,.09,.012),metal,[Math.sin(a)*.34,Math.cos(a)*.34,.195],[0,0,-a])}
  add(new THREE.BoxGeometry(.025,.27,.018),dark,[0,.11,.205],[0,0,-.12])
  add(new THREE.BoxGeometry(.018,.2,.02),metal,[.07,-.02,.21],[0,0,.9])
  cyl(.045,.04,metal,[0,0,.23],24)
 } else if(/footwear|shoe|sneaker|boot|loafer|sandal/.test(k)){
  const shape=new THREE.Shape();shape.moveTo(-.92,-.18);shape.quadraticCurveTo(-.7,-.28,-.48,-.23);shape.lineTo(.58,-.18);shape.quadraticCurveTo(.94,-.14,.92,.08);shape.quadraticCurveTo(.83,.22,.48,.22);shape.lineTo(-.65,.2);shape.quadraticCurveTo(-.98,.12,-.92,-.18)
  const sole=new THREE.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045});add(sole,white,[0,-.3,-.14])
  add(new THREE.SphereGeometry(.5,40,28),leather,[-.12,.02,0],[0,0,0]).scale.set(1.6,.58,.53)
  add(new THREE.SphereGeometry(.34,32,24),body,[.52,.02,0]).scale.set(1.12,.48,.56)
  for(let i=0;i<5;i++){const x=-.38+i*.17;tube([new THREE.Vector3(x,.27,-.13),new THREE.Vector3(x+.16,.34,0),new THREE.Vector3(x,.27,.13)],.018,white)}
  box(.28,.07,.42,metal,[-.58,.14,0],.025)
 } else if(/headphone|earbud|audio/.test(k)){
  const band=new THREE.TorusGeometry(.72,.105,20,80,Math.PI);add(band,dark,[0,.15,0],[0,0,Math.PI])
  for(const x of [-.73,.73]){box(.42,.62,.28,body,[x,-.22,0],.14);box(.34,.52,.12,dark,[x,-.22,.17],.14);add(new THREE.CircleGeometry(.12,32),metal,[x,-.22,.24])}
  tube([new THREE.Vector3(-.46,.78,0),new THREE.Vector3(0,.88,0),new THREE.Vector3(.46,.78,0)],.07,leather)
 } else if(/handbag|bag|tote|backpack|luggage|wallet/.test(k)){
  box(1.15,.95,.48,leather,[0,-.05,0],.17)
  const handle=new THREE.TorusGeometry(.37,.055,16,64,Math.PI);add(handle,metal,[0,.54,0],[0,0,Math.PI])
  box(.82,.06,.035,metal,[0,.25,.25],.015)
  box(.14,.24,.045,metal,[.36,-.05,.26],.025)
  if(/backpack|luggage/.test(k)){box(.78,.35,.12,body,[0,-.48,.27],.08);for(const x of [-.42,.42])box(.1,.8,.1,dark,[x,-.12,-.25])}
 } else if(/phone|smartphone|tablet/.test(k)){
  box(.9,1.65,.12,metal,[0,0,0],.12);box(.84,1.57,.045,dark,[0,0,.07],.1);box(.77,1.43,.018,body,[0,0,.1],.06)
  add(new THREE.CircleGeometry(.045,24),dark,[-.27,.67,.12]);add(new THREE.CircleGeometry(.035,24),metal,[-.27,.67,.135])
  add(new THREE.CircleGeometry(.035,24),dark,[.27,.67,.12])
 } else if(/laptop|notebook|computer/.test(k)){
  box(1.7,.09,1.1,metal,[0,-.42,0],.06);box(1.62,1.05,.075,dark,[0,.12,-.49],.06);box(1.48,.88,.018,body,[0,.13,-.44],.035)
  box(.55,.018,.3,metal,[0,-.35,.12],.025)
 } else if(/camera/.test(k)){
  box(1.25,.78,.52,body,[0,0,0],.13);box(.48,.18,.28,dark,[-.25,.47,-.03],.05)
  cyl(.43,.34,dark,[0,.02,.36]);torus(.34,.055,metal,[0,.02,.56]);add(new THREE.CircleGeometry(.29,48),glass,[0,.02,.55])
  add(new THREE.CircleGeometry(.11,32),dark,[0,.02,.565])
 } else if(/furniture|sofa|chair|desk|table/.test(k)){
  if(/sofa/.test(k)){box(1.8,.45,.8,leather,[0,-.1,0],.14);box(1.8,.8,.22,body,[0,.42,-.3],.1);for(const x of [-.78,.78])box(.22,.55,.8,body,[x,.12,0],.08)}
  else if(/table|desk/.test(k)){box(1.65,.14,1.05,body,[0,.45,0],.08);for(const x of [-.68,.68])for(const z of [-.4,.4])box(.1,.9,.1,metal,[x,-.03,z],.025)}
  else{box(1.15,.18,.95,leather,[0,.05,0],.1);box(1.15,.8,.16,body,[0,.52,-.38],.08);for(const x of [-.48,.48])for(const z of [-.34,.34])box(.09,.58,.09,metal,[x,-.3,z],.025)}
 } else if(/lighting|lamp/.test(k)){
  cyl(.46,.14,metal,[0,-.68,0]);cyl(.055,1.0,metal,[0,-.12,0]);add(new THREE.ConeGeometry(.5,.62,48,1,true),body,[0,.62,0]);add(new THREE.SphereGeometry(.18,24,16),white,[0,.29,0])
 } else if(/fashion|shirt|jacket|dress|garment|coat|apparel|clothing|overshirt/.test(k)){
  const torso=new THREE.Shape();torso.moveTo(-.42,.68);torso.lineTo(-.72,.5);torso.lineTo(-.55,.12);torso.lineTo(-.48,.2);torso.lineTo(-.42,-.68);torso.lineTo(.42,-.68);torso.lineTo(.48,.2);torso.lineTo(.55,.12);torso.lineTo(.72,.5);torso.lineTo(.42,.68);torso.lineTo(.22,.48);torso.lineTo(-.22,.48);torso.closePath()
  add(new THREE.ExtrudeGeometry(torso,{depth:.16,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035}),leather,[0,0,-.08])
  box(.13,.22,.19,metal,[0,.62,0],.04)
  for(let i=0;i<5;i++)add(new THREE.SphereGeometry(.025,12,8),metal,[0,.32-i*.18,.105])
  box(.11,.76,.15,body,[-.6,.05,0],.05);box(.11,.76,.15,body,[.6,.05,0],.05)
  if(/dress/.test(k))add(new THREE.ConeGeometry(.72,.85,4),leather,[0,-.95,0],[0,Math.PI/4,0])
 } else if(/sunglasses|eyewear|glasses/.test(k)){
  for(const x of [-.42,.42]){torus(.31,.045,metal,[x,0,0]);add(new THREE.CircleGeometry(.25,32),glass,[x,0,.01])}
  tube([new THREE.Vector3(-.1,.04,0),new THREE.Vector3(0,.11,0),new THREE.Vector3(.1,.04,0)],.04,metal)
  for(const x of [-.75,.75])tube([new THREE.Vector3(x,0,0),new THREE.Vector3(x*1.2,-.04,-.65)],.035,dark)
 } else if(/speaker/.test(k)){
  box(.9,1.25,.55,leather,[0,0,0],.15);for(const y of [-.3,.25]){add(new THREE.CircleGeometry(y<0?.19:.27,48),dark,[0,y,.29]);torus(y<0?.19:.27,.025,metal,[0,y,.3])}
 } else if(/jewellery|jewelry|ring|watch/.test(k)){
  torus(.42,.09,metal,[0,0,0]);add(new THREE.OctahedronGeometry(.2,1),body,[0,.42,0])
 } else if(/fragrance|beauty|skincare|bottle|groceries|cleaning/.test(k)){
  cyl(.34,.95,glass,[0,-.05,0]);add(new THREE.CylinderGeometry(.23,.34,.18,40),body,[0,.5,0]);cyl(.13,.28,metal,[0,.72,0])
 } else {
  box(.95,1.05,.62,body,[0,0,0],.12);box(.58,.12,.06,metal,[0,.58,.34],.025)
 }
 return root
}

function tree(x:number,z:number,scale:number=1) {
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale)
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.16,1.2,8),new THREE.MeshStandardMaterial({color:'#72513b'}));trunk.position.y=.0;trunk.castShadow=true;g.add(trunk)
 for(let i=0;i<3;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.62-i*.11,1.15,9),new THREE.MeshStandardMaterial({color:i%2?'#385c49':'#496d53',roughness:1}));leaf.position.y=.65+i*.42;leaf.castShadow=true;g.add(leaf)}
 return g
}
function makeEnvironment(scene:THREE.Scene,kind:Environment,ground:THREE.MeshStandardMaterial) {
 const groundMesh=new THREE.Mesh(new THREE.PlaneGeometry(180,180,1,1),ground);groundMesh.rotation.x=-Math.PI/2;groundMesh.position.y=-1.38;groundMesh.receiveShadow=true;scene.add(groundMesh)
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,position:[number,number,number],rotation:[number,number,number]=[0,0,0])=>{const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.rotation.set(...rotation);m.receiveShadow=true;m.castShadow=true;scene.add(m);return m}
 const stone=new THREE.MeshStandardMaterial({color:'#aaa69c',roughness:.9}),leaf=new THREE.MeshStandardMaterial({color:'#3e684f',roughness:1}),water=new THREE.MeshStandardMaterial({color:'#477e91',roughness:.24,metalness:.18}),snow=new THREE.MeshStandardMaterial({color:'#e6e9e6',roughness:.95}),sand=new THREE.MeshStandardMaterial({color:'#c5a77c',roughness:1})
 if(kind==='Forest'){
  for(let i=0;i<28;i++){const x=((i*37)%19)-9,z=-4-((i*23)%17);if(Math.abs(x)<2.4&&z>-11)continue;scene.add(tree(x,z,.75+(i%4)*.16))}
  for(let i=0;i<12;i++)add(new THREE.IcosahedronGeometry(.25+(i%3)*.12,0),stone,[((i*17)%15)-7,-1.15,-3-(i%8)*1.7])
 }else if(kind==='Coast'){
  add(new THREE.PlaneGeometry(180,45),water,[0,-1.34,-22],[-Math.PI/2,0,0])
  for(let i=0;i<8;i++){const wave=add(new THREE.TorusGeometry(3+i*.8,.012,5,80),new THREE.MeshBasicMaterial({color:'#d9e5e1',transparent:true,opacity:.24}),[-7+i*2,-1.29,-8-i*.4],[-Math.PI/2,0,0]);wave.scale.set(1,.35,1)}
  for(const x of [-8,-6,7,9]){add(new THREE.CylinderGeometry(.07,.14,2.7,8),new THREE.MeshStandardMaterial({color:'#7d5b40'}),[x,.1,-6],[0,0,x<0?-.2:.2]);for(let j=0;j<6;j++){const a=j*Math.PI/3;add(new THREE.ConeGeometry(.16,1.7,6),leaf,[x+Math.sin(a)*.55,1.3,-6+Math.cos(a)*.55],[0,0,a])}}
  for(let i=0;i<10;i++)add(new THREE.DodecahedronGeometry(.25+(i%3)*.12,0),stone,[((i*19)%17)-8,-1.17,-2-(i%5)*1.5])
 }else if(kind==='Alpine'){
  for(let i=0;i<12;i++){const x=((i*31)%22)-11,z=-10-(i%4)*5,h=5+(i%4)*1.8;add(new THREE.ConeGeometry(h*.48,h,7),stone,[x,-1.38+h/2,z]);add(new THREE.ConeGeometry(h*.2,h*.35,7),snow,[x,-1.38+h*.84,z])}
  for(let i=0;i<9;i++)scene.add(tree(((i*29)%18)-9,-3-(i%5)*2,.55+(i%3)*.12))
 }else if(kind==='Rooftop'){
  const concrete=new THREE.MeshStandardMaterial({color:'#777b7b',roughness:.88})
  for(let i=0;i<17;i++){const x=((i*13)%28)-14,z=-12-(i%4)*5,h=2.5+(i*7%8);add(new THREE.BoxGeometry(2.2,h,2.2),concrete,[x,-1.38+h/2,z]);for(let w=0;w<4;w++)add(new THREE.BoxGeometry(.16,.24,.035),new THREE.MeshStandardMaterial({color:'#d2c5a4',emissive:'#8b7550',emissiveIntensity:.2}),[x-0.7+(w%2)*1.2,-1.1+(Math.floor(w/2))*.65,z+1.12])}
  for(const x of [-5.5,5.5])add(new THREE.BoxGeometry(.12,.85,12),metalMaterial(),[x,-.95,-3])
 }else{
  const duneMat=new THREE.MeshStandardMaterial({color:'#c5a477',roughness:1,side:THREE.DoubleSide})
  const geo=new THREE.PlaneGeometry(180,90,80,40);const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,Math.sin(x*.09+y*.11)*.9+Math.sin(x*.035-y*.07)*1.4)}
  geo.computeVertexNormals();add(geo,duneMat,[0,-1.2,-24],[-Math.PI/2,0,0])
  for(const x of [-7,-5,6,8]){add(new THREE.CylinderGeometry(.12,.17,1.5,8),leaf,[x,-.5,-7]);for(const y of [-.2,.25])add(new THREE.CylinderGeometry(.09,.12,.8,8),leaf,[x+(x<0?.35:-.35),y,-7],[0,0,x<0?.8:-.8])}
  for(let i=0;i<8;i++)add(new THREE.DodecahedronGeometry(.2+(i%3)*.1,0),stone,[((i*21)%16)-8,-1.12,-3-(i%5)*1.7])
 }
}
function metalMaterial(){return new THREE.MeshStandardMaterial({color:'#b9b5ab',metalness:.65,roughness:.4})}

export default function Product3DViewer({category,name,color='#c9a66b',modelUrl}:Props){
 const host=useRef<HTMLDivElement>(null),sceneRef=useRef<{renderer:THREE.WebGLRenderer;controls:OrbitControls;camera:THREE.PerspectiveCamera;scene:THREE.Scene;model:THREE.Group}|null>(null)
 const [ready,setReady]=useState(false),[lighting,setLighting]=useState(true),[full,setFull]=useState(false),[autoRotate,setAutoRotate]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches),[environment,setEnvironment]=useState<Environment>('Coast'),[hotspot,setHotspot]=useState(''),[modelStatus,setModelStatus]=useState('')
 useEffect(()=>{
  const el=host.current;if(!el)return;let frame=0;let disposed=false
  const scene=new THREE.Scene();const sky=environment==='Forest'?'#aabeb0':environment==='Alpine'?'#b9c7d3':environment==='Rooftop'?'#c6c5c0':environment==='Desert'?'#d8b88e':'#a9c5ce'
  scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,18,58)
  const camera=new THREE.PerspectiveCamera(36,1,.1,150);camera.position.set(4,2.5,5.8)
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch{setModelStatus('WebGL is unavailable · use the image gallery or another device');return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement)
  scene.add(new THREE.HemisphereLight(0xf3f0e9,0x65716a,lighting?1.65:.5))
  const sun=new THREE.DirectionalLight(0xffe6c2,lighting?3.2:.7);sun.position.set(-4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;scene.add(sun)
  const fill=new THREE.DirectionalLight(0xd5e4ff,.8);fill.position.set(5,3,-4);scene.add(fill)
  const groundColor=environment==='Coast'?'#c7b28f':environment==='Forest'?'#52664c':environment==='Alpine'?'#8c9699':environment==='Rooftop'?'#777b7b':'#c5a477'
  makeEnvironment(scene,environment,new THREE.MeshStandardMaterial({color:groundColor,roughness:1}))
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.55,.22,96),new THREE.MeshStandardMaterial({color:'#e5e0d6',metalness:.28,roughness:.32}));plinth.position.y=-1.22;plinth.receiveShadow=true;plinth.castShadow=true;scene.add(plinth)
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1.43,.025,12,96),new THREE.MeshStandardMaterial({color:'#c9a66b',metalness:.85,roughness:.22}));rim.rotation.x=Math.PI/2;rim.position.y=-1.1;scene.add(rim)
  const model=productModel(category,name,color);scene.add(model)
  setModelStatus(modelUrl?'Loading supplied 3D asset…':'Illustrative geometry · no exact SKU model supplied')
  if(modelUrl){const loader=new GLTFLoader();loader.load(modelUrl,gltf=>{if(disposed){gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const material=o.material;if(Array.isArray(material))material.forEach(m=>m.dispose());else material.dispose()}});return}const imported=gltf.scene;const bounds=new THREE.Box3().setFromObject(imported);const size=bounds.getSize(new THREE.Vector3());const center=bounds.getCenter(new THREE.Vector3());const largest=Math.max(size.x,size.y,size.z);if(largest>0){imported.scale.setScalar(2.1/largest);imported.position.sub(center.multiplyScalar(2.1/largest))}scene.remove(model);model.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});scene.add(imported);setModelStatus('Supplied GLB / glTF model loaded')},undefined,()=>{if(!disposed)setModelStatus('3D asset could not load · illustrative model retained')})}
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.055;controls.minDistance=3.1;controls.maxDistance=12;controls.maxPolarAngle=Math.PI*.82;controls.target.set(0,0,0);controls.autoRotate=autoRotate;controls.autoRotateSpeed=1.1
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  resize();const observer=new ResizeObserver(resize);observer.observe(el)
  const animate=()=>{if(disposed)return;frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)};animate()
  sceneRef.current={renderer,controls,camera,scene,model};setReady(true)
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose();renderer.domElement.remove();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});sceneRef.current=null}
 },[category,name,color,environment,modelUrl])
 useEffect(()=>{const current=sceneRef.current;if(!current)return;current.controls.autoRotate=autoRotate;current.scene.children.forEach(o=>{if(o instanceof THREE.HemisphereLight)o.intensity=lighting?1.65:.5;if(o instanceof THREE.DirectionalLight)o.intensity=o.position.x<0?(lighting?3.2:.7):(lighting?.8:.25)})},[autoRotate,lighting])
 const reset=()=>{const s=sceneRef.current;if(!s)return;s.camera.position.set(4,2.5,5.8);s.controls.target.set(0,0,0);s.controls.update()}
 useEffect(()=>{const sync=()=>setFull(Boolean(document.fullscreenElement&&host.current?.contains(document.fullscreenElement)));document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync)},[])
 const fullscreen=()=>{const el=host.current;if(!el)return;if(!document.fullscreenElement)el.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.().catch(()=>{})}
 return <section className="velmora-spatial" aria-label="Interactive outdoor product showroom">
  <div className="spatial-heading"><div><span className="spatial-kicker">VELMORA / SPATIAL SHOWROOM</span><h3>Take the object <em>outside.</em></h3><p>Explore the product in five real-time, navigable 3D environments.</p></div><span className="spatial-live"><i/> REAL-TIME WEBGL</span></div>
  <div className="spatial-environments" role="group" aria-label="Choose outdoor environment">{environments.map(e=><button type="button" key={e} className={environment===e?'active':''} onClick={()=>setEnvironment(e)}>{e}</button>)}</div>
  <div className="spatial-stage">
   <div className="velmora-3d-canvas" ref={host} role="img" aria-label={'Interactive 3D '+name+' in a '+environment+' outdoor environment. Drag to orbit and scroll to zoom.'}/>
   <div className="spatial-overlay"><span>SCENE 0{environments.indexOf(environment)+1} / 05</span><b>{environment.toUpperCase()} / DAYLIGHT STUDY</b></div>
   <div className="spatial-hotspots">{hotspot&&<div className="spatial-hotspot-card"><button type="button" aria-label="Close feature note" onClick={()=>setHotspot('')}>×</button><strong>{hotspot}</strong><p>Illustrative design detail. Material and performance information is a visual concept, not a verified manufacturer specification.</p></div>}</div>
  </div>
  <div className="spatial-feature-row"><button type="button" onClick={()=>setHotspot('Form & silhouette')}>01 / Form</button><button type="button" onClick={()=>setHotspot('Material study')}>02 / Material</button><button type="button" onClick={()=>setHotspot('Finish & detail')}>03 / Finish</button><span>CONCEPT MODEL · NOT AN EXACT SKU</span></div>
  <div className="velmora-3d-controls"><button type="button" onClick={reset}>Reset camera</button><button type="button" onClick={()=>setAutoRotate(v=>!v)}>{autoRotate?'Pause rotation':'Auto rotate'}</button><button type="button" onClick={()=>setLighting(v=>!v)}>{lighting?'Soft daylight':'Studio lighting'}</button><button type="button" onClick={fullscreen}>{full?'Exit fullscreen':'Fullscreen'}</button></div>
  <p className="velmora-3d-disclaimer">{ready?'Live Three.js scene · touch or drag to orbit · pinch / scroll to zoom':'Preparing the 3D scene'} · {environment} environment · {modelStatus}</p>
 </section>
}

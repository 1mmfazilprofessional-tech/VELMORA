import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
type Props = { category:string; name:string; color?:string }
function makeStudy(category:string, color:string) {
 const group = new THREE.Group()
 const material = new THREE.MeshStandardMaterial({color,metalness:.48,roughness:.34})
 const dark = new THREE.MeshStandardMaterial({color:"#242832",metalness:.35,roughness:.42})
 const accent = new THREE.MeshStandardMaterial({color:"#c9a66b",metalness:.72,roughness:.25})
 const add=(geometry:THREE.BufferGeometry,mat=material,pos:[number,number,number]=[0,0,0],scale?:[number,number,number])=>{const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(...pos);if(scale)mesh.scale.set(...scale);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh}
 const box=(w:number,h:number,d:number,mat=material,pos:[number,number,number]=[0,0,0],radius=.08)=>add(new THREE.BoxGeometry(w,h,d),mat,pos,[1,1,1])
 const cylinder=(r:number,h:number,mat=material,pos:[number,number,number]=[0,0,0])=>add(new THREE.CylinderGeometry(r,r,h,48),mat,pos)
 const key=category.toLowerCase()
 if(key.includes("watch")){cylinder(.78,.16,dark,[0,0,0]);cylinder(.65,.04,accent,[0,.1,0]);add(new THREE.BoxGeometry(.28,.04,.05),dark,[0,.16,0]);box(.12,.52,.08,material,[0,.58,0]);box(.12,.52,.08,material,[0,-.58,0]);}
 else if(key.includes("footwear")||key.includes("shoe")){add(new THREE.CapsuleGeometry(.38,.95,8,20),material,[0,.05,0],[1,.58,1.45]);add(new THREE.BoxGeometry(.78,.16,1.8),dark,[0,-.35,0]);}
 else if(key.includes("headphone")){add(new THREE.TorusGeometry(.78,.12,16,64,Math.PI),dark,[0,.25,0]);add(new THREE.TorusGeometry(.22,.1,16,32),material,[-.76,-.25,0]);add(new THREE.TorusGeometry(.22,.1,16,32),material,[.76,-.25,0]);}
 else if(key.includes("handbag")||key.includes("accessories")){box(1.05,.82,.42,material,[0,0,0],.15);add(new THREE.TorusGeometry(.38,.055,12,48,Math.PI),accent,[0,.62,0]);}
 else if(key.includes("furniture")){box(1.25,.16,1.05,material,[0,.25,0]);box(1.25,.85,.14,material,[0,.76,-.45]);for(const x of [-.5,.5])for(const z of [-.38,.38])box(.1,.5,.1,dark,[x,-.05,z]);}
 else if(key.includes("phone")||key.includes("tablet")||key.includes("laptop")||key.includes("computer")||key.includes("electronics")||key.includes("headphones")){box(.92,1.55,.1,dark);box(.82,1.4,.025,material,[0,0,.07]);}
 else if(key.includes("lighting")){cylinder(.42,.12,dark,[0,-.72,0]);cylinder(.07,.95,accent,[0,-.15,0]);add(new THREE.SphereGeometry(.4,32,24),material,[0,.55,0],[1,.8,1]);}
 else if(key.includes("fragrance")||key.includes("beauty")||key.includes("skincare")){box(.62,1.15,.42,material,[0,-.05,0]);cylinder(.13,.25,accent,[0,.68,0]);}
 else if(key.includes("speaker")){box(.85,1.1,.55,dark);cylinder(.26,.08,accent,[0,.15,.3]);cylinder(.12,.08,material,[0,-.28,.3]);}
 else {box(1,1,.62,material);cylinder(.13,.18,accent,[0,.58,0]);}
 return group
}
export default function Product3DViewer({category,name,color="#c9a66b"}:Props){
 const host=useRef<HTMLDivElement>(null),sceneRef=useRef<{renderer:THREE.WebGLRenderer;controls:OrbitControls;camera:THREE.PerspectiveCamera;scene:THREE.Scene;model:THREE.Group}|null>(null)
 const [ready,setReady]=useState(false),[lighting,setLighting]=useState(true),[full,setFull]=useState(false)
 useEffect(()=>{const el=host.current;if(!el)return;let frame=0;const scene=new THREE.Scene();scene.background=new THREE.Color("#efede7");const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(3,2.1,4.2)
 let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{return}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement)
 scene.add(new THREE.HemisphereLight(0xffffff,0x8b8377,2));const keyLight=new THREE.DirectionalLight(0xffffff,3);keyLight.position.set(3,5,4);keyLight.castShadow=true;scene.add(keyLight)
 const model=makeStudy(category,color);scene.add(model);const floor=new THREE.Mesh(new THREE.CircleGeometry(3,64),new THREE.ShadowMaterial({opacity:.12}));floor.rotation.x=-Math.PI/2;floor.position.y=-.9;floor.receiveShadow=true;scene.add(floor)
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=2.3;controls.maxDistance=7;controls.target.set(0,0,0)
 const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};resize();const observer=new ResizeObserver(resize);observer.observe(el)
 const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)};animate();sceneRef.current={renderer,controls,camera,scene,model};setReady(true)
 return()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose();renderer.domElement.remove();model.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});sceneRef.current=null}
 },[category,color])
 const reset=()=>{const s=sceneRef.current;if(!s)return;s.camera.position.set(3,2.1,4.2);s.controls.target.set(0,0,0);s.controls.update()}
 const toggleLight=()=>{const next=!lighting;setLighting(next);const s=sceneRef.current;if(s)s.scene.children.forEach(o=>{if(o instanceof THREE.HemisphereLight)o.intensity=next?2:.35;if(o instanceof THREE.DirectionalLight)o.intensity=next?3:.6})}
 const fullscreen=()=>{const el=host.current;if(!el)return;if(!document.fullscreenElement)el.requestFullscreen?.().then(()=>setFull(true)).catch(()=>{});else document.exitFullscreen?.().then(()=>setFull(false)).catch(()=>{})}
 return <div className="velmora-3d-wrap"><div className="velmora-3d-canvas" ref={host} role="img" aria-label={`Interactive illustrative 3D form study for ${name}. Drag to rotate and scroll to zoom.`}/><div className="velmora-3d-controls"><button onClick={reset}>Reset view</button><button onClick={toggleLight}>{lighting?"Soft light":"Studio light"}</button><button onClick={fullscreen}>{full?"Exit fullscreen":"Fullscreen"}</button></div><p className="velmora-3d-disclaimer">{ready?"Real-time Three.js geometry · drag to orbit · scroll to zoom":"Preparing 3D viewer"} · illustrative form study, not an exact manufacturer model.</p></div>
}

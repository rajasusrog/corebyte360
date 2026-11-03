import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {createAssemblyScrubber} from './assembly.mjs';
gsap.registerPlugin(ScrollTrigger);
type Options={host:HTMLElement;section:HTMLElement;hotspot:HTMLButtonElement;onChapter:(n:number)=>void;onProgress:(n:number)=>void;onReady:()=>void;onError:()=>void;browse:(c:string)=>void};
const categories:Record<string,string>={CPU:'Processors',GPU:'Graphics Cards',Motherboard:'Motherboards',RAM_01:'Memory',RAM_02:'Memory',SSD:'Storage',PSU:'Power Supplies',CPU_Cooler:'Cooling',Cooling_Fans:'Cooling',Radiator:'Cooling',PC_Case:'PC Cases',Case_Panel_Glass:'PC Cases',Case_Panel_Back:'PC Cases'};
export async function mountAtom(o:Options){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x080f18,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 o.host.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.01,30);
 scene.add(new THREE.HemisphereLight(0xc8e6ff,0x304b60,6));
 for(const [color,intensity,pos] of [[0xf1f6ff,4,[-1,2,2]],[0x4bdfff,3,[2,1,-1]],[0x91b2d0,2,[-2,.5,-2]]] as const){const l=new THREE.DirectionalLight(color,intensity);l.position.set(pos[0],pos[1],pos[2]);scene.add(l);}
 const floor=new THREE.GridHelper(3,36,0x233f50,0x11242f);floor.position.y=-.02;const fm=floor.material as THREE.Material;fm.transparent=true;fm.opacity=.28;scene.add(floor);
 let disposed=false,frame=0,tween:gsap.core.Tween|undefined,lastChapter=-1,model:THREE.Group|undefined;
 let scrubber:ReturnType<typeof createAssemblyScrubber>|undefined;const proxy={progress:0};
 const startCamera=new THREE.Vector3(-.67,.59,.84),wideCamera=new THREE.Vector3(-1.28,1.09,1.46),target=new THREE.Vector3(),focusCamera=new THREE.Vector3();
 const local=new THREE.Vector3(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),cpuCameraOffset=new THREE.Vector3(-.16,.12,.20),partCameraOffset=new THREE.Vector3(-.45,.32,.60);
 const rotors:{node:THREE.Object3D;quaternion:THREE.Quaternion}[]=[];
 function releaseModel(root:THREE.Object3D){root.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();for(const mat of Array.isArray(obj.material)?obj.material:[obj.material])mat.dispose();}});}
 function render(){frame=0;if(disposed||!model||!scrubber)return;
  const p=proxy.progress;
  const explosion=p<.10?0:p<.25?gsap.parseEase('power2.inOut')((p-.10)/.15):p<.82?1:1-gsap.parseEase('power2.inOut')((p-.82)/.18);
  // The authored clips contain a held exploded pose and an exact assembled endpoint.
  const time=p<.82?explosion*(80/24):(80/24)+(180/24-80/24)*(1-explosion);
  scrubber.seek(time);for(const rotor of rotors){rotor.node.quaternion.copy(rotor.quaternion);if(p>0&&p<1)rotor.node.rotateZ(p*Math.PI*12);}model.updateMatrixWorld(true);
  camera.position.lerpVectors(startCamera,wideCamera,explosion);
  target.set(-.04*explosion,.26+.17*explosion,0);
  const chapter=p<.10?0:p<.25?1:p<.45?2:p<.65?3:p<.82?4:5;
  // Only the middle chapters approach an individual component; broad views stay uncluttered.
  let focusName='';
  if(chapter===2)focusName='Motherboard';else if(chapter===3)focusName=p<.55?'GPU':'CPU';
  const focus=focusName?model.getObjectByName(focusName):undefined;
  if(focus){focus.getWorldPosition(local);const from=chapter===2?.25:p<.55?.45:.55,span=chapter===2?.20:.10;const envelope=Math.max(0,Math.sin(Math.PI*(p-from)/span));target.lerp(local,envelope*.85);focusCamera.copy(local).add(focusName==='CPU'?cpuCameraOffset:partCameraOffset);camera.position.lerp(focusCamera,envelope*.78);}
  camera.lookAt(target);camera.updateMatrixWorld();
  if(chapter!==lastChapter){lastChapter=chapter;o.onChapter(chapter);}
  o.onProgress(p);
  if(focus){focus.getWorldPosition(local);local.project(camera);const x=(local.x*.5+.5)*o.host.clientWidth,y=(-local.y*.5+.5)*o.host.clientHeight;const visible=Math.abs(local.x)<.85&&Math.abs(local.y)<.8&&local.z<1;o.hotspot.style.display=visible?'block':'none';o.hotspot.style.left=x+'px';o.hotspot.style.top=y+'px';o.hotspot.textContent=categories[focusName]+' ↗';o.hotspot.dataset.category=categories[focusName];o.hotspot.tabIndex=visible?0:-1;}else{o.hotspot.style.display='none';o.hotspot.tabIndex=-1;}
  renderer.render(scene,camera);
 }
 function requestRender(){if(!disposed&&!frame)frame=requestAnimationFrame(render);}
 const observer=new ResizeObserver(()=>{const w=o.host.clientWidth,h=o.host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();requestRender();});observer.observe(o.host);
 const storyObserver=new ResizeObserver(()=>{tween?.scrollTrigger?.refresh();requestRender();});storyObserver.observe(o.section);
 function lost(e:Event){e.preventDefault();o.onError();dispose();}
 renderer.domElement.addEventListener('webglcontextlost',lost);
 const down={x:0,y:0};function pointerDown(e:PointerEvent){down.x=e.clientX;down.y=e.clientY;}
 function select(e:PointerEvent){if(!model||Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObject(model,true).find(h=>!(h.object as THREE.Mesh).material||!h.object.name.includes('glass geometry'));if(!hit)return;let node:THREE.Object3D|null=hit.object;while(node&&node.parent!==model)node=node.parent;if(node&&categories[node.name])o.browse(categories[node.name]);}
 renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',select);
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();storyObserver.disconnect();tween?.scrollTrigger?.kill();tween?.kill();scrubber?.dispose();if(model)releaseModel(model);floor.geometry.dispose();fm.dispose();renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointerup',select);renderer.dispose();renderer.domElement.remove();o.hotspot.style.display='none';}
 try{
  const gltf=await new GLTFLoader().loadAsync('/models/atom/pc-assembly.glb');model=gltf.scene;
  if(disposed){releaseModel(model);return{dispose,seek:()=>{}};}
  model.traverse(obj=>{if(obj.name.includes('Rotor')&&obj.type==='Object3D')rotors.push({node:obj,quaternion:obj.quaternion.clone()});if(obj instanceof THREE.Mesh){const mats=Array.isArray(obj.material)?obj.material:[obj.material];for(const m of mats){if(m.name.includes('smoked tempered glass')&&m instanceof THREE.MeshPhysicalMaterial){m.transparent=true;m.opacity=.075;m.transmission=0;m.depthWrite=false;}}}});
  scene.add(model);scrubber=createAssemblyScrubber(model,gltf.animations);
  o.onReady();
  // Let React commit the sticky story height before measuring its scroll bounds.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(disposed)return;tween=gsap.to(proxy,{progress:1,ease:'none',onUpdate:requestRender,scrollTrigger:{trigger:o.section,start:()=>`top top+=${parseFloat(getComputedStyle(o.section).getPropertyValue('--atom-top'))||130}`,end:'bottom bottom',scrub:.65,invalidateOnRefresh:true,onRefresh:requestRender}});ScrollTrigger.refresh();requestRender();}));
  requestRender();
 }catch(error){dispose();throw error;}
 return{dispose,seek:(p:number)=>{const trigger=tween?.scrollTrigger;if(!trigger)return;window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*THREE.MathUtils.clamp(p,0,1),behavior:'instant'});}};
}

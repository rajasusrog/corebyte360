import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export default function PCScene({color,light,largeGpu}:{color:string;light:string;largeGpu:boolean}){
 const ref=useRef<HTMLDivElement>(null);const [failed,setFailed]=useState(false);
 useEffect(()=>{if(!ref.current)return;const host=ref.current;let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{setFailed(true);return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x0b1017,0);host.appendChild(renderer.domElement);
 renderer.domElement.setAttribute('aria-label','Interactive 3D PC concept. Drag to rotate, scroll to zoom.');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(5,3,6);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=5;controls.maxDistance=11;controls.target.set(0,0,0);controls.autoRotate=!matchMedia('(prefers-reduced-motion: reduce)').matches;controls.autoRotateSpeed=.5;
 const group=new THREE.Group();scene.add(group);const metal=new THREE.MeshStandardMaterial({color,metalness:.65,roughness:.35});const dark=new THREE.MeshStandardMaterial({color:'#171e26',metalness:.5,roughness:.5});const glow=new THREE.MeshStandardMaterial({color:light,emissive:light,emissiveIntensity:2});
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material=metal)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);group.add(mesh);return mesh;};
 box(0,-1.5,0,1.85,.12,2.8);box(0,1.5,0,1.85,.12,2.8);box(-.9,0,0,.08,3,2.8);box(0,-1.13,0,1.8,.58,2.75,dark);
 for(const x of [-.85,.85])for(const z of [-1.32,1.32]){box(x,0,z,.1,3,.1);box(x,-1.64,z,.24,.2,.32);}
 box(-.78,.25,-.1,.1,1.9,2,dark);
 for(let i=0;i<6;i++)box(-.64,.6-i*.2,-.6,.15,.08,.4);
 box(-.45,.45,-.15,.45,.65,.65,dark);box(-.2,.45,-.15,.06,.4,.4,glow);
 box(.05,-.45,0,1.35,.24,largeGpu?2:1.5,dark);box(.73,-.45,0,.025,.035,largeGpu?1.9:1.4,glow);
 for(let i=0;i<2;i++){box(-.55,.6,.45+i*.19,.18,.9,.12,dark);box(-.43,.6,.45+i*.19,.025,.85,.09,glow);}
 function fan(x:number,y:number,z:number,rotate=false){const fanGroup=new THREE.Group();fanGroup.position.set(x,y,z);if(rotate)fanGroup.rotation.y=Math.PI/2;const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,12,48),glow);fanGroup.add(ring);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.12,24),dark);hub.rotation.x=Math.PI/2;fanGroup.add(hub);for(let j=0;j<7;j++){const blade=new THREE.Mesh(new THREE.BoxGeometry(.12,.29,.045),metal);blade.position.set(Math.cos(j*2*Math.PI/7)*.21,Math.sin(j*2*Math.PI/7)*.21,0);blade.rotation.z=j*2*Math.PI/7+.5;fanGroup.add(blade);}group.add(fanGroup);}
 [1,.15,-.7].forEach(y=>fan(0,y,1.34));fan(-.65,.8,-.9,true);
 const glass=new THREE.MeshPhysicalMaterial({color:'#8ea5b2',transparent:true,opacity:.09,roughness:.1,metalness:.2,depthWrite:false,side:THREE.DoubleSide});box(.91,0,0,.025,2.85,2.7,glass);
 for(let i=0;i<12;i++)box(0,1.57,-1.12+i*.19,1.4,.015,.035,dark);
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.2,.5,-.15),new THREE.Vector3(.3,1.2,-.4),new THREE.Vector3(.3,1.25,.7)]);group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,30,.045,8,false),dark));
 scene.add(new THREE.AmbientLight(0xffffff,2));const key=new THREE.DirectionalLight(0xd8e7ff,5);key.position.set(4,6,4);scene.add(key);const rim=new THREE.DirectionalLight(light,3);rim.position.set(-3,2,-2);scene.add(rim);
 const grid=new THREE.GridHelper(16,30,0x303e39,0x1c242b);grid.position.y=-1.8;scene.add(grid);
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(host);resize();let frame=0;const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();return()=>{cancelAnimationFrame(frame);observer.disconnect();controls.dispose();scene.traverse(obj=>{if(obj instanceof THREE.Mesh){obj.geometry.dispose();const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
 },[color,light,largeGpu]);
 return <div className="pc-scene" ref={ref}>{failed&&<img src="/images/apex-concept.png" alt="PC concept; 3D preview unavailable on this device"/>}</div>;
}

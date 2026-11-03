import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAssemblyScrubber} from '../src/features/atom/assembly.mjs';
test('authored assembly survives end, reverse, rapid seeking and exact reassembly',async()=>{
 const buffer=await readFile(new URL('../public/models/atom/pc-assembly.glb',import.meta.url));
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'',resolve,reject));
 const roots=gltf.scene.children;
 assert.equal(roots.length,14);assert.equal(gltf.animations.length,14);
 const originals=roots.map(o=>o.position.clone());
 const scrubber=createAssemblyScrubber(gltf.scene,gltf.animations);
 const end=Math.max(...gltf.animations.map(c=>c.duration));
 const assembled=()=>roots.forEach((o,i)=>assert.ok(o.position.distanceTo(originals[i])<1e-6,o.name));
 const cpu=gltf.scene.getObjectByName('CPU'),origin=cpu.position.clone();
 scrubber.seek(end);assembled();scrubber.seek(80/24);assert.ok(cpu.position.distanceTo(origin)>.4,'reverse must unpause clamped actions');
 for(const t of [0,3.4,7.5,1.2,6,0,7.5,3.4,0])scrubber.seek(t);
 assembled();scrubber.seek(end);assembled();scrubber.dispose();
});

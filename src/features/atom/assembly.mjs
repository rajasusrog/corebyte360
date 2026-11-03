import {AnimationMixer,LoopOnce} from 'three';
/** Seek authored clips in either direction, including after their clamped final frame. */
export function createAssemblyScrubber(root,clips){
 const mixer=new AnimationMixer(root);
 const actions=clips.map(clip=>{const action=mixer.clipAction(clip);action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();return action;});
 return {seek(time){for(const action of actions){action.paused=false;action.enabled=true;}mixer.setTime(time);},dispose(){mixer.stopAllAction();mixer.uncacheRoot(root);}};
}

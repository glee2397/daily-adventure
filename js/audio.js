import {state} from './state.js';
let audio, song;
export function tone(i=0,vol=.06){
 if(!state.settings.sound)return;
 play([392,440,523.25,659.25,783.99][i%5],vol);
}
function play(f,vol){
 try{
   audio ??= new (window.AudioContext||window.webkitAudioContext)();
   audio.resume().catch(()=>{});
   const o=audio.createOscillator(),g=audio.createGain();
   o.type='sine';o.frequency.value=f;
   g.gain.setValueAtTime(.0001,audio.currentTime);
   g.gain.exponentialRampToValueAtTime(vol,audio.currentTime+.025);
   g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.3);
   o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.31);
 }catch{}
}
export function fanfare(){[0,2,3,4].forEach((n,i)=>setTimeout(()=>tone(n),i*135))}
export function music(slow=false){
 if(song){stopMusic();return false}
 if(!state.settings.music)return false;
 let i=0;const notes=slow?[261.63,329.63,392,329.63,293.66,349.23,440,349.23]:[329.63,392,523.25,659.25,440,523.25,587.33,392];
 const tick=()=>play(notes[i++%notes.length],.042);
 tick();song=setInterval(tick,slow?650:375);return true;
}
export function stopMusic(){clearInterval(song);song=null}

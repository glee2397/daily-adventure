import {names,sets} from './friends.js';
import {state,save,invite,visibleFriends} from '../state.js';
const shades=['#fff0d0','#d7edbd','#a8d7ce','#d6c2e7','#f3b6a9','#f9d585'];
const shapes={round:'동글이',sprout:'새싹',floppy:'늘어진 귀',feather:'깃털'};
const defaults={cream:shades[0],blue:'#7cb8b4',gold:'#ffdd96',moss:'#b9d58f',lilac:'#cfbde5',coral:'#f5b5a3'};
export function visitors(dialog,heading,refresh){
 dialog(heading('친구 부르기')+'<p>한 방에 세 친구까지 함께해요. 자리가 차면 마지막 자리를 바꿔요.</p><div class="invite-list">'+Object.entries(names).map(([id,name])=>{
 const lock=(id==='gold'||id==='blue')&&!state.friends[id];
 const label=lock?'Lv.'+(id==='blue'?2:3):visibleFriends().includes(id)?'함께 놀기':'초대하기';
 return '<button data-invite="'+id+'" '+(lock?'disabled':'')+'><img src="./assets/pals/'+id+'.png" alt=""><strong>'+name+'</strong><small>'+label+'</small></button>'
 }).join('')+'</div>');
 document.querySelector('.invite-list').onclick=e=>{const id=e.target.closest('[data-invite]')?.dataset.invite;if(id&&invite(id)){document.querySelector('#dialog').close();refresh(id)}}
}
export function quickLook(studio,onFull){
 document.querySelector('#quick-look')?.remove();
 const el=document.createElement('aside');el.id='quick-look';document.querySelector('#app').append(el);
 const id=state.selected,l=state.friends[id].look;
 function draw(){const selected=l.furColor||defaults[id];
 el.innerHTML='<header><b>'+names[id]+' 꾸미기</b><button data-close aria-label="꾸미기 닫기">×</button></header><label>털 색</label><div class="swatches">'+shades.map((c,i)=>'<button data-color="'+c+'" style="--paint:'+c+'" aria-label="'+['크림','연두','민트','라일락','살구','꿀색'][i]+'" aria-pressed="'+(c===selected)+'"></button>').join('')+'<input type="color" aria-label="자유 색상"></div><label>머리 모양</label><div class="choices">'+Object.entries(shapes).map(([k,n])=>'<button data-shape="'+k+'" aria-pressed="'+(k===(l.shape||({moss:'sprout',lilac:'feather',coral:'floppy'}[id])||'round'))+'">'+n+'</button>').join('')+'</div><label>옷</label><div class="choices">'+Object.keys(sets).map((k,i)=>'<button data-set="'+k+'">'+['교복','니트','잠옷'][i]+'</button>').join('')+'<button data-full>옷장 열기</button></div>';
 el.querySelector('input').value=selected}
 function apply(){studio.rebuild(id);save();draw()}
 el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close'))return el.remove();if(b.hasAttribute('data-full')){el.remove();return onFull()}
 if(b.dataset.color)l.furColor=b.dataset.color;if(b.dataset.shape)l.shape=b.dataset.shape;if(b.dataset.set)Object.assign(l,sets[b.dataset.set]);apply()};
 el.onchange=e=>{if(e.target.type==='color'){l.furColor=e.target.value;apply()}};
 draw()
}

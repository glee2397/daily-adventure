export function recipe(root,kind,finish,tone){
 const steps={
  fruit:['딸기 손질','딸기 위를 세 번 가로질러 자르세요.','berry'],
  sandwich:['샌드위치 만들기','재료를 접시로 세 번 옮기세요.','sandwich'],
  cake:['케이크 꾸미기','딸기를 케이크 위 원하는 자리에 세 개 놓으세요.','cake']
 };
 const [title,hint,key]=steps[kind],area=root.querySelector('.recipe-board');
 const food=document.createElement('img');food.src=`./assets/${key}.webp`;food.className='recipe-food';food.alt=title;area.append(food);
 const ingredient=root.querySelector('.ingredient');
 ingredient.hidden=kind==='fruit';
 let done=0,drawing=false,mark=null,from=0;
 const step=(x=50,y=52)=>{
   if(done>=3)return;
   done++;tone(done);
   const cut=kind==='fruit', node=document.createElement(cut?'span':'img');
   node.className=cut?'recipe-cut':'recipe-topping';
   if(!cut)node.src=kind==='cake'?'./assets/berry.webp':'./assets/sandwich.webp';
   if(cut)x=35+done*9;
   node.style.left=x+'%';node.style.top=y+'%';area.append(node);
   root.querySelector('.recipe-count').textContent=`${done} / 3`;
   if(done===3){root.querySelector('[data-act="recipe-serve"]').disabled=false;ingredient.disabled=true}
 };
 area.addEventListener('pointerdown',ev=>{if(kind==='fruit'){drawing=true;from=ev.clientX;area.setPointerCapture(ev.pointerId)}});
 area.addEventListener('pointerup',ev=>{if(drawing&&Math.abs(ev.clientX-from)>24)step();drawing=false});
 ingredient.addEventListener('pointerdown',ev=>{
   ev.preventDefault();ingredient.setPointerCapture(ev.pointerId);
   mark=ingredient.querySelector('img').cloneNode();mark.className='drag-garment';
   mark.style.left=ev.clientX+'px';mark.style.top=ev.clientY+'px';root.append(mark);
 });
 ingredient.addEventListener('pointermove',ev=>{if(mark){mark.style.left=ev.clientX+'px';mark.style.top=ev.clientY+'px'}});
 ingredient.addEventListener('pointerup',ev=>{
   if(!mark)return;
   mark.remove();mark=null;
   const rect=area.getBoundingClientRect(),x=(ev.clientX-rect.left)/rect.width*100,y=(ev.clientY-rect.top)/rect.height*100;
   if(x>24&&x<76&&y>18&&y<84)step(x,y);
 });
 ingredient.addEventListener('pointercancel',()=>{mark?.remove();mark=null});
 root.querySelector('.recipe-assist').onclick=()=>step(35+Math.random()*30,35+Math.random()*30);
 root.querySelector('.recipe-title').textContent=title;
 root.querySelector('.recipe-hint').textContent=hint;
 root.querySelector('[data-act="recipe-serve"]').addEventListener('click',finish);
}

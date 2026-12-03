import {group,box,oval,tube,loop,line,bloom,release} from './forms.js';
const mint=0x558477, wood=0xcd9e75, cream=0xffecc7, brass=0xd5a254;
// Classroom props share the same scale and picking system as the house.
export const schoolActivities = {
  cream: { favorite: 'chalkboard', action: 'schoolDraw', message: '보늬가 작은 그림을 뽐냈어요!', shared: '친구들이 돌아가며 칠판을 꾸며요.' },
  blue: { favorite: 'schoolbook', action: 'schoolRead', message: '여울이 그림책을 펼쳐 보여 줘요.', shared: '친구들이 함께 그림책을 읽어요.' },
  gold: { favorite: 'schoolbell', action: 'schoolHop', message: '해솔이 종소리에 맞춰 깡충!', shared: '친구들이 종소리에 맞춰 춤춰요.' },
  moss: { favorite: 'chalkboard', action: 'schoolDraw', message: '풀콩이 칠판에 초록 잎을 그려요.', shared: '친구들이 돌아가며 칠판을 꾸며요.' },
  lilac: { favorite: 'schoolbell', action: 'schoolHop', message: '포롱이 종소리를 따라 폴짝 뛰어요.', shared: '친구들이 종소리에 맞춰 춤춰요.' },
  coral: { favorite: 'schoolbook', action: 'schoolRead', message: '자몽이 그림책을 들여다봐요.', shared: '친구들이 함께 그림책을 읽어요.' }
};

export function schoolLesson(data, id, prop) {
  const activity = schoolActivities[id];
  if (activity?.favorite !== prop) return null;
  const previous = data.schoolStars || 0;
  data.schoolStars = Math.min(previous + 1, 3);
  return { ...activity, earned: data.schoolStars > previous, complete: data.schoolStars === 3 };
}

export function classroom(fixed,item,seat){
 const board=item('chalkboard',.55,2.37,-1.92,g=>{
  box(g,wood,0,0,0,3.25,1.48,.12);
  box(g,mint,0,0,.075,3.09,1.33,.07);
  box(g,wood,0,-.72,.15,3.27,.09,.21);
  for(let i=0;i<3;i++)bloom(g,[cream,0xf5c0bb,0xc7dbaf][i],-1.07+i*.40,.28,.13,.63)
 });
 board.userData.marks=[];
 // A paper-chain above the board and a clock mark this as the classroom.
 const clock=group(fixed,-2.87,2.51,-1.66);
 oval(clock,wood,0,0,0,.35,.35,.06);oval(clock,cream,0,0,.06,.30,.30,.035);
 for(let i=0;i<12;i++)oval(clock,mint,Math.sin(i*Math.PI/6)*.244,Math.cos(i*Math.PI/6)*.244,.099,.014,.019,.009);
 line(clock,mint,[[0,.19,.12],[0,0,.12],[.14,-.06,.12]],.015);
 for(let i=0;i<7;i++)box(fixed,[0xf2b4a2,0xf9d58e,0xb6cea5][i%3],-1.22+i*.46,3.35+.035*(i-3)**2,-2,.25,.22,.04).rotation.z=.12*(i-3);

 item('globe',2.45,.99,-.55,g=>{
  oval(g,wood,0,-.06,0,.29,.074,.23);tube(g,brass,0,.09,0,.04,.05,.25);
  const globe=group(g,0,.47,0);oval(globe,0x94c9d3,0,0,0,.35,.35,.35);
  for(let i=0;i<7;i++){const a=i*.94;const leaf=oval(globe,0xc0d494,.31*Math.sin(a),.10*Math.sin(i*2),.31*Math.cos(a),.14,.10,.06);leaf.rotation.y=a}
  loop(g,brass,0,.47,0,.39,.022).rotation.y=.25;g.userData.sphere=globe;
 });
 box(fixed,wood,2.45,.81,-.55,1.23,.14,.75);
 for(const k of [-1,1])box(fixed,mint,2.45+k*.46,.38,-.55,.09,.76,.51);
 item('schoolbell',-2.25,.92,-.65,g=>{
  const bell=group(g,0,.41,0);tube(bell,brass,0,-.13,0,.08,.24,.29);
  oval(bell,cream,0,-.32,0,.215,.032,.215);oval(bell,0xa77a4a,0,-.36,0,.062,.068,.06);
  tube(bell,wood,0,.09,0,.043,.043,.24);g.userData.bell=bell
 });
 box(fixed,wood,-2.07,.82,-.65,1.49,.13,.83);
 for(const k of [-1,1])box(fixed,mint,-2.25+k*.44,.39,-.65,.09,.78,.50);
 item('schoolbook',-1.65,.96,-.44,g=>{
  box(g,0x9f4a65,0,0,0,.50,.065,.39,.024);
  box(g,cream,0,.038,0,.46,.028,.35,.02);
  const cover=group(g,-.23,.066,0);
  box(cover,0xcf708b,.23,0,0,.49,.032,.38,.024);
  bloom(cover,0xffe4a4,.22,.026,.005,.72).rotation.x=-Math.PI/2;
  const page=group(g,0,.06,0);
  for(let i=0;i<3;i++) {
    oval(page,[0xf0a4a7,0xc4d89c,0xf3c77a][i],-.12+i*.12,0,0,.034,.009,.06);
  }
  page.visible=false;
  g.userData.cover=cover;
  g.userData.page=page;
 });
 item('schoolseat',-2.33,0,.46,g=>{
  box(g,wood,0,.43,0,.96,.15,.64);box(g,0xc3d5ad,0,.79,-.29,.97,.66,.12);
  for(const x of [-.39,.39])for(const z of [-.21,.21])tube(g,mint,x,.21,z,.047,.04,.42)
 });seat('schoolseat',-2.33,.54,.50)
}
export function chalkMark(board, point, shape = 'star') {
  const local = board.worldToLocal(point.clone());
  const x = Math.max(-1.38, Math.min(1.38, local.x));
  const y = Math.max(-.52, Math.min(.52, local.y));
  const marks = board.userData.marks;
  const mark = group(board, x, y, .134);
  const points = [];
  if (shape === 'leaf') {
    points.push([-.10,-.06,0], [-.06,.035,0], [.02,.09,0], [.10,.065,0],
      [.085,-.01,0], [.01,-.06,0], [-.10,-.06,0], [.065,.04,0]);
  } else {
    for (let i=0;i<=10;i++) {
      const a=i*Math.PI/5, radius=i%2?.055:.12;
      points.push([Math.sin(a)*radius,Math.cos(a)*radius,0]);
    }
  }
  line(mark,[0xffe2aa,0xf6c4cc,0xdde9bf][marks.length%3],points,.013);
  marks.push(mark);
  if (marks.length>18) {
    const oldest=marks.shift();
    release(oldest);
    oldest.removeFromParent();
  }
}

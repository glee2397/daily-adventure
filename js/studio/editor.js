import { state, save } from '../state.js';
import { legacyLook, names, sets } from './friends.js';
const keys = {
  top: [
    ['', '없음'],
    ['knit', '니트'],
    ['blouse', '블라우스'],
    ['shirt', '티셔츠']
  ],
  bottom: [
    ['', '없음'],
    ['skirt', '주름치마'],
    ['pants', '바지']
  ],
  one: [
    ['', '없음'],
    ['dress', '드레스'],
    ['party', '파티복'],
    ['season', '계절복'],
    ['pajama', '잠옷'],
    ['animal', '동물 잠옷']
  ],
  outer: [
    ['', '없음'],
    ['vest', '조끼'],
    ['jacket', '재킷'],
    ['coat', '코트']
  ],
  hair: [
    ['fur', '기본 털'],
    ['round', '둥근 앞머리'],
    ['part', '옆가르마'],
    ['wave', '짧은 웨이브'],
    ['sprout', '잔머리']
  ],
  shoes: [
    ['', '맨발'],
    ['loafers', '로퍼'],
    ['shoes', '기존 신발']
  ],
  effect: [
    ['', '없음'],
    ...['아이섀도', '얼굴 반짝이', '얼굴 스티커', '눈 주변 장식'].map((k) => [
      k,
      k
    ])
  ]
};
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );
export function editor(studio, dialog, heading) {
  const f = state.friends[state.selected],
    l = f.look;
  const sel = (name, k) =>
    '<label>' +
    name +
    ' <select data-fit="' +
    k +
    '">' +
    keys[k]
      .map(
        ([v, n]) =>
          '<option value="' +
          v +
          '" ' +
          (l[k] === v ? 'selected' : '') +
          '>' +
          n +
          '</option>'
      )
      .join('') +
    '</select></label>';
  const num = (n, k) =>
    '<label>' +
    n +
    ' <input type="range" min="0" max="1" step=".05" data-fit="' +
    k +
    '" value="' +
    (l[k] || 0) +
    '"></label>';
  const color = (n, k) =>
    '<label>' +
    n +
    ' <input type="color" data-fit="' +
    k +
    '" value="' +
    esc(l[k]) +
    '"></label>';
  const btn = (k, n) => '<button data-edit="' + k + '">' + n + '</button>';
  dialog(
    heading(names[state.selected] + '의 코디') +
      '<div class="fit-editor"><details open><summary>의상</summary><div class="row">' +
      Object.keys(sets)
        .map((k, i) => btn(k, ['교복', '니트와 치마', '잠옷'][i]))
        .join('') +
      '</div><div class="row">' +
      [
        ['상의', 'top'],
        ['하의', 'bottom'],
        ['원피스', 'one'],
        ['겉옷', 'outer'],
        ['신발', 'shoes']
      ]
        .map(([n, k]) => sel(n, k))
        .join('') +
      color('옷 색', 'color') +
      btn('socks', l.socks ? '양말 벗기' : '양말 신기') +
      btn('tie', l.tie ? '리본 풀기' : '리본 매기') +
      '</div></details><details><summary>헤어와 화장</summary><div class="row">' +
      sel('머리', 'hair') +
      color('머리색', 'hairColor') +
      color('볼', 'blush') +
      num('왼쪽 볼', 'left') +
      num('오른쪽 볼', 'right') +
      color('입술', 'lipColor') +
      num('립 농도', 'lip') +
      sel('눈과 얼굴', 'effect') +
      '</div></details><details><summary>장식</summary>' +
      [
        'bow',
        'flower',
        'glasses',
        'badge',
        'bag',
        'crown',
        'hat',
        'wand',
        'clip',
        'necklace'
      ]
        .map((k, i) =>
          btn(
            'add-' + k,
            [
              '리본',
              '꽃',
              '안경',
              '배지',
              '가방',
              '왕관',
              '모자',
              '지팡이',
              '핀',
              '목걸이'
            ][i]
          )
        )
        .join('') +
      l.decor
        .map(
          (a, i) =>
            '<div class="row">' +
            (i + 1) +
            ' ' +
            ['x', 'y', 'angle', 'size']
              .map(
                (k, j) =>
                  '<label>' +
                  ['가로', '세로', '회전', '크기'][j] +
                  ' <input data-part="' +
                  i +
                  '" data-k="' +
                  k +
                  '" type="range" min="' +
                  [-0.5, -0.55, -180, 0.08][j] +
                  '" max="' +
                  [0.5, 0.55, 180, 0.6][j] +
                  '" step="' +
                  [0.01, 0.01, 1, 0.01][j] +
                  '" value="' +
                  a[k] +
                  '"></label>'
              )
              .join('') +
            btn('up-' + i, '앞으로') +
            btn('rm-' + i, '제거') +
            '</div>'
        )
        .join('') +
      '</details><div class="row">' +
      btn('save', '코디 저장') +
      btn('reset', '기본 코디') +
      btn('photo', '사진 저장') +
      f.outfits.map((_, i) => btn('load-' + i, '코디 ' + (i + 1))).join('') +
      '</div></div>'
  );
  const el = document.querySelector('.fit-editor');
  const done = () => {
    save();
    studio.rebuild(state.selected);
    studio.update();
  };
  el.onchange = (e) => {
    const k = e.target.dataset.fit;
    if (k) {
      l[k] = e.target.type === 'range' ? +e.target.value : e.target.value;
      if (k === 'one' && l.one) {
        l.top = l.bottom = '';
      }
      if (['top', 'bottom'].includes(k) && l[k]) l.one = '';
    } else if (e.target.dataset.part !== undefined)
      l.decor[+e.target.dataset.part][e.target.dataset.k] = +e.target.value;
    done();
  };
  el.onclick = (e) => {
    const k = e.target.dataset.edit;
    if (!k) return;
    const [a, v] = k.split('-');
    if (sets[k]) Object.assign(l, sets[k]);
    else if (k === 'socks' || k === 'tie') l[k] = !l[k];
    else if (k === 'save' && f.outfits.length < 12)
      f.outfits.push(structuredClone(l));
    else if (k === 'reset') f.look = legacyLook();
    else if (a === 'load') f.look = structuredClone(f.outfits[+v]);
    else if (a === 'add' && l.decor.length < 16)
      l.decor.push({ key: v, x: 0.2, y: -0.31, size: 0.24, angle: 0 });
    else if (a === 'rm') l.decor.splice(+v, 1);
    else if (a === 'up' && +v < l.decor.length - 1)
      [l.decor[v], l.decor[+v + 1]] = [l.decor[+v + 1], l.decor[v]];
    else if (k === 'photo') {
      studio.render.render(studio.scene, studio.camera);
      const a = document.createElement('a');
      a.href = studio.render.domElement.toDataURL();
      a.download = '하루의모험-코디.png';
      a.click();
      return;
    }
    const opened = [...el.querySelectorAll('details')].map((d) => d.open);
    done();
    editor(studio, dialog, heading);
    document
      .querySelectorAll('.fit-editor details')
      .forEach((d, i) => (d.open = opened[i]));
  };
}

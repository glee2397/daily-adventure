import {visitors,quickLook} from './studio/palette.js';
import { Studio } from './studio/play.js';
import { editor } from './studio/editor.js';
import { names } from './studio/friends.js';
import { themes } from './studio/rooms.js';
let studio;
import * as S from './state.js';
import { rooms, inventory, furnitureSizes } from './catalog.js';
import { mount } from './world.js';
import { recipe } from './cooking.js';
import { games, play } from './minis.js';
import { tone, stopMusic, fanfare } from './audio.js';

const $ = (id) => document.getElementById(id);
const e = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]
  );
const b = (label, action, value = '', attr = '') =>
  `<button type="button" data-act="${action}" data-value="${e(value)}" ${attr}>${e(label)}</button>`;
const row = (html) => `<div class="row">${html}</div>`;
const scale = (names) =>
  names
    .map(
      (n, i) =>
        `<span>${n} <b>${Math.round(S.state.friends[S.state.selected].stats[i])}</b></span>`
    )
    .join('');
const panels = {
  home: '오늘의 모험',
  house: '친구들의 집',
  calendar: '달력',
  shop: '상점',
  settings: '부모 설정'
};
let view = 'home',
  room = 'living',
  world,
  month = new Date(),
  selected = S.date(),
  viewPhase = '',
  parent = false,
  settingGroup = 'morning',
  toastTimeout,
  mini = null,
  previous = '';
month.setDate(1);
const notify = (msg) => {
  clearTimeout(toastTimeout);
  $('toast').textContent = msg;
  toastTimeout = setTimeout(() => ($('toast').textContent = ''), 2600);
};
const dialog = (html) => {
  $('dialog-content').innerHTML = html;
  if (!$('dialog').open) $('dialog').showModal();
};
const close = () => $('dialog').close();
const heading = (label) =>
  `<header class="row"><h2>${label}</h2>${b('닫기', 'close')}</header>`;
const panel = (title, html) =>
  `<article class="panel"><h1>${title}</h1>${html}</article>`;
const flash = () => {
  tone(2);
  if (studio?.current()) studio.react(studio.current(), 'pet');
};
function updateHUD() {
  const now = new Date();
  $('clock').innerHTML =
    `<b>${S.clock(now)}</b><small>${new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(now)}</small>`;
  $('progress').innerHTML =
    `<div id="star-target">✦ ${S.stars()} 별</div><small>Lv. ${S.level()} · ${S.xp()} XP</small>`;
  $('lighting').dataset.time =
    view === 'home'
      ? now.getHours() < 12
        ? 'morning'
        : now.getHours() < 17
          ? 'afternoon'
          : now.getHours() < 21
            ? 'evening'
            : 'night'
      : '';
  const focus = $('friend-name');
  if (focus) focus.textContent = names[S.state.selected];
  const schoolProgress = $('school-progress');
  if (schoolProgress) schoolProgress.textContent = `활동 별 ${S.state.friends[S.state.selected].schoolStars || 0}/3`;
  const meters = $('meters');
  if (meters)
    meters.innerHTML = scale([
      '배부름',
      '수분',
      '행복',
      '청결',
      '에너지',
      '화장실'
    ]);
}
function render(reset = false) {
 document.querySelector('#quick-look')?.remove();
  const key =
    view === 'house'
      ? mini === null
        ? room
        : ['forest', 'garden', 'bath', 'living', 'kitchen', 'living'][mini]
      : view === 'shop'
        ? 'shop'
        : 'forest';
  document.body.dataset.view = mini === null ? view : 'mini';
  if (reset || key !== previous) {
    if (mini !== null) {
      studio.hide();
      $('world').hidden = false;
      world.scene.resume();
      world.show(key, () => {}, true);
    } else {
      $('world').hidden = true;
      world?.scene.pause();
      studio.show(view === 'house' ? room : 'forest');
    }
    previous = key;
  }
  $('nav').innerHTML = Object.entries(panels)
    .map(([k, n]) => b(n, 'nav', k, `aria-current="${view === k}"`))
    .join('');
  $('screen').innerHTML = { home, house, calendar, shop, settings }[view]();
  updateHUD();
}
function home() {
  const d = S.day(),
    g = viewPhase || S.phase(),
    list = d[g];
  const split = Math.ceil(list.length / 2),
    n = list.filter((t) => d.done.includes(t.id)).length;
  const item = (t) =>
    `<button class="quest ${d.done.includes(t.id) ? 'done' : ''}" data-act="quest" data-value="${e(t.id)}" aria-pressed="${d.done.includes(t.id)}"><i>${d.done.includes(t.id) ? '✓' : '✦'}</i><span>${e(t.name)}</span><small>${d.done.includes(t.id) ? '완료' : `+${t.value ?? 10}`}</small></button>`;
  return `<span class="warm-banner">새싹마을</span><div class="quest-area"><div class="wing">${list.slice(0, split).map(item).join('')}</div><div class="wing">${list.slice(split).map(item).join('')}</div></div>
 <div class="caption"><h1>${g === 'morning' ? '아침 모험' : '저녁 모험'}</h1><small>${n} / ${list.length} 완료 · ${S.unlocked() ? '집에서 놀 수 있어요' : '현재 시간대 퀘스트를 마치면 집이 열려요'}</small>${b(g === 'morning' ? '저녁 보기' : '아침 보기', 'phase', g === 'morning' ? 'evening' : 'morning')}</div>`;
}
function house() {
  if (mini !== null)
    return `<div class="room-info"><b>${games[mini][0]}</b> · ${names[S.state.selected]} · <span id="mini-score"></span> ${b('그만하기', 'mini-exit')}</div>`;
  const hints = {school:'친구를 바꿔 가며 칠판·그림책·종을 눌러 좋아하는 활동을 찾아보세요.',
    living: '보늬의 몸을 잡아 소파 위에 놓아 보세요.',
    kitchen: '냉장고 오른쪽 손잡이를 오른쪽으로 당겨요.',
    wardrobe: '옷을 몸에 가져가고, 얼굴을 밀어 돌려 보세요.',
    bedroom: '친구를 침대로 옮긴 뒤 이불을 덮어 주세요.',
    garden: '씨앗을 화단에 옮기고 물을 주세요.',
    bath: '친구를 욕조에 놓고 비누를 문질러 주세요.'
  };
  const art = {school:'book',
    living: 'sofa',
    kitchen: 'berry',
    bath: 'soap',
    bedroom: 'pillow',
    wardrobe: 'bow',
    garden: 'flower'
  };
  return `<div class="room-head"><small>하루의 모험</small><h1>${themes[room][1]}</h1></div>
 <div class="roomtabs">${Object.entries(rooms)
   .map(
     ([k, v]) =>
       `<button data-act="room" data-value="${k}" aria-current="${k === room}"><img src="./assets/${art[k]}.webp" alt="">${v[0]}</button>`
   )
   .join('')}</div>
 <details class="friend-card"><summary><b id="friend-name"></b> 상태</summary><div id="meters" class="status"></div></details>
 ${room === 'school' ? '<div id="school-progress"></div>' : ''}
 <div class="room-side">${b('친구 부르기','visitors')}${b('꾸미기','quick-look')}${room==='wardrobe'?b('확대','zoom'):''}${b('놀이', 'minis')}<details class="room-extras"><summary>더 보기</summary><div>${b('도감', 'inventory')}${b('조작 도움', 'assist')}</div></details></div>
 ${!S.state.settings.seen?.[room] ? `<button class="hint" data-act="hint">${hints[room]}　×</button>` : ''}`;
}
function calendar() {
  const y = month.getFullYear(),
    m = month.getMonth(),
    offset = month.getDay(),
    count = new Date(y, m + 1, 0).getDate();
  const days = Array.from({ length: offset }, () => '<span></span>');
  const values = [];
  for (let i = 1; i <= count; i++) {
    const k = S.date(new Date(y, m, i)),
      r = S.ratio(S.state.days[k]);
    values.push(r);
    days.push(
      b(
        i,
        'date',
        k,
        `data-r="${r === 1 ? 3 : r >= 0.5 ? 2 : r > 0 ? 1 : 0}" aria-label="${k}, ${Math.round(r * 100)}%" aria-pressed="${k === selected}"`
      )
    );
  }
  const d = S.state.days[selected],
    total = Object.values(S.state.days).filter((d) => S.ratio(d) === 1).length;
  const chosen = new Date(selected + 'T12:00:00'),
    start = new Date(chosen);
  start.setDate(chosen.getDate() - ((chosen.getDay() + 6) % 7));
  let week = 0;
  for (let i = 0; i < 7; i++) {
    const t = new Date(start);
    t.setDate(start.getDate() + i);
    week += S.ratio(S.state.days[S.date(t)]);
  }
  const rate = (a) => Math.round(a * 100);
  const events = (S.state.events[selected] || [])
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time));
  return panel(
    '모험 달력',
    row(
      b('‹', 'month', -1) +
        `<b>${y}년 ${m + 1}월</b>` +
        b('›', 'month', 1) +
        `<small>선택 주 ${rate(week / 7)}% · 이번 표시 월 ${rate(values.reduce((a, n) => a + n, 0) / count)}% · 완주 ${total}일</small>`
    ) +
      `<div class="cal-layout"><div class="calendar">${'일월화수목금토'
        .split('')
        .map((n) => `<b>${n}</b>`)
        .join('')}${days.join('')}</div>
  <section><h3>${selected} · ${rate(S.ratio(d))}%</h3>${d ? ['morning', 'evening'].map((g) => `<details><summary>${g === 'morning' ? '아침' : '저녁'} ${d[g].filter((t) => d.done.includes(t.id)).length}/${d[g].length}</summary><ul>${d[g].map((t) => `<li>${d.done.includes(t.id) ? '✓' : '○'} ${e(t.name)}</li>`).join('')}</ul></details>`).join('') : '<p>퀘스트 기록 없음</p>'}
  ${row(b('일정 추가', 'event-new'))}${events.map((t) => row(`<span>${e(t.time)} ${e(t.name)}</span>` + b('수정', 'event-edit', t.id) + b('삭제', 'event-delete', t.id))).join('')}</section></div>`
  );
}
function shop() {
  return panel(
    '별빛 상점',
    `<h3>친구들의 물건</h3><div class="item-list">${inventory.map(([n, c, l, k], i) => `<article><img src="./assets/${k}.webp" alt=""><b>${n}</b>${S.state.pet.inventory.includes(n) ? '<small>보유 중</small>' : b(S.level() < l ? `Lv. ${l}에 열려요` : `${c} 별`, 'buy-item', i, S.level() < l ? 'disabled' : '')}</article>`).join('')}</div>
 <h3>실제 생활 보상</h3>${S.state.rewards.map((t) => row(`<span>${e(t.name)} · ${t.cost} 별</span>` + b('교환 신청', 'buy-real', t.id))).join('')}
 <h3>교환 기록</h3>${S.state.orders.map((t) => row(`<span>${e(t.date)} ${e(t.name)} · ${e(t.status)}</span>`)).join('')}`
  );
}
const field = (name, type, value, other = '') =>
  `<input aria-label="${name}" name="${name}" type="${type}" value="${e(value)}" ${other}>`;
const label = (name, input) => `<label>${name} ${input}</label>`;
const check = (name, value) =>
  label(
    name,
    `<input type="checkbox" name="${name}" ${value ? 'checked' : ''}>`
  );
const form = (action, html, label = '저장') =>
  `<form data-form="${action}">${html}<button class="primary">${label}</button></form>`;
function settings() {
  if (!parent)
    return panel(
      '부모 설정',
      form(
        'pin',
        row(field('PIN', 'password', '', 'inputmode="numeric" required')),
        '열기'
      )
    );
  const s = S.state.settings,
    prefix = settingGroup.startsWith('weekend-'),
    g = settingGroup.split('-').at(-1);
  const list = prefix ? s.weekend?.[g] : S.state[g];
  return panel(
    '부모 설정',
    row(
      b('설정 잠그기', 'parent-close') +
        b('백업 저장', 'backup') +
        b('백업 복원', 'restore') +
        b('데이터 초기화', 'reset')
    ) +
      `<input id="restore-input" type="file" accept=".json,application/json" hidden><details open><summary>루틴 편집</summary>` +
      row(
        [
          ['morning', '평일 아침'],
          ['evening', '평일 저녁'],
          ['weekend-morning', '주말 아침'],
          ['weekend-evening', '주말 저녁']
        ]
          .map(([key, n]) =>
            b(n, 'setting-group', key, `aria-current="${key === settingGroup}"`)
          )
          .join('')
      ) +
      (list
        ? list
            .map((t, i) =>
              row(
                `<b>${e(t.name)}</b> · ${t.value ?? 10} 별` +
                  b('↑', 'order-task', i + ',-1', 'aria-label="위로"') +
                  b('↓', 'order-task', i + ',1', 'aria-label="아래로"') +
                  b('수정', 'edit-task', i) +
                  b('삭제', 'delete-task', i)
              )
            )
            .join('') + row(b('루틴 추가', 'new-task'))
        : row(b('평일 루틴을 복사해 주말 루틴 만들기', 'weekend'))) +
      '<small>루틴을 한 번 체크하면 그날의 목록이 기록됩니다. 목록 변경은 다음 새 기록부터 적용됩니다.</small></details>' +
      '<details><summary>이용 시간과 소리</summary>' +
      form(
        'settings',
        row(
          label('아침 시작', field('morning', 'time', s.morning, 'required')) +
            label(
              '저녁 시작',
              field('evening', 'time', s.evening, 'required')
            ) +
            label('게임 시작', field('start', 'time', s.start, 'required')) +
            label('게임 종료', field('end', 'time', s.end, 'required'))
        ) +
          row(
            check('override', s.override) +
              check('sound', s.sound) +
              check('music', s.music)
          )
            .replace('override <', '잠금 예외 <')
            .replace('sound <', '효과음 <')
            .replace('music <', '배경음악 <')
      ) +
      '</details>' +
      '<details><summary>부모 PIN</summary><p>이 기기 브라우저에서 부모 메뉴 접근을 제한하는 PIN입니다.</p>' +
      form(
        'change-pin',
        row(
          field(
            'PIN',
            'password',
            s.pin,
            'inputmode="numeric" pattern="[0-9]{4,8}" placeholder="4~8자리, 비우면 해제"'
          )
        )
      ) +
      '</details>' +
      '<details><summary>실제 보상 상점</summary>' +
      S.state.rewards
        .map((t, i) =>
          row(
            `<span>${e(t.name)} · ${t.cost} 별</span>` +
              b('수정', 'edit-reward', i) +
              b('삭제', 'delete-reward', i)
          )
        )
        .join('') +
      row(b('보상 추가', 'new-reward')) +
      S.state.orders
        .filter((t) => t.status === '승인 대기')
        .map((t) =>
          row(
            e(t.name) +
              b('승인', 'approve', t.id) +
              b('취소', 'cancel-order', t.id)
          )
        )
        .join('') +
      '</details>'
  );
}
function tasks() {
  const g = settingGroup.split('-').at(-1);
  return settingGroup.startsWith('weekend')
    ? S.state.settings.weekend[g]
    : S.state[g];
}
function editList(kind, i) {
  const task = kind === 'task',
    list = task ? tasks() : S.state.rewards,
    x = list[i] || {};
  dialog(
    heading(task ? '생활습관 퀘스트' : '생활 보상') +
      form(
        kind,
        row(
          field('name', 'text', x.name, 'required maxlength="60"') +
            field(
              'amount',
              'number',
              task ? (x.value ?? 10) : (x.cost ?? 100),
              'required min="0" max="10000"'
            )
        ) + `<input type="hidden" name="i" value="${i}">`
      )
  );
}
function editEvent(id = '') {
  const t = (S.state.events[selected] || []).find((t) => t.id === id) || {};
  dialog(
    heading('일정') +
      form(
        'event',
        row(
          field('name', 'text', t.name, 'required maxlength="100"') +
            field('time', 'time', t.time)
        ) + field('id', 'hidden', id)
      )
  );
}
function download(name, source) {
  const a = document.createElement('a');
  a.href = source;
  a.download = name;
  a.click();
  if (source.startsWith('blob:'))
    setTimeout(() => URL.revokeObjectURL(source), 2000);
}
function navigate(key) {
  if (key === 'house' && !S.unlocked()) {
    notify('현재 시간대 퀘스트를 마치면 집에서 놀 수 있어요.');
    return;
  }
  mini = null;
  view = key;
  viewPhase = '';
  close();
  $('toast').textContent = '';
  if (key !== 'house') stopMusic();
  if (key === 'settings') parent = !S.state.settings.pin;
  render(true);
}
function quest(btn, id) {
  const g = viewPhase || S.phase(),
    d = S.day();
  if (d.done.includes(id) && !confirm('완료 표시를 취소할까요?')) return;
  const from = btn.getBoundingClientRect(),
    result = S.toggle(id, g);
  render();
  if (!result || result.removed) return;
  flash();
  if (result.fresh || result.bonus) {
    const to = $('star-target').getBoundingClientRect(),
      count = result.bonus ? 12 : 3;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.className = 'spark';
      spark.textContent = '✦';
      const x = from.x + from.width * 0.5 + Math.random() * 32 - 16,
        y = from.y + from.height * 0.5 + Math.random() * 30 - 15;
      spark.style.left = x + 'px';
      spark.style.top = y + 'px';
      spark.style.setProperty('--dx', to.x + to.width * 0.5 - x + 'px');
      spark.style.setProperty('--dy', to.y - y + 'px');
      document.body.append(spark);
      setTimeout(() => spark.remove(), 1000);
    }
  }
  if (result.bonus) {
    fanfare();
    dialog(
      heading('모험 완료!') +
        `<div class="gift"><img src="./assets/gift.webp" alt="선물 상자"><p>보너스 30별을 받았어요.</p>${b('집으로 가기', 'nav', 'house', 'class="primary"')}</div>`
    );
  } else if (result.fresh) notify(`+${result.value} 별 · +${result.value} XP`);
}
function cook(action = 'cook') {
  if (view !== 'house' || room !== 'kitchen' || !S.unlocked()) return;
  if (action === 'cook') {
    dialog(
      heading('조리대') +
        row(
          b('과일 자르기', 'recipe', 'fruit') +
            b('샌드위치 만들기', 'recipe', 'sandwich') +
            b('팬케이크 굽기', 'mini', 4) +
            b('케이크 꾸미기', 'recipe', 'cake')
        )
    );
    return;
  }
  dialog(
    heading('<span class="recipe-title"></span>') +
      '<p class="recipe-hint"></p><div class="recipe-board"></div>' +
      row(
        '<button class="ingredient" aria-label="끌어 놓을 재료"><img src="./assets/berry.webp" alt=""></button><button class="recipe-assist">한 단계 진행</button><b class="recipe-count">0 / 3</b>' +
          b('식탁에 차리기', 'recipe-serve', '', 'disabled')
      )
  );
  recipe(
    $('dialog-content'),
    action,
    () => {
      close();
      studio.serve(action);
    },
    tone
  );
}
function miniIntro(i) {
  dialog(
    heading(games[i][0]) +
      `<p>${games[i][1]}</p><p>최고 기록 ${S.state.pet.records[i] || 0}</p>` +
      b('시작', 'mini-start', i, 'class="primary"')
  );
}
async function miniStart(i) {
  if (!S.unlocked()) return navigate('home');
  if (!world) {
    $('world').hidden = false;
    world = await mount();
  }
  if (!S.unlocked()) return navigate('home');
  close();
  mini = i;
  render(true);
  world.touch.clear(true, true);
  world.useMiniFriend(studio.miniPortrait(S.state.selected));
  if (i >= 3) {
    world.actor.x = world.shadow.x = world.scale.width * 0.19;
    world.actor.setScale(0.8);
  }
  const canvas = document.querySelector('#world canvas');
  canvas.focus();
  play(
    world,
    i,
    (score, t) => {
      const v = $('mini-score');
      if (v) v.textContent = `${score}점 · ${t}초`;
    },
    (score) => {
      world.react('joy', 1600);
      dialog(
        heading('놀이 결과') +
          `<p>${games[i][0]} · ${score}점</p><p>최고 기록 ${S.state.pet.records[i]}점</p>` +
          row(
            b('다시 하기', 'mini-start', i) + b('집으로 돌아가기', 'mini-exit')
          )
      );
    }
  );
}
const handlers = {
  visitors:()=>visitors(dialog,heading,id=>{render(true);const f=studio.friends[id];if(!f.walk){const dest=f.root.position.clone();f.root.position.x+=1.3;f.walk={dest}}notify(names[id]+'와 함께 놀아요')}),
  'quick-look':()=>quickLook(studio,()=>editor(studio,dialog,heading)),
  fit: () => editor(studio, dialog, heading),
  zoom: () => {
    studio.zoom = !studio.zoom;
    studio.cameraAt();
  },
  hint: () => {
    (S.state.settings.seen ??= {})[room] = true;
    S.save();
    render();
  },
  assist: () =>
    dialog(
      heading('조작 도움') +
        '<p>몸통을 잡아 자리에 놓고, 머리를 문질러 쓰다듬어요. 세로 화면에서는 빈 바닥을 밀어 양옆을 볼 수 있어요.</p>' +
        row(
          Object.keys(studio.friends)
            .map((id) => b(names[id], 'friend', id))
            .join('')
        ) +
        row(
          Object.keys(studio.room.seats)
            .map((k) =>
              b(
                {
                  schoolseat:'학교 의자',sofa: '소파',
                  tub: '욕조',
                  bed: '침대',
                  swing: '그네',
                  toilet: '변기'
                }[k] + '에 놓기',
                'seat',
                k
              )
            )
            .join('')
        ) +
        row(
          b('쓰다듬기', 'assist-action', 'pet') +
            (room === 'kitchen'
              ? b('딸기 주기', 'assist-action', 'berry') +
                b('물 주기', 'assist-action', 'water')
              : '') +
            b('그래픽 품질 전환', 'quality') +
            (room === 'wardrobe' ? b('코디 편집', 'fit') : '')
        )
    ),
  'assist-action': (action) => {
    studio.assist(action);
    close();
  },
  friend: (id) => {
    studio.select(id);
    close();
  },
  seat: (k) => {
    studio.sit(studio.current(), k);
    close();
  },
  quality: () => {
    S.state.settings.quality =
      S.state.settings.quality === 'high' ? 'normal' : 'high';
    S.save();
    studio.resize();
    close();
  },
  nav: navigate,
  close,
  phase: (v) => {
    viewPhase = v;
    render();
  },
  quest: (v, btn) => quest(btn, v),
  room: (v) => {
    room = v;
    mini = null;
    close();
    render(true);
  },
  month: (v) => {
    month.setMonth(month.getMonth() + Number(v));
    render();
  },
  date: (v) => {
    selected = v;
    render();
  },
  'event-new': () => editEvent(),
  'event-edit': editEvent,
  'event-delete': (v) => {
    if (confirm('이 일정을 삭제할까요?')) {
      S.state.events[selected] = S.state.events[selected].filter(
        (t) => t.id !== v
      );
      changed();
    }
  },
  'buy-item': (v) => {
    const [name, cost, l] = inventory[v],
      p = S.state.pet;
    if (S.level() < l || p.inventory.includes(name)) return;
    if (S.stars() < cost) return notify('별을 조금 더 모아 주세요.');
    p.spent = (p.spent || 0) + cost;
    p.inventory.push(name);
    changed();
  },
  'buy-real': (v) => {
    const t = S.state.rewards.find((t) => t.id === v);
    if (!t || S.stars() < t.cost) return notify('별을 조금 더 모아 주세요.');
    if (!confirm(t.name + ' 보상을 신청할까요?')) return;
    S.state.orders.push({
      ...t,
      id: S.uid(),
      date: S.date(),
      status: '승인 대기'
    });
    changed();
    notify('교환을 신청했어요.');
  },
  'parent-close': () => {
    parent = false;
    navigate('home');
  },
  'setting-group': (v) => {
    settingGroup = v;
    render();
  },
  weekend: () => {
    S.state.settings.weekend = JSON.parse(
      JSON.stringify({ morning: S.state.morning, evening: S.state.evening })
    );
    changed();
  },
  'new-task': () => editList('task', -1),
  'edit-task': (v) => editList('task', Number(v)),
  'delete-task': (v) => {
    const list = tasks();
    if (list.length === 1)
      return notify('시간대마다 루틴이 하나 이상 필요해요.');
    if (confirm('이 루틴을 삭제할까요?')) {
      list.splice(v, 1);
      changed();
    }
  },
  'order-task': (v) => {
    const [i, j] = v.split(',').map(Number),
      list = tasks();
    if (list[i + j]) {
      [list[i], list[i + j]] = [list[i + j], list[i]];
      changed();
    }
  },
  'new-reward': () => editList('reward', -1),
  'edit-reward': (v) => editList('reward', Number(v)),
  'delete-reward': (v) => {
    if (confirm('이 보상을 삭제할까요?')) {
      S.state.rewards.splice(v, 1);
      changed();
    }
  },
  approve: (v) => status(v, '승인'),
  'cancel-order': (v) => status(v, '취소'),
  backup: () =>
    download(
      `daily-adventure-${S.date()}.json`,
      URL.createObjectURL(
        new Blob([JSON.stringify(S.state, null, 2)], {
          type: 'application/json'
        })
      )
    ),
  restore: () => $('restore-input').click(),
  reset: () => {
    if (confirm('현재 기록을 모두 초기화할까요?')) {
      S.replace(null);
      navigate('home');
    }
  },
  recipe: cook,
  inventory: () =>
    dialog(
      heading('수집 도감') +
        `<p>꽃 ${S.state.pet.flowers}송이 · 놀이 동전 ${S.state.pet.coins}개</p><ul>${S.state.pet.inventory
          .filter((n) => !inventory.some((x) => x[0] === n))
          .map((n) => `<li>${e(n)} · 달성 보상</li>`)
          .join(
            ''
          )}${inventory.map(([n, , , k]) => `<li>${n} · ${S.state.pet.inventory.includes(n) ? '보유' : '미수집'} ${furnitureSizes[k] && S.state.pet.inventory.includes(n) ? b('이 방에 놓기', 'place', k, 'aria-label="' + n + ' 이 방에 놓기"') + ((S.state.pet.furniture[room] || []).some((i) => i.key === k) ? b('치우기', 'remove-furniture', k) : '') : ''}</li>`).join('')}</ul>`
    ),
  place: (key) => {
    if (!S.unlocked() || !rooms[room]) return;
    const p = S.state.pet;
    const item = inventory.find(([, , , k]) => k === key);
    if (!item || !furnitureSizes[key] || !p.inventory.includes(item[0])) return;
    const furniture = (p.furniture ??= {});
    for (const [r, items] of Object.entries(furniture))
      furniture[r] = items.filter((a) => a.key !== key);
    (furniture[room] ??= []).push({ key, x: 0.65, y: 0.71 });
    close();
    S.save();
    render(true);
    notify('소품을 끌어 원하는 자리에 놓으세요.');
  },
  'remove-furniture': (key) => {
    S.state.pet.furniture[room] = (S.state.pet.furniture[room] || []).filter(
      (i) => i.key !== key
    );
    S.save();
    close();
    render(true);
  },
  minis: () =>
    dialog(
      heading('함께 놀기') +
        `<div class="item-list">${games.map(([n], i) => b(n, 'mini', i)).join('')}</div>`
    ),
  mini: (v) => miniIntro(Number(v)),
  'mini-start': (v) => miniStart(Number(v)),
  'mini-exit': () => {
    mini = null;
    close();
    render(true);
  }
};
function status(v, next) {
  const t = S.state.orders.find((t) => t.id === v);
  if (t) {
    t.status = next === '승인' ? '승인 완료' : next;
    changed();
  }
}
function changed() {
  S.save();
  render();
}
document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('button[data-act]');
  if (!btn) return;
  handlers[btn.dataset.act]?.(btn.dataset.value, btn);
});
document.addEventListener('submit', (ev) => {
  const f = ev.target;
  if (!f.dataset.form) return;
  ev.preventDefault();
  const p = Object.fromEntries(new FormData(f)),
    s = S.state.settings;
  switch (f.dataset.form) {
    case 'pin':
      if (p.PIN === s.pin) {
        parent = true;
        render();
      } else notify('PIN을 다시 확인해 주세요.');
      return;
    case 'change-pin':
      s.pin = p.PIN;
      break;
    case 'settings':
      if (p.morning === p.evening)
        return notify('아침과 저녁의 시작 시각을 다르게 설정해 주세요.');
      Object.assign(s, {
        morning: p.morning,
        evening: p.evening,
        start: p.start,
        end: p.end,
        override: !!p.override,
        sound: !!p.sound,
        music: !!p.music
      });
      if (!s.music) stopMusic();
      break;
    case 'task':
    case 'reward': {
      const task = f.dataset.form === 'task',
        list = task ? tasks() : S.state.rewards,
        i = Number(p.i);
      if (!p.name.trim()) return;
      const v = {
        id: list[i]?.id || S.uid(),
        name: p.name.trim(),
        [task ? 'value' : 'cost']: Number(p.amount)
      };
      if (i < 0) list.push(v);
      else list[i] = v;
      break;
    }
    case 'event': {
      if (!p.name.trim()) return;
      const list = (S.state.events[selected] ??= []),
        i = list.findIndex((v) => v.id === p.id),
        v = { id: p.id || S.uid(), name: p.name.trim(), time: p.time };
      if (i === -1) list.push(v);
      else list[i] = v;
      break;
    }
  }
  close();
  changed();
});
document.addEventListener('change', async (ev) => {
  const t = ev.target;
  if (t.id === 'restore-input' && t.files[0]) {
    try {
      const raw = JSON.parse(await t.files[0].text());
      S.normalize(raw);
      if (confirm('현재 게임 기록을 백업의 내용으로 바꿀까요?')) {
        S.replace(raw);
        navigate('home');
        notify('백업을 불러왔어요.');
      }
    } catch (err) {
      notify(err.message);
    }
    t.value = '';
  }
});
document.addEventListener('save-error', (ev) =>
  notify('저장 오류 · ' + ev.detail)
);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    settleCare();
    if (view === 'house' && !S.unlocked()) navigate('home');
  }
});
studio = new Studio($('studio'), updateHUD, notify);
studio.onCook = cook;
S.save();
render();
if (S.issue)
  notify(
    '저장 데이터를 읽는 중 문제가 생겼어요. 부모 설정에서 백업을 확인해 주세요.'
  );
let timeKey = S.date() + S.phase();
function settleCare() {
  const now = Date.now();
  let changed = false;
  for (const p of Object.values(S.state.friends)) {
    const previous = p.lastCareAt ?? now;
    const elapsed = Math.max(
      0,
      Math.min(12, Math.floor((now - previous) / 3600000))
    );
    if (p.lastCareAt === undefined) {
      p.lastCareAt = now;
      changed = true;
      continue;
    }
    if (elapsed) {
      [2, 2, 1, 1, p.sleep ? -2 : 1, 1].forEach(
        (n, i) =>
          (p.stats[i] = Math.max(20, Math.min(100, p.stats[i] - elapsed * n)))
      );
      p.lastCareAt = now;
      changed = true;
    }
  }
  if (changed) S.save();
}
settleCare();
setInterval(() => {
  const k = S.date() + S.phase();
  if (view === 'house' && !S.unlocked()) {
    navigate('home');
    notify('현재 시간대의 퀘스트를 확인해 주세요.');
  }
  if (k !== timeKey) {
    timeKey = k;
    viewPhase = '';
    settleCare();
    if (view === 'home') render();
  }
  updateHUD();
}, 1500);
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});

export { studio };

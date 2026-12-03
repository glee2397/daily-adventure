import { legacyLook, names } from './studio/friends.js';
export const KEY = 'dailyAdventure.v3';
export const date = (d = new Date()) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2);
const tasks = (group, names) =>
  names.split('|').map((name, i) => ({ name, id: group + i, value: 10 }));
const defaults = () => ({
  version: 3,
  morning: tasks(
    'am',
    '스스로 일어나기|화장실 다녀오기|세수하고 양치하기|옷 갈아입기|아침밥 먹기|가방과 준비물 챙기기'
  ),
  evening: tasks(
    'pm',
    '가방과 외투 정리하기|숙제하기|정해진 공부하기|책 읽기|내일 준비물 챙기기|씻고 양치하기|잠옷 입고 잠자리 준비하기'
  ),
  days: {},
  events: {},
  orders: [],
  rewards: [
    ['원하는 놀이 선택권', 300],
    ['가족 보드게임 선택권', 500],
    ['주말 영화 선택권', 700],
    ['주말 특별 활동 선택권', 1500]
  ].map(([name, cost], i) => ({ id: 'reward' + i, name, cost })),
  settings: {
    morning: '00:00',
    evening: '12:00',
    start: '00:00',
    end: '23:59',
    override: false,
    sound: true,
    music: true,
    pin: '',
    weekend: null
  },
  pet: {
    stats: [80, 80, 80, 80, 80, 80],
    furniture: {},
    look: { dress: '#f4a9ca', blush: '#f5a5b5', style: 'none', decor: [] },
    sleep: false,
    coins: 0,
    flowers: 0,
    outfits: [],
    inventory: [],
    records: {},
    garden: {}
  }
});
const record = (x) => x && typeof x === 'object' && !Array.isArray(x);
const list = (x, valid) => Array.isArray(x) && x.every(valid);
const named = (x) =>
  record(x) && typeof x.id === 'string' && typeof x.name === 'string';
const amounts = (x) => Number.isInteger(x) && x >= 0;
const validTasks = (a) =>
  list(a, (x) => named(x) && (x.value === undefined || amounts(x.value)));
export function normalize(raw) {
  if (
    !record(raw) ||
    !validTasks(raw.morning) ||
    !validTasks(raw.evening) ||
    !record(raw.days)
  )
    throw Error('저장 형식을 확인해 주세요.');
  if (raw.version > 3) throw Error('더 최신 버전에서 만든 저장입니다.');
  const base = defaults();
  const p = {
    ...base.pet,
    ...raw.pet,
    look: { ...base.pet.look, ...raw.pet?.look }
  };
  const s = {
    ...base,
    ...raw,
    version: 3,
    settings: { ...base.settings, ...raw.settings },
    pet: p
  };
  for (const d of Object.values(s.days)) {
    if (
      !record(d) ||
      !validTasks(d.morning) ||
      !validTasks(d.evening) ||
      !['done', 'earned', 'bonus'].every((k) =>
        list(d[k], (x) => typeof x === 'string')
      )
    )
      throw Error('루틴 기록이 손상되었습니다.');
    d.values ??= Object.fromEntries(d.earned.map((id) => [id, 10]));
    if (!record(d.values) || !Object.values(d.values).every(amounts))
      throw Error('퀘스트 보상 기록이 손상되었습니다.');
  }
  if (
    p.stats?.length !== 6 ||
    !list(p.stats, (n) => Number.isFinite(n) && n >= 0 && n <= 100)
  )
    throw Error('캐릭터 상태 기록이 손상되었습니다.');
  if (
    !list(s.orders, (o) => named(o) && amounts(o.cost)) ||
    !list(s.rewards, (o) => named(o) && amounts(o.cost)) ||
    !record(s.events) ||
    !Object.values(s.events).every((a) =>
      list(a, (o) => named(o) && typeof o.time === 'string')
    )
  )
    throw Error('일정 또는 보상 기록이 손상되었습니다.');
  if (
    !list(
      p.look.decor,
      (o) =>
        record(o) &&
        typeof o.key === 'string' &&
        ['x', 'y', 'size', 'angle'].every((k) => Number.isFinite(o[k]))
    ) ||
    !list(p.inventory, (o) => typeof o === 'string') ||
    !list(p.outfits, record) ||
    !record(p.garden) ||
    !record(p.records)
  )
    throw Error('육성 기록이 손상되었습니다.');
  if (
    !record(p.furniture) ||
    !Object.values(p.furniture).every((items) =>
      list(
        items,
        (o) =>
          record(o) &&
          typeof o.key === 'string' &&
          [o.x, o.y].every(Number.isFinite)
      )
    )
  )
    throw Error('방 배치 기록이 손상되었습니다.');
  if (!/^#[a-f0-9]{6}$/i.test(p.look.blush)) p.look.blush = base.pet.look.blush;
  if (/^#[a-f0-9]{6}$/i.test(p.look.dress) === false)
    p.look.dress = base.pet.look.dress;
  const points = Object.values(s.days).reduce(
    (sum, d) =>
      sum +
      d.earned.reduce((n, id) => n + (d.values[id] ?? 10), 0) +
      30 * d.bonus.length,
    0
  );
  s.friends ??= {};
  if (!record(s.friends)) throw Error('친구 기록 손상');
  for (const [i, id] of ['cream', 'blue', 'gold'].entries()) {
    if (!s.friends[id] && points >= i * 300) s.friends[id] = newFriend(id, p);
  }
  for(const id of Object.keys(s.friends)){
    if(!Object.hasOwn(names,id))throw Error('친구 종류를 확인해 주세요.');
    const f = s.friends[id];
    if (!f) continue;
    if (
      !record(f) ||
      !Array.isArray(f.stats) ||
      f.stats.length !== 6 ||
      !f.stats.every((n) => Number.isFinite(n) && n >= 0 && n <= 100) ||
      !record(f.look) ||
      !Array.isArray(f.look.decor) ||
      !Array.isArray(f.outfits) ||
      !Number.isFinite(f.bond)
    )
      throw Error('친구별 기록 손상');
  }
  for (const f of Object.values(s.friends)) {
    const validLook = (l) =>
      record(l) &&
      Array.isArray(l.decor) &&
      l.decor.every(
        (a) =>
          record(a) &&
          typeof a.key === 'string' &&
          ['x', 'y', 'size', 'angle'].every((k) => Number.isFinite(a[k]))
      ) &&
      ['color', 'blush', 'lipColor', 'hairColor'].every((k) =>
        /^#[a-f0-9]{6}$/i.test(l[k])
      ) &&
      ['left', 'right', 'lip'].every(
        (k) => Number.isFinite(l[k]) && l[k] >= 0 && l[k] <= 1
      );
    if (!validLook(f.look) || !f.outfits.every(validLook))
      throw Error('친구의 코디 기록이 손상되었습니다.');
    if (!Number.isInteger(f.schoolStars) || f.schoolStars < 0 || f.schoolStars > 3)
      f.schoolStars = 0;
    f.spots ??= {};
    if (
      !record(f.spots) ||
      !Object.values(f.spots).every(
        (s) => record(s) && [s.x, s.z, s.angle].every(Number.isFinite)
      )
    )
      throw Error('친구 위치 기록이 손상되었습니다.');
  }
  if (!Object.hasOwn(names,s.selected) || !s.friends[s.selected])
    s.selected = 'cream';
  if (Array.isArray(s.party)) {
    s.party=[...new Set(s.party)].filter(id=>Object.hasOwn(names,id)&&s.friends[id]).slice(0,3);
    if(!s.party.length)s.party=['cream'];
    if(!s.party.includes(s.selected))s.selected=s.party[0];
  }
  return s;
}
export let issue = '';
function newFriend(id, p) {
  const first = id === 'cream';
  return {
    stats: first ? [...p.stats] : [80, 80, 80, 80, 80, 80],
    look: legacyLook(first ? p.look : {}),
    outfits: first ? p.outfits.map(legacyLook) : [],
    bond: 0,
    introduced: id === 'cream',
    spots: {}
  };
}
function load() {
  for (const key of [
    KEY,
    KEY + '.previous',
    'dailyAdventure.v2',
    'dailyAdventure.v2.previous',
    'dailyAdventure.v1'
  ]) {
    const text = localStorage.getItem(key);
    if (!text) continue;
    try {
      return normalize(JSON.parse(text));
    } catch (e) {
      issue = e.message;
      if (key === KEY) {
        try {
          localStorage.setItem(KEY + '.damaged', text);
        } catch {}
      }
    }
  }
  return normalize(defaults());
}
export let state = load();
export function invite(id){
 if(!Object.hasOwn(names,id))return false;
 if(!state.friends[id]&&!['moss','lilac','coral'].includes(id))return false;
 state.friends[id]??=newFriend(id,state.pet);
 const party=visibleFriends().filter(k=>k!==id);
 state.party=[...party.slice(0,2),id];state.selected=id;save();return true;
}
export function visibleFriends(){
 return Array.isArray(state.party)?[...new Set(state.party)].filter(k=>Object.hasOwn(names,k)&&state.friends[k]).slice(0,3):Object.keys(names).filter(k=>state.friends[k]).slice(0,3)
}
export function unlockFriends() {
  for (const [i, id] of ['cream', 'blue', 'gold'].entries())
    if (level() > i && !state.friends[id])
      state.friends[id] = newFriend(id, state.pet);
}
export function save() {
  try {
    unlockFriends();
    const old = localStorage.getItem(KEY);
    if (old) {
      let valid = false;
      try {
        normalize(JSON.parse(old));
        valid = true;
      } catch {}
      if (valid) localStorage.setItem(KEY + '.previous', old);
    }
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    document.dispatchEvent(
      new CustomEvent('save-error', { detail: e.message })
    );
    return false;
  }
}
export function replace(raw) {
  state = normalize(raw || defaults());
  issue = '';
  return save();
}
export function clock(d = new Date()) {
  return [d.getHours(), d.getMinutes()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
export function phase(d = new Date()) {
  const t = clock(d),
    { morning, evening } = state.settings;
  const am =
    morning < evening
      ? t >= morning && t < evening
      : t >= morning || t < evening;
  return am ? 'morning' : 'evening';
}
export function plan(d = new Date()) {
  return [0, 6].includes(d.getDay()) && state.settings.weekend
    ? state.settings.weekend
    : state;
}
export function day(d = new Date(), create = false) {
  const k = date(d),
    p = plan(d);
  if (create && !state.days[k])
    state.days[k] = {
      morning: p.morning.map((t) => ({ ...t })),
      evening: p.evening.map((t) => ({ ...t })),
      done: [],
      earned: [],
      bonus: [],
      values: {}
    };
  return (
    state.days[k] || {
      morning: p.morning,
      evening: p.evening,
      done: [],
      earned: [],
      bonus: [],
      values: {}
    }
  );
}
export const complete = (d, g) =>
  d[g].length > 0 && d[g].every((t) => d.done.includes(t.id));
export const ratio = (d) =>
  d
    ? [...d.morning, ...d.evening].filter((t) => d.done.includes(t.id)).length /
      Math.max(1, d.morning.length + d.evening.length)
    : 0;
export function unlocked(d = new Date()) {
  const { start, end, override } = state.settings,
    t = clock(d);
  return (
    override ||
    ((start <= end ? t >= start && t <= end : t >= start || t <= end) &&
      complete(day(d), phase(d)))
  );
}
export const xp = () =>
  Object.values(state.days).reduce(
    (x, d) =>
      x +
      d.earned.reduce((sum, id) => sum + (d.values[id] ?? 10), 0) +
      d.bonus.length * 30,
    0
  );
export const level = () => 1 + Math.floor(xp() / 300);
export const stars = () =>
  xp() -
  state.orders
    .filter((o) => o.status !== '취소')
    .reduce((a, o) => a + Number(o.cost), 0) -
  (state.pet.spent || 0);
export function toggle(id, g) {
  const d = day(new Date(), true),
    t = d[g].find((t) => t.id === id);
  if (!t) return;
  if (d.done.includes(id)) {
    d.done = d.done.filter((x) => x !== id);
    save();
    return { removed: true };
  }
  d.done.push(id);
  const fresh = !d.earned.includes(id);
  if (fresh) {
    d.earned.push(id);
    d.values[id] = t.value ?? 10;
  }
  const bonus = complete(d, g) && !d.bonus.includes(g);
  if (bonus) d.bonus.push(g);
  if (complete(d, 'morning') && complete(d, 'evening')) {
    const inventory = state.pet.inventory;
    if (!inventory.includes('별빛 리본')) inventory.push('별빛 리본');
    const count = Object.values(state.days).filter(
      (day) => ratio(day) === 1
    ).length;
    for (const [at, name] of [
      [3, '새싹 배지'],
      [7, '한 주의 왕관'],
      [14, '숲의 안전지기']
    ]) {
      if (count >= at && !inventory.includes(name)) inventory.push(name);
    }
  }
  save();
  return { fresh, bonus, value: d.values[id] };
}

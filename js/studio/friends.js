import { group, oval, lathe, box, loop, shell, line, bow, bloom } from './forms.js';
export const names = { cream: '보늬', blue: '여울', gold: '해솔', moss:'풀콩', lilac:'포롱', coral:'자몽' };
const fur = { cream: 0xffefd6, blue: 0xa4d1d0, gold: 0xffe198, moss:0xb9d58f, lilac:0xcfbde5, coral:0xf5b5a3 };
const silhouettes = {
  cream: { head: [1.10, 0.88, 1], belly: [0.49, 0.50, 0.39], lift: 0.052 },
  blue: { head: [0.95, 0.92, 0.95], belly: [0.40, 0.55, 0.34], lift: 0.031 },
  gold: { head: [0.86, 1.10, 0.98], belly: [0.48, 0.51, 0.36], lift: 0.119 }
};
const visitorSilhouette = { head: [1, 1, 1], belly: [0.46, 0.54, 0.375], lift: 0.063 };

export function legacyLook(l = {}) {
  const style = l.style || 'none';
  return {
    top: ['knit', 'blouse', 'shirt'].includes(style) ? style : '',
    bottom: l.bottom || (['pants', 'skirt'].includes(style) ? style : ''),
    one: ['dress', 'party', 'animal', 'season', 'pajama'].includes(style)
      ? style
      : '',
    outer: ['jacket', 'coat'].includes(style) ? style : '',
    shoes: l.shoes || '',
    color: l.dress || '#8ba998',
    decor: l.decor?.length
      ? l.decor
      : [
          ...(l.hat && l.hat !== 'none'
            ? [
                {
                  key: l.hat,
                  x: 0.17,
                  y: -0.34,
                  size: 0.24,
                  angle: l.angle || 0
                }
              ]
            : []),
          ...(l.extra && l.extra !== 'none'
            ? [
                {
                  key:
                    {
                      '👜': 'bag',
                      '🪄': 'wand',
                      '🌷': 'flower',
                      '💎': 'badge'
                    }[l.extra] || 'badge',
                  x: 0.3,
                  y: 0.21,
                  size: 0.2,
                  angle: 0
                }
              ]
            : [])
        ],
    blush: l.blush || '#ed9596',
    left: l.makeup === '볼터치' ? 0.7 : 0.15,
    right: l.makeup === '볼터치' ? 0.7 : 0.15,
    lip: l.makeup === '립스틱' ? 0.8 : 0,
    lipColor: '#bd686c',
    effect: l.makeup || '',
    hair: 'fur',
    hairColor: '#b88963'
  };
}
export const sets = {
  uniform: {
    top: 'blouse',
    outer: 'vest',
    bottom: 'skirt',
    one: '',
    socks: true,
    shoes: 'loafers',
    tie: true,
    color: '#426b68'
  },
  knit: {
    top: 'knit',
    bottom: 'skirt',
    outer: '',
    one: '',
    shoes: '',
    socks: false,
    tie: false,
    color: '#b6c799'
  },
  pajama: {
    one: 'pajama',
    top: '',
    outer: '',
    bottom: '',
    shoes: '',
    tie: false,
    socks: false,
    color: '#a8bddd'
  }
};
export function friend(p, id, data) {
  const root = group(p),
    body = group(root),
    head = group(body, 0, 1.28, 0.015),
    arms = [],
    legs = [],
    eyes = [],
    ears = [],
    cheeks = [];
  const l = data.look,
    c = /^#[a-f0-9]{6}$/i.test(l.furColor||'')?l.furColor:fur[id],
    ink = 0x3d3030,
    silhouette = silhouettes[id] || visitorSilhouette,
    belly = oval(body, c, 0, 0.67, 0, ...silhouette.belly);
  head.scale.set(...silhouette.head);
  root.userData.hit = { kind: 'friend', id };
  head.userData.hit = { kind: 'head', id };
  for (const k of [-1, 1]) {
    const leg = group(body, k * 0.218, 0.34, 0);
    legs.push(leg);
    oval(leg, c, 0, -0.13, 0.02, 0.154, 0.212, 0.17);
    const arm = group(body, k * 0.395, 0.89, 0);
    arms.push(arm);
    oval(arm, c, k * 0.048, -0.17, 0.025, 0.132, 0.228, 0.137).rotation.z =
      k * 0.12;
    const ear = group(head, k * 0.39, 0.39, -0.07);
    ears.push(ear);
  }
  const shape = l.shape || ({ moss: 'sprout', coral: 'floppy', lilac: 'feather' }[id]) || 'round';
  const speciesEars = shape === 'round';
  for (const [i, k] of [-1, 1].entries()) {
    const ear = ears[i];
    if (id === 'blue' && speciesEars) {
      ear.position.set(k * 0.34, 0.39, -0.065);
      ear.rotation.z = k * (i === 0 ? -0.40 : -0.20);
      const catEar = lathe(ear, 0x559c9f, [[0, 0], [0.17, 0.025], [0.162, 0.095], [0.12, 0.22], [0.062, 0.31], [0.026, 0.335], [0, 0.342]]);
      catEar.scale.z = 0.7;
      oval(ear, 0xf1b5b3, 0, 0.149, 0.085, 0.073, 0.118, 0.025);
    } else if (id === 'gold' && speciesEars) {
      ear.position.set(k * 0.217, 0.42, -0.075);
      ear.rotation.z = i === 0 ? 0.14 : -0.20;
      oval(ear, c, 0, 0.21, 0, 0.113, 0.30, 0.098);
      oval(ear, 0xe7a495, 0, 0.22, 0.084, 0.056, 0.213, 0.024);
      if (i === 1) {
        const tip = oval(ear, c, 0.061, 0.433, 0.013, 0.097, 0.132, 0.092);
        tip.rotation.z = -0.69;
      }
    } else {
      ear.rotation.z = -k * 0.34;
      oval(ear, c, 0, 0.067, 0, 0.157, 0.137, 0.12);
      oval(ear, 0xe8a699, 0, 0.088, 0.097, 0.084, 0.071, 0.03);
    }
  }
  let tail;
  if (id === 'blue') {
    tail = group(body, 0.24, 0.43, -0.28);
    line(tail, 0x559c9f, [[0, 0, 0], [0.19, 0.02, -0.12], [0.36, 0.14, -0.17], [0.41, 0.34, -0.13]], 0.087);
    oval(tail, 0x559c9f, 0.41, 0.34, -0.13, 0.085, 0.084, 0.085);
  }
  if (id === 'gold') oval(body, 0xfff1c8, 0.30, 0.41, -0.29, 0.168, 0.145, 0.135);
  if(shape==='sprout'){
    for(const k of [-1,1])oval(head,0x659e71,k*.085,.54,.04,.08,.15,.044).rotation.z=-k*.67;
  }else if(shape==='floppy'){
    for(const [i,k] of [-1,1].entries()){ears[i].rotation.z=k*1.75;ears[i].scale.set(.95,1.55,1)}
  }else if(shape==='feather'){
    for(const k of [-1,0,1])oval(head,c,k*.112,.46,.03,.094,.153,.077).rotation.z=-k*.47;
  }
  if(id==='coral')for(const k of [-1,1])line(head,0x97685c,[[k*.34,.17,.32],[k*.29,.21,.349]],.015);
  if(id==='lilac')for(const k of [-1,1])oval(body,0xe4d5ef,k*.41,.69,-.13,.17,.21,.093).rotation.z=k*.24;
  if(id==='moss')bloom(body,0xffdfa1,.30,.80,.24,.6);
  oval(head, c, 0, 0, 0, 0.596, 0.506, 0.459);
  if(id==='lilac'){
    for(const k of [-1,1])oval(head,0xf6e7e6,k*.195,.063,.390,.134,.142,.062);
    oval(head,0xe8a567,0,-.038,.468,.060,.054,.041);
  }
  if(id==='coral'){
    oval(head,0xe49a84,-.208,.079,.389,.14,.129,.058);
    oval(body,0xffe5c5,0,.66,.331,.22,.26,.061);
    oval(body,c,.30,.55,-.30,.17,.11,.17).rotation.z=.48;
  }
  if(id==='moss'){
    oval(body,0x82ac7a,0,.75,-.27,.38,.42,.22);
    for(const k of [-1,1])oval(body,0xf7efb9,k*.15,.77,-.46,.076,.093,.033);
  }
  for (const k of [-1, 1]) {
    oval(
      head,
      id === 'blue' ? 0xf3f0de : c,
      k * 0.26,
      -0.092,
      0.25,
      0.245,
      0.145,
      0.165
    );
    const eye = group(head, k * 0.202, 0.045, 0.433);
    eyes.push(eye);
    oval(eye, ink, 0, 0, 0, 0.042, id === 'blue' ? 0.044 : 0.048, 0.026);
    oval(eye, 0xfff4d7, -0.01, 0.013, 0.023, 0.008, 0.009, 0.008);
    const q = oval(
      head,
      Number.parseInt(l.blush.slice(1), 16),
      k * 0.334,
      -0.094,
      0.409,
      0.081,
      0.038,
      0.014
    );
    q.rotation.y = k * 0.48;
    cheeks.push(q);
    q.scale.multiplyScalar(0.7 + 0.38 * (k < 0 ? l.left : l.right));
    q.visible = (k < 0 ? l.left : l.right) > 0;
  }
  oval(head, ink, 0, -0.034, 0.465, 0.043, 0.03, 0.026);
  for (const k of [-1, 1])
    line(
      head,
      0x91635a,
      [
        [0, -0.063, 0.457],
        [k * 0.027, -0.082, 0.453],
        [k * 0.064, -0.068, 0.452]
      ],
      0.009
    );
  const mouth = oval(
    head,
    l.lip > 0.05 ? l.lipColor : 0xa0645e,
    0,
    -0.101,
    0.45,
    0.046,
    0.019,
    0.014
  );
  if (id === 'cream') {
    for (const k of [-1, 1])
      oval(
        head,
        0xe2be95,
        k * 0.18,
        0.155,
        0.4,
        0.05,
        0.013,
        0.014
      ).rotation.z = k * 0.12;
  }
  if (id === 'blue') {
    for (let j = 0; j < 3; j++)
      oval(
        head,
        0x4f928f,
        (j - 1) * 0.09,
        0.37,
        0.295,
        0.027,
        0.072,
        0.016
      ).rotation.z = (j - 1) * -0.18;
    for (const k of [-1, 1])
      for (let j = 0; j < 2; j++)
        line(
          head,
          0x5b8b83,
          [
            [k * 0.39, -0.07 - j * 0.045, 0.367],
            [k * 0.45, -0.066 - j * 0.061, 0.321],
            [k * 0.48, -0.055 - j * 0.078, 0.286]
          ],
          0.008
        );
  }
  if (id === 'gold') bloom(head, 0xfff4cd, -0.33, 0.355, 0.22, 0.69);
  if (l.hair !== 'fur')
    for (let i = 0; i < (l.hair === 'sprout' ? 2 : 4); i++) {
      const x = (i - 1.5) * 0.108;
      oval(
        head,
        l.hairColor,
        x,
        0.35 + 0.034 * Math.cos(i),
        0.26,
        0.11,
        l.hair === 'wave' ? 0.12 : 0.087,
        0.103
      ).rotation.z = l.hair === 'part' ? -0.6 : i * 0.25;
    }
  const dressed = l.top || l.outer || l.one;
  const skirt = group(body, 0, 0.61, 0);
  if (dressed) belly.visible = false;
  if (dressed) {
    const color = l.top === 'blouse' && !l.outer ? 0xfff7e8 : l.color;
    const hem = l.bottom === 'skirt' ? 0.6 : 0.29;
    const lower =
      l.bottom === 'skirt'
        ? [
            [hem, 0],
            [hem + 0.01, 0.417],
            [hem + 0.025, 0.458]
          ]
        : [
            [0.29, 0],
            [0.33, 0.34],
            [0.4, 0.417],
            [0.53, 0.458]
          ];
    shell(
      body,
      color,
      [
        ...lower,
        [0.66, 0.474],
        [0.79, 0.463],
        [0.89, 0.428],
        [0.99, 0.365],
        [1.045, 0.29],
        [1.05, 0]
      ],
      0.845
    );
    for (const [i, k] of [-1, 1].entries())
      oval(
        arms[i],
        l.outer === 'vest' ? 0xfff4dd : color,
        k * 0.035,
        -0.105,
        0.02,
        0.146,
        0.175,
        0.155
      );
    for (const k of [-1, 1])
      oval(
        body,
        0xfff6e1,
        k * 0.101,
        0.984,
        0.285,
        0.108,
        0.075,
        0.032
      ).rotation.z = -k * 0.47;
    if (l.one === 'pajama') {
      for (const k of [-1, 1])
        for (let j = 0; j < 2; j++)
          bloom(
            body,
            0xf6e7bd,
            k * (0.18 + j * 0.025),
            0.52 + j * 0.21,
            0.345,
            0.22
          );
    }
    if (l.top === 'knit')
      for (let i = -3; i < 4; i++)
        line(
          body,
          0xd4ddbb,
          [
            [i * 0.078, 0.644, 0.395 - i * i * 0.008],
            [i * 0.076 + 0.013, 0.703, 0.393 - i * i * 0.008],
            [i * 0.075, 0.77, 0.384 - i * i * 0.008]
          ],
          0.009
        );
    if (l.outer === 'vest')
      for (const k of [-1, 1])
        line(
          body,
          0xe4c99c,
          [
            [k * 0.214, 0.98, 0.303],
            [k * 0.13, 0.91, 0.358],
            [0, 0.825, 0.398]
          ],
          0.015
        );
    if (l.tie) bow(body, 0xad6069, 0, 0.89, 0.394, 0.68);
    if (l.one === 'pajama')
      for (let j = 0; j < 3; j++)
        oval(body, 0xffe9ba, 0, 0.5 + j * 0.14, 0.385, 0.025, 0.025, 0.014);
  }

  if (l.bottom === 'skirt' || ['dress', 'party', 'season'].includes(l.one))
    shell(
      skirt,
      l.outer === 'vest' ? 0x375859 : l.bottom ? '#ce9791' : l.color,
      [
        [-0.323, 0.497],
        [-0.28, 0.502],
        [-0.045, 0.47],
        [0.032, 0.456]
      ],
      0.875,
      0.031,
      true
    );
  for (const leg of legs) {
    if (l.bottom === 'pants' || l.one === 'pajama')
      oval(leg, l.one ? l.color : 0x526c72, 0, -0.055, 0, 0.171, 0.192, 0.19);
    if (l.socks) oval(leg, 0xfff8e9, 0, -0.16, 0.02, 0.159, 0.146, 0.176);
    if (l.shoes) oval(leg, 0x6d4a3c, 0, -0.231, 0.07, 0.173, 0.111, 0.224);
  }
  for (const [i, a] of (l.decor || []).entries()) {
    const anchor = a.y > 0.1 ? body : head;
    const z = anchor === head ? 0.42 : 0.37;
    const g = group(
      anchor,
      a.x * 1.1,
      anchor === head ? -a.y * 1.05 : 1 - a.y,
      z + i * 0.002
    );
    g.rotation.z = (-a.angle * Math.PI) / 180;
    g.scale.setScalar(a.size * 4);
    if (a.key === 'flower' || a.key === 'clip') bloom(g, 0xf4bb8e, 0, 0, 0);
    else if (a.key === 'glasses') {
      for (const k of [-1, 1]) loop(g, ink, k * 0.14, 0, 0, 0.12, 0.015);
    } else if (a.key === 'bag') box(g, 0xad826a, 0, 0, 0, 0.28, 0.24, 0.12);
    else if (a.key === 'crown' || a.key === 'hat') {
      oval(g, 0xe6bd83, 0, 0, 0, 0.23, 0.11, 0.16);
      if (a.key === 'crown')
        for (const k of [-1, 0, 1])
          oval(g, 0xf7d490, k * 0.12, 0.09, 0, 0.043, 0.085, 0.04);
    } else if (a.key === 'wand') {
      box(g, 0xc89757, 0, 0, 0, 0.033, 0.37, 0.033);
      bloom(g, 0xeec45b, 0, 0.21, 0, 0.55);
    } else if (a.key === 'necklace')
      loop(g, 0xd4aa64, 0, 0.04, 0, 0.172, 0.022);
    else if (a.key === 'badge') bloom(g, 0xeec571, 0, 0, 0, 0.62);
    else bow(g, 0xb97179, 0, 0, 0);
  }
  if (
    ['얼굴 반짝이', '얼굴 스티커', '아이섀도', '눈 주변 장식'].includes(
      l.effect
    )
  )
    bloom(head, 0xe8a8c1, 0.31, 0.112, 0.381, 0.35);
  const hold = group(body, 0, 0.69, 0.42);
  return {
    root,
    body,
    head,
    skirt,
    arms,
    legs,
    eyes,
    ears,
    tail,
    cheeks,
    mouth,
    hold,
    id,
    data,
    pose: 'stand',
    action: '',
    until: 0,
    angle: 0
  };
}
const expressions = {
  cream: { blink: 4.2, blinkLength: .18, tilt: .035, bob: .018 },
  blue: { blink: 5.1, blinkLength: .25, tilt: -.042, bob: .010 },
  gold: { blink: 3.4, blinkLength: .12, tilt: .063, bob: .028 }
};
const visitorExpression = { blink: 4.1, blinkLength: .15, tilt: .022, bob: .014 };

export function animate(f, t) {
  const { body, head, id, arms, legs, eyes, ears } = f,
    phase = id === 'gold' ? 2 : id === 'blue' ? 1 : 0;
  const expression = expressions[id] || visitorExpression;
  const stride = t * (id === 'gold' ? 9 : id === 'blue' ? 5.8 : 7);
  const wave = Math.sin(t * (2.6 + phase * 0.24) + phase),
    active = t < f.until ? f.action : '',
    seat = ['sofa', 'sofaRight', 'swing', 'tub', 'toilet','schoolseat'].includes(f.pose),
    sleep = f.pose === 'bed',
    held = f.pose === 'lift',
    walk = !!f.walk;
  const landing = active === 'land' ? Math.min(1, (f.until - t) / 1.15) : 0;
  body.scale.set(1 + landing*.055, 1 - landing*.061, 1 + landing*.038);
  body.position.y =
    (sleep ? 0.18 : seat ? -0.095 : 0) +
    wave * expression.bob +
    (active === 'schoolHop' && !seat && !sleep && !held ? Math.abs(Math.sin(t * 11)) * 0.19 : 0) +
    (walk ? Math.abs(Math.sin(stride)) * (silhouettes[id] || visitorSilhouette).lift : 0);
  const skirtMesh = f.skirt.children[0];
  if (skirtMesh?.morphTargetInfluences) {
    skirtMesh.morphTargetInfluences[0] = seat ? 1 : held ? 0.25 : 0;
    f.skirt.rotation.x = walk ? Math.sin(stride) * 0.05 : 0;
  }
  body.rotation.z =
    active === 'surprise'
      ? (id === 'gold' ? 0.095 : 0.04) * Math.sin(t * 20)
      : active === 'wash'
        ? wave * 0.06
        : 0;
  body.rotation.x = sleep ? -1.15 : seat ? (id === 'blue' ? -0.17 : -0.11) : 0;
  head.rotation.z = active === 'pet' ? 0.17 + wave * 0.04 : active === 'schoolRead' ? -0.17 : wave * expression.tilt;
  head.rotation.x =
    active === 'eat'
      ? 0.09 * Math.sin(t * 10)
      : active === 'stretch'
        ? -0.23
        : 0;
  if (f.tail) f.tail.rotation.y = wave * (walk ? 0.18 : 0.27);
  head.rotation.y = f.gaze || Math.sin(t * 0.68 + phase) * 0.065;
  for (const [i, k] of [-1, 1].entries()) {
    arms[i].rotation.x =
      active === 'schoolDraw' && i === 1
        ? -1.35 + Math.sin(t * 14) * 0.27
        : active === 'schoolHop'
          ? -0.85 + wave * 0.24
          : active === 'bat' && i === 0
        ? -0.8
        : active === 'stretch'
          ? -2.3
          : active === 'wash'
            ? -0.7 + k * wave * 0.25
            : f.held
              ? -1.1
              : held
                ? -0.39
                : active === 'eat'
                  ? -1 + wave * 0.25
                  : walk
                    ? k * Math.sin(stride) * 0.49
                    : wave * 0.06;
    arms[i].rotation.z = k * (held ? 0.68 : f.held ? -0.46 : 0.085);
    legs[i].rotation.x = seat
      ? (f.pose.startsWith('sofa') ? -1.43 : -1.18)
      : held
        ? 0.26 + wave * k * 0.21
        : walk
          ? -k * Math.sin(stride) * 0.63
          : 0;
    ears[i].rotation.x = Math.sin(t * 1.8 + phase) * 0.057;
    const blink = (t + phase) % expression.blink < expression.blinkLength;
    const closed = sleep || active === 'pet' || blink;
    eyes[i].scale.y = closed ? .13 : active === 'schoolRead' ? .72 : active === 'surprise' ? 1.2 : 1;
    eyes[i].scale.x = closed ? 1.14 : 1;

  }
  f.mouth.scale.y =
    active === 'sip'
      ? 0.026
      : active === 'eat'
        ? 0.046 + Math.sin(t * 14) * 0.018
        : active === 'surprise'
          ? 0.041
          : 0.019;
}

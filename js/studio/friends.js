import { group, oval, box, loop, shell, line, bow, bloom } from './forms.js';
export const names = { cream: '보늬', blue: '여울', gold: '해솔' };
const fur = { cream: 0xffe3ba, blue: 0x7cb8b4, gold: 0xf6c65e };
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
    c = fur[id],
    ink = 0x4b3936,
    belly = oval(body, c, 0, 0.67, 0, 0.46, 0.54, 0.375);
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
    const ear = group(
      head,
      k * (id === 'gold' ? 0.27 : 0.41),
      id === 'gold' ? 0.48 : 0.38,
      -0.07
    );
    ears.push(ear);
    ear.rotation.z = -k * (id === 'gold' ? 0.13 : 0.34);
    oval(
      ear,
      c,
      0,
      0.09,
      0,
      id === 'gold' ? 0.115 : 0.16,
      id === 'gold' ? 0.32 : id === 'blue' ? 0.22 : 0.14,
      0.12
    );
    oval(
      ear,
      0xe8a699,
      0,
      0.12,
      0.098,
      id === 'gold' ? 0.058 : 0.09,
      id === 'gold' ? 0.21 : 0.08,
      0.031,
      true
    );
  }
  oval(head, c, 0, 0, 0, 0.596, 0.506, 0.459);
  for (const k of [-1, 1]) {
    oval(
      head,
      id === 'blue' ? 0xd5e3cb : c,
      k * 0.26,
      -0.092,
      0.25,
      0.245,
      0.145,
      0.165
    );
    const eye = group(head, k * 0.202, 0.045, 0.433);
    eyes.push(eye);
    oval(eye, ink, 0, 0, 0, 0.049, 0.066, 0.026);
    oval(eye, 0xfff4d7, -0.012, 0.016, 0.023, 0.012, 0.014, 0.008);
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
export function animate(f, t) {
  const { body, head, id, arms, legs, eyes, ears } = f,
    phase = id === 'gold' ? 2 : id === 'blue' ? 1 : 0;
  const stride = t * (id === 'gold' ? 9 : id === 'blue' ? 5.8 : 7);
  const wave = Math.sin(t * (2.6 + phase * 0.24) + phase),
    active = t < f.until ? f.action : '',
    seat = ['sofa', 'swing', 'tub', 'toilet'].includes(f.pose),
    sleep = f.pose === 'bed',
    held = f.pose === 'lift',
    walk = !!f.walk;
  body.position.y =
    (sleep ? 0.18 : seat ? -0.11 : 0) +
    wave * 0.014 +
    (walk ? Math.abs(Math.sin(stride)) * 0.063 : 0);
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
  head.rotation.z = active === 'pet' ? 0.17 + wave * 0.04 : wave * 0.022;
  head.rotation.x =
    active === 'eat'
      ? 0.09 * Math.sin(t * 10)
      : active === 'stretch'
        ? -0.23
        : 0;
  head.rotation.y = f.gaze || Math.sin(t * 0.68 + phase) * 0.065;
  for (const [i, k] of [-1, 1].entries()) {
    arms[i].rotation.x =
      active === 'bat' && i === 0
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
      ? -0.92
      : held
        ? 0.26 + wave * k * 0.21
        : walk
          ? -k * Math.sin(stride) * 0.63
          : 0;
    ears[i].rotation.x = Math.sin(t * 1.8 + phase) * 0.057;
    eyes[i].scale.y =
      sleep || active === 'pet' || (t + phase) % 4.1 < 0.15 ? 0.13 : 1;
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

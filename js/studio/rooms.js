import {
  T,
  group,
  oval,
  box,
  tube,
  loop,
  bloom,
  bow,
  line,
  batchFixed,
  lathe
} from './forms.js';
const wood = 0xb1815d,
  honey = 0xd7ac7d,
  ivory = 0xffedcf,
  teal = 0x588b80,
  pink = 0xcf8e85,
  gold = 0xdaae64,
  ink = 0x635346;
import {classroom} from './school.js';
export const themes = {
  school:['SCHOOL','새싹 교실',0xffe4cd,0xb9d4af],
  living: ['SALON', '살구빛 거실', 0xf0ceb2, 0x90b1a0],
  kitchen: ['PANTRY', '딸기 주방', 0xf1d8ba, 0xaec1a1],
  wardrobe: ['ATELIER', '리본 드레스룸', 0xebc9c1, 0xc49d9f],
  bath: ['BATH', '물방울 욕실', 0xd1e0d3, 0x93b6ae],
  bedroom: ['NURSERY', '달잠 침실', 0xdad0d6, 0xaca5b6],
  garden: ['GARDEN', '민들레 정원', 0xc9dfcc, 0x9fb788],
  forest: ['FOREST', '오늘의 모험', 0xc9dfcc, 0x9fb788]
};
function books(p, x, y, z) {
  for (let i = 0; i < 5; i++)
    box(
      p,
      [teal, pink, honey, 0x9aa995, 0xbca0a9][i],
      x + i * 0.115,
      y + 0.18,
      z,
      0.098,
      0.34 + (i % 2) * 0.084,
      0.19,
      0.015
    ).rotation.z = i === 4 ? -0.16 : 0;
}
function vase(p, x, y, z) {
  oval(p, ivory, x, y + 0.13, z, 0.156, 0.18, 0.14);
  for (let i = -1; i <= 1; i++) {
    line(
      p,
      teal,
      [
        [x, y + 0.19, z],
        [x + i * 0.079, y + 0.34, z],
        [x + i * 0.15, y + 0.47 + 0.08 * (1 - Math.abs(i)), z]
      ],
      0.015
    );
    bloom(
      p,
      i ? pink : gold,
      x + i * 0.15,
      y + 0.47 + 0.08 * (1 - Math.abs(i)),
      z,
      0.65
    );
  }
}
function framed(p, x, y, z, size) {
  box(p, wood, x, y, z, size, size * 1.25, 0.11);
  box(p, ivory, x, y, z + 0.07, size * 0.84, size * 1.09, 0.04);
  line(
    p,
    teal,
    [
      [x - 0.11, y - 0.27, z + 0.11],
      [x + 0.02, y, z + 0.11],
      [x + 0.08, y + 0.17, z + 0.11]
    ],
    0.02
  );
  bloom(p, pink, x + 0.08, y + 0.19, z + 0.12, 0.82);
  oval(p, teal, x - 0.06, y - 0.09, z + 0.12, 0.12, 0.045, 0.02).rotation.z =
    -0.4;
}
function table(p, x, y, z, w, d) {
  box(p, honey, x, y, z, w, 0.13, d);
  for (const k of [-1, 1])
    for (const j of [-1, 1])
      tube(
        p,
        wood,
        x + k * (w / 2 - 0.13),
        y / 2,
        z + j * (d / 2 - 0.1),
        0.063,
        0.052,
        y
      );
}
function bear(p) {
  oval(p, wood, 0, 0.06, 0, 0.18, 0.21, 0.15);
  oval(p, honey, 0, 0.3, 0.01, 0.222, 0.19, 0.15);
  for (const k of [-1, 1]) {
    oval(p, wood, k * 0.17, 0.45, 0, 0.083, 0.08, 0.065);
    oval(p, ink, k * 0.073, 0.32, 0.148, 0.021, 0.024, 0.013);
    oval(p, honey, k * 0.19, 0.12, 0.02, 0.071, 0.105, 0.075);
    oval(p, honey, k * 0.1, -0.12, 0.05, 0.085, 0.084, 0.093);
  }
  oval(p, ivory, 0, 0.25, 0.137, 0.085, 0.053, 0.034);
  oval(p, ink, 0, 0.275, 0.17, 0.03, 0.022, 0.014);
  bow(p, teal, 0, 0.135, 0.14, 0.54);
}
export function buildRoom(root, key, pet) {
  const nodes = {},
    seats = {},
    fixed = group(root),
    moving = group(root),
    [, , wall, trim] = themes[key] || themes.living;
  const item = (id, x, y, z, fn, parent = moving) => {
    let g = group(parent, x, y, z);
    g.name = id;
    g.userData.hit = { kind: 'object', id };
    fn(g);
    nodes[id] = g;
    g.userData.home = g.position.clone();
    return g;
  };
  const seat = (id, x, y, z) => {
    seats[id] = new T.Vector3(x, y, z);
  };
  const outside = ['garden', 'forest'].includes(key);
  box(fixed, outside ? 0xaac298 : 0xdfbb96, 0, -0.16, 0, 24, 0.3, 16);
  if (!outside) {
    for (let i = -7; i <= 7; i++)
      box(
        fixed,
        i % 3 ? 0xe3c39e : 0xe7cba8,
        0,
        -0.024,
        i * 0.66,
        19,
        0.055,
        0.65,
        0.01
      );
    box(fixed, wall, 0, 2.75, -2.6, 23, 6, 0.19);
    box(fixed, trim, 0, 0.66, -2.45, 21, 1.33, 0.15);
    box(fixed, ivory, 0, 1.36, -2.32, 21, 0.09, 0.12);
    for (let i = -9; i <= 9; i++)
      box(fixed, trim, i * 0.72, 0.66, -2.34, 0.045, 1.23, 0.08, 0.01);
    // Painted sky, distant hills and sun sit behind the window mullions.
    const w = group(fixed, key === 'wardrobe' ? 1.92 : -1.6, 2.46, -2.27);
    box(w, wood, 0, 0, 0, 2.26, 1.98, 0.18, 0.16);
    box(w, ivory, 0, 0, 0.11, 2.17, 1.9, 0.14, 0.12);
    box(w, 0xaccfd0, 0, 0, 0.2, 1.96, 1.69, 0.07);
    oval(w, 0xffdf9a, 0.53, 0.43, 0.25, 0.22, 0.22, 0.025);
    for (let i = 0; i < 3; i++)
      oval(
        w,
        [0xa7be9c, 0x96b09b, 0xb8c69d][i],
        -0.59 + i * 0.57,
        -0.49,
        0.25 + i * 0.006,
        0.36,
        0.25,
        0.015
      );
    box(w, ivory, 0, 0, 0.3, 0.062, 1.73, 0.065);
    box(w, ivory, 0, 0.03, 0.3, 1.99, 0.06, 0.065);
    box(w, honey, 0, -0.97, 0.18, 2.37, 0.13, 0.44);
    for (const k of [-1, 1]) {
      const curtain = item(
        'curtain' + k,
        k * 0.96,
        0,
        0.35,
        (g) => {
          for (let j = 0; j < 3; j++)
            oval(g, 0xe3ad9d, k * j * 0.062, 0.1, 0, 0.104, 0.85, 0.078);
          bow(g, ivory, k * 0.06, -0.17, 0.07, 0.54);
        },
        w
      );
    }
    framed(fixed, key === 'wardrobe' ? -3.55 : 1.59, 2.56, -2.37, 0.74);
    box(
      fixed,
      honey,
      key === 'wardrobe' ? -1.3 : 3,
      2.02,
      -2.22,
      1.55,
      0.1,
      0.48
    );
    books(fixed, key === 'wardrobe' ? -1.88 : 2.4, 2.08, -2.2);
    vase(fixed, key === 'wardrobe' ? -0.83 : 3.46, 2.07, -2.17);
  } else {
    for (let i = 0; i < 11; i++) {
      let x = (i - 5) * 1.07,
        z = -3 - (i % 2) * 0.6;
      tube(fixed, wood, x, 1, z, 0.13, 0.21, 2);
      oval(
        fixed,
        [0x739f82, 0x97b182, 0x85aa8a][i % 3],
        x,
        2.65 + (i % 3) * 0.24,
        z,
        1,
        1.45,
        0.85
      );
    }
    for (let i = -6; i <= 6; i++) {
      box(fixed, ivory, i * 0.57, 0.46, -2.03, 0.17, 0.93, 0.11);
      if (i % 2 === 0) bloom(fixed, pink, i * 0.51, 0.24, -1.72, 0.66);
    }
    box(fixed, ivory, 0, 0.64, -2.12, 8, 0.085, 0.1);
  }
  if (!outside) {
    // Small pressed-paper leaves above the chair rail.
    for (let i = -8; i <= 8; i++)
      for (let j = 0; j < 3; j++) {
        const x = i * 0.67 + (j % 2) * 0.32,
          y = 1.72 + j * 0.66;
        if (
          Math.abs(x - (key === 'wardrobe' ? 1.92 : -1.6)) < 1.34 ||
          Math.abs(x - (key === 'wardrobe' ? -3.55 : 1.59)) < 0.55
        )
          continue;
        for (const k of [-1, 1])
          oval(
            fixed,
            0xe6c5a9,
            x + k * 0.045,
            y,
            -2.485,
            0.029,
            0.072,
            0.012
          ).rotation.z = -k * 0.56;
      }
  }
  const rug = oval(
    fixed,
    outside ? 0xa0b77d : 0xb58471,
    0,
    0.011,
    0.72,
    3.36,
    0.046,
    1.77
  );
  oval(fixed, outside ? 0xb6c68e : 0xe8be9f, 0, 0.049, 0.72, 3.25, 0.035, 1.69);
  oval(fixed, outside ? 0xb3c78e : 0xf1d6b6, 0, 0.071, 0.72, 3.1, 0.025, 1.55);
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * Math.PI) / 12;
    const n = oval(
      fixed,
      outside ? 0xcbcd93 : 0xd9b59a,
      3.12 * Math.cos(a),
      0.083,
      0.72 + 1.57 * Math.sin(a),
      0.057,
      0.012,
      0.024
    );
    n.rotation.y = -a;
  }
  const sofa = (g) => {
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        tube(g, wood, k * 1.13, 0.16, j * 0.34, 0.077, 0.056, 0.31);
    box(g, teal, 0, 0.4, 0, 2.7, 0.38, 0.99, 0.17);
    box(g, 0x76a693, 0, 0.89, -0.39, 2.53, 0.92, 0.27, 0.19);
    for (const k of [-1, 1]) {
      box(g, 0xa1bfaa, k * 0.57, 0.61, 0.027, 1.1, 0.22, 0.78, 0.105);
      box(g, teal, k * 1.25, 0.7, 0.01, 0.26, 0.59, 1.03, 0.128);
    }
    box(g, pink, -0.91, 0.96, -0.15, 0.44, 0.43, 0.18, 0.088).rotation.z = 0.18;
    box(g, 0xe8c28c, 0.92, 0.92, -0.14, 0.4, 0.34, 0.18).rotation.z = -0.19;
  };
  if (key === 'living') {
    item('sofa', -0.88, 0, -0.74, sofa);
    seat('sofa', -0.85, 0.76, -0.65);
    const chest = item('chest', 2.12, 0, -0.39, (g) => {
      box(g, wood, 0, 0.21, 0, 1.02, 0.4, 0.72);
      for (const k of [-1, 1]) box(g, honey, k * 0.47, 0.44, 0, 0.1, 0.4, 0.71);
      box(g, honey, 0, 0.4, 0.31, 1.03, 0.33, 0.08);
      oval(g, gold, 0, 0.43, 0.362, 0.07, 0.06, 0.025);
    });
    item(
      'lid',
      0,
      0.65,
      -0.34,
      (g) => {
        box(g, teal, 0, 0, 0.34, 1.09, 0.13, 0.77);
        box(g, gold, 0, -0.04, 0.68, 0.17, 0.13, 0.08);
      },
      chest
    );
    const doll = item('bear', 2.11, 0.51, -0.37, bear);
    doll.visible = false;
  }
  if (key === 'living' || key === 'garden') {
    item('ball', 1.92, 0.31, 1.51, (g) => {
      oval(g, pink, 0, 0, 0, 0.26, 0.26, 0.26);
      loop(g, ivory, 0, 0, 0, 0.251, 0.017).rotation.y = 0.69;
      loop(g, gold, 0, 0, 0, 0.25, 0.021).rotation.x = 1.24;
    });
  }
  if (key === 'living') {
    const book = item('book', -2.08, 0.2, 1.21, (g) => {
      box(g, teal, 0, 0, 0, 0.69, 0.14, 0.47);
      box(g, ivory, 0, 0.076, 0, 0.62, 0.07, 0.42);
    });
    item(
      'page',
      -0.32,
      0.13,
      0,
      (g) => {
        box(g, pink, 0.32, 0, 0, 0.66, 0.07, 0.46);
        bloom(g, ivory, 0.31, 0.052, 0, 0.7).rotation.x = -Math.PI / 2;
      },
      book
    );
  }
  if (['living', 'bedroom'].includes(key)) {
    table(fixed, -2.85, 0.82, -0.91, 0.82, 0.75);
    item('lamp', -2.85, 0.91, -0.91, (g) => {
      oval(g, teal, 0, 0.03, 0, 0.19, 0.05, 0.19);
      tube(g, gold, 0, 0.27, 0, 0.035, 0.035, 0.48);
      tube(g, ivory, 0, 0.55, 0, 0.15, 0.31, 0.4);
    });
  }
  if (key === 'kitchen') {
    const fridge = item('fridge', -2.02, 0, -0.69, (g) => {
      box(g, teal, 0, 1, -0.26, 1.32, 2.03, 0.47, 0.15);
      for (const k of [-1, 1])
        box(g, 0xa2c4ad, k * 0.59, 0.98, 0, 0.15, 1.9, 0.77);
      for (const y of [0.47, 1.03, 1.79])
        box(g, ivory, 0, y, 0, 1.16, 0.081, 0.77);
    });
    item(
      'door',
      -0.65,
      0.99,
      0.38,
      (g) => {
        box(g, 0x99bdab, 0.65, 0, 0, 1.33, 1.98, 0.19, 0.13);
        box(g, ivory, 0.65, 0.35, 0.12, 1.23, 0.03, 0.038);
        box(g, gold, 1.1, 0.12, 0.175, 0.083, 0.42, 0.12);
        box(g, 0xf9d892, 1.1, 0.12, 0.223, 0.048, 0.26, 0.035);
      },
      fridge
    );
    const berry = item('berry', -1.98, 1.27, -0.43, (g) => {
      oval(g, 0xd8645d, 0, 0, 0, 0.181, 0.203, 0.166);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        oval(
          g,
          teal,
          0.074 * Math.sin(a),
          0.175,
          0.066 * Math.cos(a),
          0.09,
          0.032,
          0.068
        );
        oval(
          g,
          ivory,
          Math.sin(a) * 0.137,
          0.025,
          Math.cos(a) * 0.15,
          0.012,
          0.025,
          0.014
        );
      }
    });
    berry.visible = false;
    table(fixed, 1.98, 0.87, -0.29, 2.19, 0.94);
    item('cup', 1.41, 0.99, 0.015, (g) => {
      lathe(g, 0xe39d82, [
        [0, 0],
        [0.117, 0],
        [0.132, 0.022],
        [0.15, 0.244],
        [0.149, 0.256],
        [0.137, 0.263],
        [0.125, 0.247],
        [0.107, 0.041],
        [0, 0.033]
      ]);
      loop(g, 0xe39d82, 0.155, 0.15, 0, 0.081, 0.023);
      g.userData.water = tube(g, 0x89c6cf, 0, 0.045, 0, 0.124, 0.124, 0.012);
      g.userData.water.visible = false;
    });
    item('pitcher', 2.67, 1.01, -0.09, (g) => {
      oval(g, 0x83b6bf, 0, 0.205, 0, 0.188, 0.24, 0.168);
      tube(g, 0xb0d2cd, 0, 0.407, 0, 0.151, 0.115, 0.13);
      loop(g, 0x81adb4, 0.199, 0.27, 0, 0.12, 0.035);
      oval(g, 0xb0d2cd, -0.14, 0.462, 0, 0.098, 0.034, 0.077);
    });
    item('board', 2.05, 0.99, -0.23, (g) =>
      box(g, honey, 0, 0, 0, 0.55, 0.05, 0.42)
    );
  }
  if (key === 'wardrobe') {
    table(fixed, 2.35, 0.81, -0.56, 1.52, 0.73);
    const mirror = group(fixed, 2.33, 1.57, -0.78);
    oval(mirror, gold, 0, 0, 0, 0.58, 0.72, 0.065);
    oval(mirror, 0xb3ccca, 0, 0, 0.05, 0.51, 0.65, 0.05);
    line(
      mirror,
      ivory,
      [
        [-0.25, 0.1, 0.103],
        [-0.05, 0.37, 0.102]
      ],
      0.019
    );
    for (const k of [-1, 1]) {
      tube(fixed, wood, -2.1 + k * 0.89, 0.93, -0.73, 0.05, 0.067, 1.85);
      box(fixed, honey, -2.1 + k * 0.89, 0.12, -0.73, 0.3, 0.13, 0.69);
    }
    box(fixed, gold, -2.1, 1.86, -0.73, 1.93, 0.075, 0.08);
    for (const [i, id] of ['uniform', 'knit', 'pajama'].entries()) {
      item(id, -2.72 + i * 0.61, 1.38, -0.67, (g) => {
        loop(g, gold, 0, 0.39, 0, 0.084, 0.018);
        line(
          g,
          wood,
          [
            [-0.23, 0.11, 0],
            [0, 0.27, 0],
            [0.23, 0.11, 0],
            [-0.23, 0.11, 0]
          ],
          0.022
        );
        box(
          g,
          [teal, 0xadc29d, 0xa5b9d0][i],
          0,
          -0.036,
          0.03,
          0.38,
          0.43,
          0.15
        );
        for (const k of [-1, 1])
          box(
            g,
            i === 0 ? ivory : i === 1 ? 0xadc29d : 0xa5b9d0,
            k * 0.207,
            0.066,
            0.03,
            0.15,
            0.2,
            0.15
          ).rotation.z = k * 0.32;
        bow(g, i === 0 ? pink : ivory, 0, 0.092, 0.13, 0.42);
      });
    }
    item('rouge', 2.02, 0.98, -0.39, (g) => {
      box(g, gold, 0, 0.14, 0, 0.082, 0.31, 0.082);
      oval(g, pink, 0, 0.37, 0, 0.109, 0.14, 0.104);
    });
    item('ribbon', 2.36, 0.97, -0.24, (g) =>
      bow(g, 0xb65c77, 0, 0.07, 0, 0.76)
    );
    item('lip', 2.65, 0.92, -0.39, (g) => {
      tube(g, gold, 0, 0.13, 0, 0.078, 0.078, 0.25);
      oval(g, 0xb85d6c, 0, 0.29, 0, 0.061, 0.105, 0.061);
    });
  }
  if (key === 'bath') {
    item('tub', -0.94, 0, -0.52, (g) => {
      oval(g, ivory, 0, 0.44, 0, 1.26, 0.45, 0.62);
      oval(g, 0xa4ced0, 0, 0.72, 0, 1.13, 0.14, 0.51);
      for (const k of [-1, 1])
        oval(g, gold, k * 0.87, 0.13, 0.25, 0.13, 0.13, 0.12);
    });
    seat('tub', -0.94, 0.62, -0.53);
    item('tap', -1.94, 1, -0.81, (g) =>
      line(
        g,
        gold,
        [
          [0, -0.42, 0],
          [0, 0.08, 0],
          [0.17, 0.18, 0.05],
          [0.28, 0.045, 0.13]
        ],
        0.045
      )
    );
    item('toilet', 2.2, 0, -0.79, (g) => {
      box(g, ivory, 0, 0.62, -0.25, 0.65, 0.89, 0.26);
      oval(g, ivory, 0, 0.4, 0.03, 0.41, 0.28, 0.44);
      oval(g, 0xb5cdc4, 0, 0.62, 0.085, 0.29, 0.052, 0.31);
    });
    seat('toilet', 2.2, 0.61, -0.71);
    for (const [i, id] of [
      'soap',
      'shower',
      'towel',
      'brush',
      'dryer'
    ].entries())
      item(id, -2.55 + i * 1.22, 0.26, 1.57, (g) => {
        if (id === 'soap') box(g, pink, 0, 0, 0, 0.36, 0.17, 0.23);
        else if (id === 'towel') {
          box(g, 0xdeac8e, 0, 0, 0, 0.51, 0.16, 0.33);
          box(g, ivory, 0.15, 0.084, 0, 0.04, 0.014, 0.32);
        } else {
          box(g, teal, 0, 0, 0, 0.12, 0.13, 0.37);
          oval(
            g,
            id === 'shower' ? 0xabbfc0 : ivory,
            0,
            0.045,
            -0.19,
            0.13,
            0.1,
            0.14
          );
        }
      });
  }
  if (key === 'bedroom') {
    item('bed', -0.62, 0, -0.6, (g) => {
      box(g, wood, 0, 0.28, 0, 2.53, 0.45, 1.19);
      box(g, ivory, 0, 0.56, 0, 2.51, 0.26, 1.21);
      box(g, pink, 0, 0.72, -0.57, 2.58, 0.9, 0.18);
    });
    seat('bed', -0.54, 0.72, -0.51);
    item('pillow', -1.46, 0.76, -0.65, (g) =>
      box(g, 0xe3ab9f, 0, 0, 0, 0.61, 0.21, 0.7)
    );
    item('quilt', 0.34, 0.76, -0.52, (g) =>
      box(g, 0xb0c2ab, 0, 0, 0, 0.66, 0.17, 1.16)
    );
    item('bear', 2, 0.26, 0.93, bear);
  }
  if (key === 'garden') {
    for (const k of [-1, 1])
      tube(fixed, wood, -1 + k * 0.79, 1.26, -0.88, 0.09, 0.11, 2.52);
    box(fixed, honey, -1, 2.52, -0.88, 1.87, 0.17, 0.18);
    item('swing', -1, 2.47, -0.88, (g) => {
      for (const k of [-1, 1])
        tube(g, honey, k * 0.57, -0.93, 0, 0.029, 0.029, 1.86);
      box(g, teal, 0, -1.87, 0, 1.34, 0.14, 0.59);
    });
    seat('swing', -1, 0.66, -0.88);
    for (let i = 0; i < 3; i++) {
      const g = item('plot' + i, 1.23 + i * 0.53, 0.13, -0.33, (p) => {
        box(p, wood, 0, 0, 0, 0.48, 0.18, 0.56);
      });
      if (pet.garden[i])
        bloom(g, pet.garden[i].mature ? pink : teal, 0, 0.2, 0, 0.8);
    }
    item('seed', 2.58, 0.27, 1.23, (g) =>
      oval(g, honey, 0, 0, 0, 0.13, 0.17, 0.1)
    );
    item('can', -2.09, 0.3, 1.35, (g) => {
      tube(g, teal, 0, 0.05, 0, 0.18, 0.19, 0.31);
      line(
        g,
        teal,
        [
          [-0.15, 0, 0],
          [-0.28, 0.11, 0],
          [-0.37, 0.18, 0]
        ],
        0.056
      );
      loop(g, gold, 0.19, 0.12, 0, 0.13, 0.034);
    });
    oval(fixed, 0x8fbfc0, 2.47, 0.04, -1.51, 1.13, 0.035, 0.44);
  }
  if (key === 'garden' || key === 'wardrobe')
    item('wand', key === 'garden' ? 0.67 : 2.85, 0.23, 1.22, (g) => {
      box(g, gold, 0, 0, 0, 0.07, 0.07, 0.47);
      bloom(g, 0xffce72, 0, 0.06, -0.23, 0.88);
    });
  for (const [i, a] of (pet.furniture[key] || []).entries())
    item(
      'placed' + i,
      Math.max(-2.8, Math.min(2.8, (a.x - 0.5) * 6)),
      0.09,
      Math.max(0.45, Math.min(1.7, (a.y - 0.4) * 3)),
      (g) => {
        g.rotation.y = a.rotation || 0;
        if (a.key === 'sofa') {
          sofa(g);
          g.scale.setScalar(0.64);
        } else if (a.key === 'bear') bear(g);
        else if (a.key === 'pillow') box(g, pink, 0, 0.1, 0, 0.59, 0.22, 0.48);
        else {
          box(g, wood, 0, 0.47, 0, 0.94, 0.88, 0.35);
          books(g, -0.33, 0.49, 0.16);
          box(g, honey, 0, 0.45, 0.12, 0.96, 0.09, 0.43);
        }
      }
    );
  if (key === 'bath' || key === 'kitchen') {
    const x = key === 'bath' ? 2.55 : 0.32,
      z = -1.35;
    item('basin', x, 0, z, (g) => {
      box(g, trim, 0, 0.4, 0, 0.81, 0.78, 0.52);
      oval(g, ivory, 0, 0.83, 0, 0.49, 0.15, 0.36);
      oval(g, 0x9ebbb6, 0, 0.93, 0.015, 0.34, 0.063, 0.25);
      line(
        g,
        gold,
        [
          [0.25, 0.9, -0.19],
          [0.25, 1.18, -0.19],
          [0.12, 1.23, -0.16],
          [0.07, 1.1, -0.03]
        ],
        0.032
      );
    });
    if (key === 'kitchen')
      item('plate', 0.34, 1.04, -1.26, (g) => {
        oval(g, ivory, 0, 0, 0, 0.25, 0.05, 0.22);
        oval(g, 0xcc966e, 0, 0.04, 0, 0.14, 0.021, 0.1);
      });
    if (key === 'bath')
      item('flush', 2.2, 1.12, -1.03, (g) =>
        box(g, gold, 0, 0, 0, 0.15, 0.063, 0.09)
      );
  }
  if (key === 'garden') {
    item('pond', 2.47, 0.075, -1.51, (g) => {
      oval(g, 0x88b7bb, 0, 0, 0, 0.83, 0.025, 0.33);
      oval(g, gold, 0, 0.021, 0.05, 0.19, 0.034, 0.088);
    });
    item('butterfly', 1.45, 1.42, -0.12, (g) => {
      for (const k of [-1, 1])
        oval(g, pink, k * 0.09, 0, 0, 0.105, 0.135, 0.027).rotation.z =
          -k * 0.48;
    });
    item('bubbles', -2.65, 0.37, 0.37, (g) => {
      tube(g, 0x9fbfbb, 0, 0, 0, 0.13, 0.12, 0.28);
      loop(g, pink, 0, 0.26, 0, 0.1, 0.026);
    });
  }
  if(outside){
    // Little flower islands leave the central play surface clear.
    for(let i=0;i<16;i++){
      const x=(i%2?1:-1)*(2.10+(i%4)*.32);
      const z=-1.50+(i%7)*.48;
      const stem=group(fixed,x,.04,z);
      tube(stem,0x8bb785,0,.085,0,.014,.018,.17);
      bloom(stem,[0xffdb91,0xf0b7b1,0xfff4d8][i%3],0,.20,0,.38);
    }
  }
  if(key==='school')classroom(fixed,item,seat);
  batchFixed(fixed);
  return { nodes, seats, fixed, moving };
}

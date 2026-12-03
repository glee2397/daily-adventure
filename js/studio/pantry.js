import { oval, box, tube, line, lathe } from './forms.js';

export const provisions = {
  berry: { label: '딸기', meal: 12 },
  apple: { label: '사과', meal: 10 },
  orange: { label: '귤', meal: 9 },
  sandwich: { label: '샌드위치', meal: 20 },
  onigiri: { label: '주먹밥', meal: 17 },
  pudding: { label: '푸딩', meal: 13 }
};

export function fillPantry(item, x, z) {
  const cream = 0xfff3d5, leaf = 0x688b55;
  function stock(id, column, y, model) {
    const food = item(id, x + column, y, z, model);
    food.userData.provision = provisions[id];
    food.visible = false;
  }
  stock('berry', 0, 1.27, g => {
    oval(g, 0xd96465, 0, 0, 0, .15, .176, .138);
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5;
      oval(g, leaf, .053 * Math.sin(a), .147, .053 * Math.cos(a), .062, .023, .052);
      oval(g, cream, .124 * Math.sin(a), .03, .128 * Math.cos(a), .009, .014, .009);
    }
  });
  stock('apple', -.34, 1.24, g => {
    for (const k of [-1, 1]) oval(g, 0xadd079, k*.04, 0, 0, .111, .122, .107);
    tube(g, 0x87603f, 0, .122, 0, .012, .017, .06);
    oval(g, leaf, .044, .139, 0, .059, .017, .026).rotation.z = .4;
  });
  stock('orange', .34, 1.21, g => {
    oval(g, 0xf4a451, 0, 0, 0, .116, .112, .104);
    oval(g, leaf, .025, .111, 0, .042, .013, .02);
  });
  stock('sandwich', -.34, .66, g => {
    for (const [color, y, height] of [[0xd89153,-.12,.074],[0x87b06a,-.045,.042],[0xe89980,0,.037],[0xefbe7c,.065,.091]]) {
      box(g, color, 0, y, 0, .28, height, .24, .033).rotation.y = -.17;
    }
  });
  stock('onigiri', 0, .67, g => {
    for (const [y, width] of [[-.09,.21],[-.017,.18],[.052,.12],[.099,.062]]) {
      oval(g, cream, 0, y, 0, width*.67,.063,.104);
    }
    box(g, 0x4e6c58, 0, -.088, .089, .11, .119, .045, .017);
  });
  stock('pudding', .34, .63, g => {
    lathe(g, 0xfad58e, [[0,-.12],[.128,-.12],[.113,.05],[.085,.084],[0,.084]]);
    oval(g, 0xb97645, 0,.083,0,.088,.018,.088);
  });
}

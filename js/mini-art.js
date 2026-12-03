const sets = [
  { wall: 0xfaf3da, floor: 0xb5cba0, trim: 0x547957, accent: 0xe5a848 },
  { wall: 0xffeedc, floor: 0xb5cba0, trim: 0x547957, accent: 0xd88b92 },
  { wall: 0xe8f1ec, floor: 0x9fc7c8, trim: 0x486d70, accent: 0x55999c },
  { wall: 0xf6dfc9, floor: 0xebc69c, trim: 0x786154, accent: 0x906d97 },
  { wall: 0xffedcf, floor: 0xeac196, trim: 0x806353, accent: 0xb47751 },
  { wall: 0xf2dfd8, floor: 0xe2b5a1, trim: 0x73596d, accent: 0xb378a2 }
];

export function paintMiniStage(scene, index, width, height) {
  const { wall, floor, trim, accent } = sets[index];
  const art = scene.add.graphics().setDepth(-3);
  scene.art.add(art);
  const soft = 0xfff9e6;
  const w = width, h = height;
  art.fillStyle(wall).fillRect(0, 0, w, h);

  if (index < 3) {
    art.fillStyle(soft);
    for (const x of [.10, .37, .74, .94]) {
      art.fillEllipse(w * x, h * .14, Math.min(w * .15, 180), h * .065);
      art.fillEllipse(w * (x - .02), h * .126, w * .085, h * .07);
    }
    art.fillStyle(index === 2 ? 0xbfdbd2 : 0xd4dfb9);
    art.fillEllipse(w * .25, h * .62, w * .89, h * .55);
    art.fillEllipse(w * .78, h * .62, w * .82, h * .61);
    art.fillStyle(floor).fillEllipse(w * .5, h * .88, w * 1.45, h * .82);
    for (const [i, x] of [.06, .12, .88, .95].entries()) {
      const y = h * (.59 + (i % 2) * .14);
      art.lineStyle(3, trim, .65).lineBetween(w * x, y + 28, w * x, y);
      art.fillStyle(i % 2 ? 0xf1aea6 : 0xffe2a4).fillCircle(w * x, y, 12);
      art.fillStyle(soft).fillCircle(w * x, y, 4);
    }
    if (index !== 2) {
      art.fillStyle(0x8eaf84);
      for (const [x,y] of [[.01,.76],[.07,.81],[.94,.81],[.99,.76]]) {
        art.fillEllipse(w*x,h*y,w*.15,h*.12);
      }
      art.fillStyle(0xdde7ba);
      for (const [x,y] of [[.055,.80],[.075,.83],[.936,.80],[.96,.82]]) {
        art.fillCircle(w*x,h*y,4);
      }
    }
    if (index === 2) {
      art.lineStyle(2, soft, .7);
      for (const x of [.18, .37, .72, .84]) art.strokeEllipse(w * x, h * (.70 + (x % .17)), w * .075, 11);
    }
  } else {
    art.fillStyle(0xfff5df).fillRoundedRect(w * .08, h * .10, w * .84, h * .43, 26);
    art.lineStyle(2, 0xc49e80, .6).strokeRoundedRect(w * .08, h * .10, w * .84, h * .43, 26);
    art.fillStyle(floor).fillRect(0, h * .62, w, h * .38);
    art.lineStyle(2, 0xb99270, .35);
    for (const y of [.68, .77, .89]) art.lineBetween(0, h * y, w, h * y);
    art.fillStyle(index === 3 ? 0xc5d4ac : index === 4 ? 0xecc5a0 : 0xcfb8ca);
    art.fillEllipse(w * .55, h * .74, w * .98, h * .40);
    art.lineStyle(2, trim, .38).strokeEllipse(w * .55, h * .74, w * .91, h * .35);
  }
  return { trim, accent };
}

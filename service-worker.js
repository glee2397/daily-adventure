const CACHE='momo-story-school-5.0.0';
const FILES=["./", "./index.html", "./manifest.webmanifest", "./js/PHASER-LICENSE.txt", "./js/THREE-LICENSE.txt", "./js/app.js", "./js/audio.js", "./js/catalog.js", "./js/cooking.js", "./js/minis.js", "./js/mini-art.js", "./js/phaser.min.js", "./js/round.js", "./js/state.js", "./js/studio/editor.js", "./js/studio/forms.js", "./js/studio/friends.js", "./js/studio/palette.js", "./js/studio/play.js", "./assets/murals/living.webp", "./assets/murals/kitchen.webp", "./assets/murals/bath.webp", "./assets/murals/bedroom.webp", "./assets/murals/wardrobe.webp", "./assets/murals/school.webp", "./js/studio/handling.js", "./js/studio/pantry.js", "./js/studio/rooms.js", "./js/studio/school.js", "./js/three-0.160.0.js", "./js/world.js", "./assets/animal.webp", "./assets/badge.webp", "./assets/bag.webp", "./assets/ball.webp", "./assets/bath-wide.webp", "./assets/bath.webp", "./assets/bear.webp", "./assets/bedroom-wide.webp", "./assets/bedroom.webp", "./assets/berry.webp", "./assets/blouse.webp", "./assets/book.webp", "./assets/bookcase.webp", "./assets/bow.webp", "./assets/brush.webp", "./assets/butterfly.webp", "./assets/cake.webp", "./assets/can.webp", "./assets/chest-closed.webp", "./assets/chest-open.webp", "./assets/clip.webp", "./assets/coat.webp", "./assets/crown.webp", "./assets/cup.webp", "./assets/curtain-closed.webp", "./assets/curtain-open.webp", "./assets/dress.webp", "./assets/dryer.webp", "./assets/fish.webp", "./assets/flower.webp", "./assets/forest.webp", "./assets/fridge-closed.webp", "./assets/fridge-open.webp", "./assets/garden-wide.webp", "./assets/garden.webp", "./assets/gift.webp", "./assets/glasses.webp", "./assets/hat.webp", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/jacket.webp", "./assets/kitchen-wide.webp", "./assets/kitchen.webp", "./assets/knit.webp", "./assets/living-wide.webp", "./assets/living.webp", "./assets/momo.webp", "./assets/necklace.webp", "./assets/pajama.webp", "./assets/pancake.webp", "./assets/pants.webp", "./assets/party.webp", "./assets/pillow.webp", "./assets/pitcher.webp", "./assets/quilt.webp", "./assets/sandwich.webp", "./assets/seed.webp", "./assets/shirt.webp", "./assets/shoes.webp", "./assets/shop.webp", "./assets/shower.webp", "./assets/skirt.webp", "./assets/soap.webp", "./assets/sofa.webp", "./assets/towel.webp", "./assets/wand.webp", "./assets/wardrobe-wide.webp", "./assets/wardrobe.webp", "./assets/water.webp", "./css/game.css", "./assets/pals/cream.png", "./assets/pals/blue.png", "./assets/pals/gold.png", "./assets/pals/moss.png", "./assets/pals/coral.png", "./assets/pals/lilac.png"];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const urls = FILES.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' }));
    await cache.addAll(urls);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith('momo-') && key !== CACHE);
    await self.clients.claim();
    if (old.length) {
      const pages = await self.clients.matchAll({type: 'window'});
      // A navigation can fetch from this very worker. Awaiting it here would
      // prevent activation and leave both the worker and the page waiting.
      for (const page of pages) {
        if (page.url.startsWith(self.registration.scope)) page.navigate(page.url).catch(() => {});
      }
    }
    await Promise.all(old.map(key => caches.delete(key)));
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || fetch(req);
    return (await cache.match(req)) || fetch(req);
  })());
});

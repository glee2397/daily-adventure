const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   if(!localStorage.length)localStorage.setItem('dailyAdventure.v2',JSON.stringify({morning:[],evening:[],days:{},settings:{override:true}}));
 });
 await page.goto(process.env.MOMO_URL||'http://localhost:8159/daily-adventure/');
 const tapButton=(label)=>page.getByRole('button',{name:label,exact:true}).tap();
 await tapButton('친구들의 집');
 await tapButton('학교');
 if(await page.locator('.hint').count())await page.locator('.hint').tap();
 await tapButton('친구 부르기');
 await page.locator('[data-invite=moss]').tap();
 await page.evaluate(async()=>{
   const {studio}=await import('./js/app.js');
   studio.select('cream');
 });
 for(let i=0;i<3;i++){
   const point=await page.evaluate(async i=>(await import('./js/app.js')).studio.point('chalkboard',[.34+i*.2,.13,.14]),i);
   await page.touchscreen.tap(point.x,point.y);
 }
 await page.waitForFunction(()=>document.querySelector('#school-progress')?.innerText==='활동 별 3/3');
 const acquired=await page.evaluate(async()=>{
   const {studio}=await import('./js/app.js');
   return [studio.room.nodes.chalkboard.userData.marks.length,studio.friends.moss.action];
 });
 assert.deepEqual(acquired,[4,'schoolDraw']);
 await page.screenshot({path:'classroom-42.jpg',type:'jpeg'});
 await page.reload();
 await tapButton('친구들의 집');
 await tapButton('학교');
 await page.waitForFunction(()=>document.querySelector('#school-progress')?.innerText==='활동 별 3/3');
 await page.setViewportSize({width:390,height:844});
 await page.locator('.friend-card summary').tap();
 assert.ok(await page.getByText('수분',{exact:false}).isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 await page.locator('.friend-card summary').tap();
 await page.screenshot({path:'classroom-phone-42.jpg',type:'jpeg'});
 assert.deepEqual(errors,[]);
 await browser.close();
 console.log('Classroom group drawing, persisted stars, and compact portrait HUD passed.');
})().catch(e=>{console.error(e);process.exit(1)});

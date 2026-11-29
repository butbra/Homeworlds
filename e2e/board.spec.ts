import {test,expect} from '@playwright/test';

test('last move marks the exact opponent ship for three seconds and fleets stay horizontal',async({page})=>{
 const saved={version:1,opening:[{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}],actions:[{type:'build',system:'north',color:'green'},{type:'end'}]};
 await page.addInitScript(value=>{localStorage.setItem('homeworlds.session.v1',JSON.stringify(value));localStorage.setItem('homeworlds.table-view','true');},saved);
 await page.goto('/');await page.getByRole('button',{name:'Resume saved game'}).click();
 const button=page.getByRole('button',{name:'Highlight last opponent move',exact:true});
 await button.click();
 await expect(page.getByRole('button',{name:'Player 1 green ship 1 at North homeworld',exact:true})).toHaveCount(0);
 await expect(page.locator('.status')).toContainText('Starting position');
 await expect(page.getByRole('button',{name:'End turn',exact:true})).toBeDisabled();
 await expect(page.locator('.previous-move')).toHaveCount(1);
 await expect(page.getByRole('button',{name:'Player 1 green ship 1 at North homeworld',exact:true})).toHaveClass(/previous-move/);
 await expect(button).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.previous-move')).toHaveCount(0,{timeout:4500});
 await expect(button).toHaveAttribute('aria-pressed','false');
 const fleet=page.locator('[data-system=north] .fleet[data-player="0"]');
 expect(await fleet.evaluate(el=>{const pieces=Array.from(el.querySelectorAll('button'));return pieces[0].offsetTop+pieces[0].offsetHeight/2===pieces[1].offsetTop+pieces[1].offsetHeight/2||Math.abs(pieces[0].getBoundingClientRect().y+pieces[0].getBoundingClientRect().height/2-pieces[1].getBoundingClientRect().y-pieces[1].getBoundingClientRect().height/2)<2;})).toBe(true);
 expect(await page.locator('[data-system=north] .stars').evaluate(el=>getComputedStyle(el).borderLeftWidth)).toBe('0px');
});

test('tabletop builds have their full layout size before the turn ends',async({page})=>{
 const saved={version:1,opening:[{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}],actions:[]};
 await page.addInitScript(value=>{localStorage.setItem('homeworlds.session.v1',JSON.stringify(value));localStorage.setItem('homeworlds.table-view','true');},saved);
 await page.goto('/');await page.getByRole('button',{name:'Resume saved game'}).click();
 await expect(page.locator('#space')).toHaveClass(/table-view/);
 await page.getByRole('button',{name:'Bank green 1',exact:true}).click();
 const small=page.getByRole('button',{name:'Player 1 green ship 1 at North homeworld',exact:true});
 await expect(small).toBeVisible();
 const measure=()=>small.evaluate(button=>{
  const icon=button.querySelector<SVGSVGElement>('.pyramid')!,map=document.querySelector<HTMLElement>('#universe')!;
  return {transform:getComputedStyle(button).transform,ratio:icon.getBoundingClientRect().width/icon.clientWidth/(map.getBoundingClientRect().width/map.offsetWidth),layoutWidth:icon.clientWidth};
 });
 const before=await measure();expect(before.transform).toBe('none');expect(before.ratio).toBeCloseTo(1,1);
 await page.getByRole('button',{name:'End turn',exact:true}).click();
 const after=await measure();expect(after.layoutWidth).toBe(before.layoutWidth);expect(after.ratio).toBeCloseTo(1,1);
});

test('a crowded map fits every viewport and cannot scroll, with usable action controls',async({page})=>{
 const actions:Record<string,unknown>[]=[];
 const passRound=()=>actions.push({type:'end'},{type:'end'});
 const shipColors=['red','red','red','yellow','yellow','blue','blue','green','green','green'];
 const starColors=['red','red','yellow','yellow','yellow','blue','blue','blue','green','green'];
 for(let i=0;i<shipColors.length;i++){
  actions.push({type:'build',system:'north',color:'green'});passRound();
  if(shipColors[i]!=='green'){actions.push({type:'trade',system:'north',ship:1,color:shipColors[i]});passRound();}
  actions.push({type:'discover',system:'north',ship:1,star:{color:starColors[i],size:2}});passRound();
 }
 const saved={version:1,opening:[{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}],actions};
 await page.addInitScript(value=>localStorage.setItem('homeworlds.session.v1',JSON.stringify(value)),saved);
 await page.goto('/');await page.getByRole('button',{name:'Resume saved game'}).click();
 await expect(page.locator('.system')).toHaveCount(12);
 for(const size of [{width:1366,height:768},{width:1920,height:900},{width:390,height:844},{width:375,height:667},{width:844,height:390}]){
  await page.setViewportSize(size);
  await expect.poll(async()=>page.locator('#space').evaluate(space=>{
   const frame=space.getBoundingClientRect();
   return Array.from(space.querySelectorAll('.system')).every(card=>{const box=card.getBoundingClientRect();return box.left>=frame.left-1&&box.right<=frame.right+1&&box.top>=frame.top-1&&box.bottom<=frame.bottom+1;});
  })).toBe(true);
  expect(await page.locator('#space').evaluate(space=>getComputedStyle(space).overflow)).toBe('clip');
  await page.locator('#space').evaluate(space=>space.scrollTo(9999,9999));
  await page.mouse.move(50,200);await page.mouse.wheel(900,900);await page.keyboard.press('PageDown');
  expect(await page.locator('#space').evaluate(space=>({x:space.scrollLeft,y:space.scrollTop}))).toEqual({x:0,y:0});
  expect(await page.evaluate(()=>({x:scrollX,y:scrollY}))).toEqual({x:0,y:0});
  for(const piece of await page.locator('.bank-piece').all()){
   const box=(await piece.boundingBox())!;expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(size.height);
  }
  await page.getByRole('button',{name:'Player 1 green ship 3 at North homeworld',exact:true}).click();
  const frame=(await page.locator('#space').boundingBox())!,menu=(await page.locator('.ship-actions').boundingBox())!;
  expect(menu.x).toBeGreaterThanOrEqual(frame.x);expect(menu.x+menu.width).toBeLessThanOrEqual(frame.x+frame.width);
  expect(menu.y).toBeGreaterThanOrEqual(frame.y);expect(menu.y+menu.height).toBeLessThanOrEqual(frame.y+frame.height);
  const toggle=page.getByRole('button',{name:'Tabletop perspective'});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#space')).toHaveClass(/table-view/);
  // GPU-capable browsers use an actual WebGL canvas. The SVG fallback is
  // intentionally available on GPU-disabled browsers, with the same hit targets.
  await expect.poll(async()=>await page.locator('.table-scene').isVisible()||await page.locator('.system .table-mesh').first().isVisible()).toBe(true);
  await expect(page.locator('.piece-button.picked')).toHaveCount(1);
  await expect.poll(async()=>page.locator('#space').evaluate(space=>{
   const frame=space.getBoundingClientRect();
   return Array.from(space.querySelectorAll('.system')).every(card=>{const box=card.getBoundingClientRect();return box.left>=frame.left-1&&box.right<=frame.right+1&&box.top>=frame.top-1&&box.bottom<=frame.bottom+1;});
  })).toBe(true);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Player 1 green ship 3 at North homeworld',exact:true}).click();
  await expect(page.locator('.piece-button.picked')).toHaveCount(1);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#space')).not.toHaveClass(/table-view/);
  await expect(page.locator('.table-scene')).toHaveCount(0);
  await expect(page.locator('.system .table-mesh').first()).toBeHidden();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
 }
});

test('last-turn replay animates multiple actions and restores staged live moves',async({page})=>{
 const saved={version:1,opening:[{stars:[{color:'yellow',size:1},{color:'blue',size:3}],shipColor:'green'},{stars:[{color:'red',size:2},{color:'blue',size:1}],shipColor:'green'}],actions:[{type:'build',system:'north',color:'green'},{type:'end'},{type:'end'},{type:'sacrifice',system:'north',ship:1},{type:'build',system:'north',color:'green'},{type:'end'},{type:'build',system:'south',color:'green'}]};
 await page.addInitScript(value=>localStorage.setItem('homeworlds.session.v1',JSON.stringify(value)),saved);
 await page.goto('/');await page.getByRole('button',{name:'Resume saved game'}).click();
 const before=await page.evaluate(()=>localStorage.getItem('homeworlds.session.v1'));
 const south=page.locator('[data-system=south] .fleet[data-player="1"] button');
 const north=page.locator('[data-system=north] .fleet[data-player="0"] button');
 expect(await south.count()).toBe(2);
 await page.locator('#last-move').click();
 await expect(south).toHaveCount(1);await expect(north).toHaveCount(2);
 await expect(page.locator('.status')).toContainText('Sacrifice');await expect(north).toHaveCount(1);
 await expect(page.locator('.status')).toContainText('Build');await expect(north).toHaveCount(2);
 await expect(page.locator('.previous-move')).toHaveCount(1);
 await expect(south).toHaveCount(2,{timeout:4500});
 await expect(page.locator('.previous-move')).toHaveCount(0);
 await expect(page.locator('#undo')).toBeEnabled();
 expect(await page.evaluate(()=>localStorage.getItem('homeworlds.session.v1'))).toBe(before);
});

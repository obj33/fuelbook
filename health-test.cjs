const assert=require('node:assert/strict');
const totals=require('./health.js');
const day='2026-01-01';
const foods=[{qty:1.5,values:[300,18,20,16,4]},{qty:2,values:[100,10,5,2,1]}];
assert.deepEqual(totals(day,foods,day),{day,amounts:[650,47,40,28,8]});
assert.throws(()=>totals(day,[],day));
assert.throws(()=>totals(day,foods,'2025-12-31'));
assert.throws(()=>totals(day,[{qty:1,values:[1,1,2,3,4]}],day));
assert.throws(()=>totals(day,[{qty:NaN,values:[1,1,2,3,1]}],day));
console.log('Nutrition export tests passed');
const vm=require('node:vm');
const source=require('node:fs').readFileSync('health.js','utf8');
for (const platform of ['ios','android','browser']) {
  const nodes={};
  const element=id=>nodes[id]??={
    querySelector:element,setAttribute(){},before(){},append(){},showModal(){},close(){}
  };
  const document={body:element('body'),querySelector:element,createElement:element};
  let sent;
  const window=platform==='ios'?{webkit:{messageHandlers:{nutrition:{postMessage:x=>sent=x}}}}:
    platform==='android'?{FuelHealth:{send:x=>sent=JSON.parse(x)}}:{};
  element('date').value=day;
  vm.runInNewContext(source,{document,window,state:{days:{[day]:foods}},$:element,localDate:()=>day,fmt:String});
  if(platform==='browser') {assert.match(nodes.p.textContent,/installed/);continue}
  nodes.button.onclick();
  assert.equal(sent,undefined);
  nodes['.primary'].onclick();
  assert.deepEqual(JSON.parse(JSON.stringify(sent)),totals(day,foods,day));
  window.healthResult('denied');
  assert.equal(nodes.button.disabled,false);
  assert.match(nodes.p.textContent,/Allow nutrition/);
}
console.log('Both simulated bridges and browser fallback passed');

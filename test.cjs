// Run with node test.cjs after building weekly.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const controls = {};
function element(id) {
  return controls[id] ||= {
    children:[], append(child){this.children.push(child)},
    replaceChildren(){this.children=[]},
    querySelector(){return {}},querySelectorAll(){return inputs},
    showModal(){},close(){},click(){}
  };
}
let inputs, csv;
global.document={getElementById:element,querySelector:element,createElement:()=>element(Symbol())};
global.localStorage={getItem(){return null},setItem(){}};
global.confirm=()=>true;
URL.createObjectURL=blob=>{csv=blob;return 'test'};
URL.revokeObjectURL=()=>{};
require('./app.js');
const submit=()=>controls.form.onsubmit({preventDefault(){}});
controls.add.onclick();
controls.item.value='Example';
controls.qty.valueAsNumber=1.5;
inputs=[300,18,20,16,4].map(valueAsNumber=>({valueAsNumber}));
submit();
assert.match(controls.overview.innerHTML,/1,550/);
controls.prev.onclick();
assert.equal(controls.entries.children.length,0);
controls.next.onclick();
controls.csv.onclick();
csv.text().then(data=>{
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'fuel-'));
  try {
    const path=dir+'/test.csv';
    fs.writeFileSync(path,data);
    const report=require('node:child_process').execFileSync('./weekly',[path],{encoding:'utf8'});
    console.log(report);
    assert.match(report,/450.0 total/);
    assert.match(report,/Net carbs \(g\): 24.0 total/);
  } finally { fs.rmSync(dir,{recursive:true}); }
});
controls.entries.children[0].onclick();
controls.qty.valueAsNumber=2;
submit();
assert.match(controls.overview.innerHTML,/1,400/);
controls.remove.onclick();
assert.equal(controls.entries.children.length,0);

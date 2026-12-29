const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function load(file){
 const module={};
 vm.runInNewContext(fs.readFileSync(file+'.js','utf8'),{module});
 return module.exports;
}
const foods=load('lookup');
assert.equal(foods('250 g cooked chicken',{})[0].values[0],412.5);
assert.equal(foods('raw chicken 250g',{})[0].values[0],300);
const {readLabel,validCode,decodeLine}=load('scanner');
assert.deepEqual([...readLabel('Calories 220\nTotal Fat 6g 8%\nTotal Carbohydrate 32g 12%\nDietary Fiber 4g\nProtein 10g')],[220,10,32,6,4]);
assert.equal(readLabel('Total Fat 6g')[4],null);
assert.equal(validCode('036000291452'),true);
assert.equal(validCode('036000291451'),false);
const {caloriePlan,metricHeight}=load('calories');
const profile={sex:'m',age:30,cm:180,kg:80,activity:0,goal:'maintain'};
assert.equal(caloriePlan(profile).target,2730);
assert.equal(caloriePlan({...profile,sex:'f'}).target,2340);
assert.equal(metricHeight(5,10),177.8);
for(const sex of ['m','f'])for(const activity of [0,1,2,3]){
 const input={...profile,sex,activity};
 const maintenance=caloriePlan(input).target;
 assert.equal(caloriePlan({...input,goal:'lose'}).target,maintenance-300);
 assert.equal(caloriePlan({...input,goal:'gain'}).target,maintenance+300);
}
for(const invalid of [{age:18},{kg:NaN},{kg:48,goal:'lose'},{cm:0},{activity:6}])
 assert.throws(()=>caloriePlan({...profile,...invalid}));
const nodes={};
const $=id=>nodes[id]??={scrollIntoView(){},close(){},showModal(){},get valueAsNumber(){return +this.value}};
let saved;
const ctx={$,dialog:{addEventListener(){}},fmt:String,key:'test',state:{goals:[2000,151,102,63],days:{sample:[1]}},render(){},localStorage:{setItem(k,v){saved=JSON.parse(v)}}};
vm.runInNewContext(fs.readFileSync('calories.js','utf8'),ctx);
for(const [id,v] of Object.entries({gender:'m',years:'25',feet:'5',inches:'10',bodyWeight:'200',units:'us',activity:'2',direction:'lose'}))$(id).value=v;
const calculate=()=>$('profile').onsubmit({preventDefault(){}});
calculate();
const us=$('targetKcal').textContent;
assert.ok(Number(us)>0);
assert.equal(saved,undefined);
$('units').value='metric';$('units').onchange();$('profile').onchange();
$('useTarget').onclick();assert.equal(saved,undefined);
calculate();assert.equal($('targetKcal').textContent,us);
$('useTarget').onclick();
assert.deepEqual(saved,{goals:[+us,151,102,63],days:{sample:[1]}});
console.log('Calorie plans, US/metric conversion, invalidation and save passed');

const api={module:{},AbortSignal,fetch:async url=>url.includes('usda.gov')?
 {ok:true,json:async()=>({foods:[{description:'egg',foodNutrients:[{nutrientId:1008,value:143}]}]})}:
 {ok:true,json:async()=>({product:{product_name:'Example',nutriments:{proteins_100g:12}}})}};
vm.runInNewContext(fs.readFileSync('lookup.js','utf8'),api);
(async()=>{
 assert.equal((await api.fetchNutrition('foods','egg')).items[0].values[0],143);
 assert.equal((await api.fetchNutrition('barcode','036000291452')).items[0].values[1],12);
 console.log('Static provider checks passed');
})().catch(error=>{console.error(error);process.exitCode=1});

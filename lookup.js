'use strict';
// Approximate portions. Order is kcal, protein, total carbohydrate, fat, fiber.
const commonFoods=[
 ['Chicken breast, cooked',100,165,31,0,3.6,0],
 ['Chicken breast, raw',100,120,22.5,0,2.6,0],
 ['White rice, cooked',100,130,2.7,28.2,0.3,0.4],
 ['Brown rice, cooked',100,123,2.7,25.6,1,1.6],
 ['Egg, large',50,72,6.3,0.4,4.8,0],
 ['Egg whites',100,52,10.9,0.7,0.2,0],
 ['Greek yogurt, plain nonfat',100,59,10.2,3.6,0.4,0],
 ['Oats, dry',40,152,5.3,27,2.6,4],
 ['Peanut butter',32,190,7,7,16,2],
 ['Whole milk',244,149,7.7,11.7,7.9,0],
 ['Banana, medium',126,110,1,30,0,3],
 ['Apple, large',242,130,1,34,0,5],
 ['Avocado',30,50,1,3,4.5,1],
 ['Broccoli, raw',100,34,2.8,6.6,0.4,2.6],
 ['Sweet potato, baked',100,90,2,20.7,0.2,3.3],
 ['Salmon, Atlantic cooked',100,206,22.1,0,12.4,0],
 ['Olive oil',14,124,0,0,14,0],
 ['Black beans, cooked',100,132,8.9,23.7,0.5,8.7],
 ['Cheddar cheese',28,113,6.4,0.9,9.3,0],
 ['Strawberries',100,32,0.7,7.7,0.3,2]
];
function findFoods(query,days) {
  const raw=query.toLowerCase().trim();
  const mass=raw.match(/\b(\d+(?:\.\d+)?)\s*(grams?|g|oz|ounces?|lbs?|pounds?)\b/);
  const grams=mass?+mass[1]*(/^(lb|p)/.test(mass[2])?453.592:/^o/.test(mass[2])?28.3495:1):null;
  if(mass&&(!grams||grams>10000))return [];
  const words=(mass?raw.replace(mass[0],''):raw).split(/\s+/).filter(Boolean);
  const matches=name=>words.every(w=>name.toLowerCase().includes(w.replace(/s$/,'')||w));
  const found=new Map();
  if(!mass) for(const d of Object.keys(days).sort().reverse()) {
    for(const {name,values} of [...days[d]].reverse()) {
      if(matches(name)&&!found.has(name)) found.set(name,{name,values,note:'From your diary · one saved serving'});
      if(found.size>=4) return [...found.values()];
    }
  }
  if(raw) for(const [food,base,...v] of commonFoods) {
    if(!matches(food)) continue;
    const name=food+' · '+Number((grams??base).toFixed(1))+' g';
    if(!found.has(name))found.set(name,{name,values:v.map(n=>Number((n*(grams??base)/base).toFixed(2))),note:'Approximate nutrition for the listed weight. Check your label.'});
  }
  return [...found.values()].slice(0,5);
}
if(typeof module!=='undefined')module.exports=findFoods;
else (() => {
 const search=$('searchFood'),list=$('matches'),feedback=$('feedback');
 const modes=['foods','bars','labelScan'];
 let mode=0,revision=0;
 const reset=()=>{
   revision++;list.replaceChildren();feedback.textContent='';
 };
 function review(item){
   if(dialog.open)return;
   edit();
   $('item').value=item.name.slice(0,70);
   $('fields').querySelectorAll('input').forEach((input,i)=>input.value=item.values[i]??'');
   $('hint').textContent=item.note+' Check portions and fill any blanks before saving.';
   $('title').textContent='Review food';
   $('item').focus();
 }
 function show(items){
   list.replaceChildren();
   for(const item of items){
     const row=document.createElement('button');
     row.textContent=item.name;
     const sub=document.createElement('small');
     const [k,p,c,f,b]=item.values;
     const amount=v=>v==null?'—':fmt(v);
     sub.textContent=amount(k)+' kcal · '+amount(p)+' g protein · '+amount(c)+' g carbs · '+amount(f)+' g fat';
     row.append(sub);
     row.onclick=()=>review(item);
     list.append(row);
   }
 }
 function local(){
   reset();show(findFoods(search.value,state.days));
 }
 modes.forEach((id,i)=>$(id).onclick=()=>{
   reset();mode=i;
   modes.forEach((b,j)=>$(b).setAttribute('aria-pressed',String(i===j)));
   ['textPane','barPane','labelPane'].forEach((p,j)=>$(p).hidden=i!==j);
   $('photos').hidden=!i;$('credit').hidden=i!==1;$('pastePanel').hidden=i!==2;
   if(!i)local();
 });
 search.oninput=local;
 search.onfocus=local;
 $('code').oninput=reset;
 dialog.addEventListener('close',()=>{if(!mode)local()});
 const cache=new Map();
 async function request(endpoint,q){
   const key=endpoint+q;
   if(cache.has(key))return cache.get(key);
   const data=await fetchNutrition(endpoint,q);
   if(data.error)return data;
   if(cache.size>60)cache.clear();
   cache.set(key,data);return data;
 }
 async function lookup(){
   const barcode=mode===1;
   const raw=search.value.trim();
   const mass=raw.match(/\b(\d+(?:\.\d+)?)\s*(grams?|g|oz|ounces?|lbs?|pounds?)\b/i);
   const grams=mass?+mass[1]*(/^(lb|p)/i.test(mass[2])?453.592:/^o/i.test(mass[2])?28.3495:1):100;
   const q=barcode?$('code').value.replace(/[\s-]/g,''):(mass?raw.replace(mass[0],''):raw).trim();
   if(barcode&&!validCode(q)){feedback.textContent='Check every digit, including the first and last.';return}
   if(!barcode&&(q.length<2||grams<=0||grams>10000)){feedback.textContent='Enter a food and an optional weight up to 10,000 g.';return}
   const id=++revision,day=$('date').value;
   const button=barcode?$('product'):$('usda');
   button.disabled=true;
   feedback.textContent='Searching…';
   try{
     const result=await request(barcode?'barcode':'foods',q);
     if(id!==revision)return;
     if(result.error){feedback.textContent=result.error;return}
     if(barcode){
       const item=result.items[0];
       item.note='Open Food Facts · '+item.portion+'. Check total carbs include fiber.';
       const hit={...item,name:item.name.slice(0,40)+' · '+item.portion.slice(0,26)};
       show([hit]);feedback.textContent='Product found. Compare with the package.';
       if(day===$('date').value)review(hit);
     }else{
       const portion=Number(grams.toFixed(1))+' g';
       feedback.textContent=result.items.length?'USDA FoodData Central · per '+portion:'No USDA results. Try a shorter name.';
       if(result.items.length)show(result.items.map(item=>({
         name:item.name.slice(0,55)+' · '+portion,note:'USDA · '+portion+'.',
         values:item.values.map(v=>v==null?null:Number((v*grams/100).toFixed(2)))
       })));
     }
   }catch{if(id===revision)feedback.textContent='Unable to connect. Try local search or a label.'}
   finally{button.disabled=false}
 }
 $('usda').onclick=$('product').onclick=lookup;
 search.onkeydown=$('code').onkeydown=e=>{if(e.key==='Enter')lookup()};
 $('camera').onclick=()=>$('live').click();
 $('pick').onclick=()=>$('gallery').click();
 const pasted=$('pastePanel').querySelector('textarea');
 function parse(text){
   const values=readLabel(text);
   if(values.every(v=>v==null)){
     feedback.textContent='No nutrients recognized. Try a clearer label or paste the text below.';return;
   }
   feedback.textContent='Check the amounts against your label.';
   review({name:$('labelName').value.trim(),values,note:'Label scan · use the printed serving size. Verify every number.'});
 }
 $('parse').onclick=()=>parse(pasted.value);
 for(const file of [$('live'),$('gallery')])file.onchange=async()=>{
   const photo=file.files[0];file.value='';
   if(!photo)return;
   const id=++revision,day=$('date').value;
   const url=URL.createObjectURL(photo);
   $('camera').disabled=$('pick').disabled=true;
   feedback.textContent=mode===1?'Finding barcode…':'Reading on device… First use loads the English scanner.';
   try{
     if(photo.size>24000000)throw Error();
     const img=new Image();img.src=url;await img.decode();
     if(id!==revision)return;
     const canvas=document.createElement('canvas');
     const scale=Math.min(2,1800/Math.max(img.width,img.height));
     canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
     canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
     const result=await (mode===1?scanBars(canvas):recognizeLabel(canvas));
     if(id!==revision)return;
     if(day!==$('date').value){feedback.textContent='Date changed. Select the photo again.';return}
     if(mode===1){
       if(!result){feedback.textContent='No clear barcode. Try a closer photo or enter the number.';return}
       $('code').value=result;await lookup();
     }else{pasted.value=result;parse(result)}
   }catch{if(id===revision)feedback.textContent='Could not read this photo. Try a clear JPEG under 24 MB or enter the details.'}
   finally{URL.revokeObjectURL(url);$('camera').disabled=$('pick').disabled=false}
 };
})();

// Static hosts use the public food databases directly.
const number=v=>v==null||v===''||!Number.isFinite(+v)||+v<0?null:+v;
function usda(food) {
  const list=food.foodNutrients||[];
  const nutrient=(...ids)=>ids.map(id=>number(list.find(n=>Number(n.nutrientId)===id)?.value)).find(v=>v!=null)??null;
  return {name:[food.description,food.brandOwner].filter(Boolean).join(' · '),
    values:[nutrient(1008,2047,2048),nutrient(1003),nutrient(1005),nutrient(1004),nutrient(1079)]};
}
function packaged(p){
  const n=p.nutriments||{};
  const fields=['energy-kcal','proteins','carbohydrates','fat','fiber'];
  const serving=p.serving_size&&fields.slice(0,4).every(k=>number(n[k+'_serving'])!=null);
  const base=serving?'_serving':'_100g';
  const values=fields.map(k=>number(n[k+base]));
  if(values[0]==null&&number(n['energy-kj'+base])!=null)values[0]=Math.round(n['energy-kj'+base]/4.184);
  return {name:p.product_name_en||p.product_name||p.generic_name||'Packaged food',values,
    portion:serving?p.serving_size:'100 g or 100 ml'};
}

async function fetchNutrition(endpoint,q){
 const lookup=endpoint==='barcode';
 const source=lookup?'Open Food Facts':'USDA';
 const reply=data=>data, fail=error=>({error});
 const get=url=>fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 try{
     if(lookup){
       const codes=q.length===12?[q,'0'+q]:q.length===13&&q.startsWith('0')?[q.slice(1),q]:[q];
       for(const code of codes){
         const res=await get('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,product_name_en,generic_name,serving_size,nutriments');
         if(res.status===404)continue;
         if(!res.ok)throw Error();
         const json=await res.json();
         if(json.product&&json.status!==0)return reply({items:[packaged(json.product)]});
       }
       return fail('Product not found. Try scanning its nutrition label.',404);
     }
     const res=await get('https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&pageSize=16&query='+encodeURIComponent(q));
     if(res.status===429)return fail('USDA search limit reached. Try local foods or a label.',429);
     if(!res.ok)throw Error();
     return reply({items:(await res.json()).foods.map(usda).filter(f=>f.name&&f.values.some(v=>v!=null)).slice(0,8)});
   }catch{return fail(source+' unavailable. Try your diary or scan a nutrition label.',503)}
 }

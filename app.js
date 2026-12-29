'use strict';
const $ = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const form = document.querySelector('form');
const key = 'fuelbook.v1';
const fmt = n => n.toLocaleString('en-US',{maximumFractionDigits:1});
const labels = ['Calories', 'Protein', 'Net carbs', 'Fat'];
const colors = ['#ffb46b','#e65d26','#ec9819','#cd5348'];
let state = {goals:[2000,150,200,65], days:{}};
try { state = JSON.parse(localStorage.getItem(key)) || state; }
catch { alert('Storage unavailable. Export your diary before closing.'); }

function localDate(d) {
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}
function shift(offset) {
  const d = new Date($('date').value+'T12:00:00');
  d.setDate(d.getDate()+offset);
  return localDate(d);
}
function selectDate(day) {
  $('date').value = day || localDate(new Date());
  render();
}
function totals(day) {
  const sum = [0,0,0,0];
  for (const {values:[k,p,c,f,fiber],qty} of state.days[day] || []) {
    [k,p,c-fiber,f].forEach((n,i)=>sum[i]+=qty*n);
  }
  return sum;
}
function render() {
  const day = $('date').value;
  const sums = totals(day);
  const goals = state.goals;
  const left = goals[0]-sums[0];
  const width = i => Math.min(100,100*sums[i]/goals[i])+'%';
  $('overview').innerHTML = `
    <div class="energy"><div id="ring" style="--fill:${width(0)}">
    <div><b>${fmt(Math.abs(left))}</b><small>kcal ${left<0?'over':'left'}</small></div></div>
    <aside><small>Consumed</small><b>${fmt(sums[0])}</b><br><small>Daily goal</small><b>${fmt(goals[0])}</b></aside></div>
    <div>${[1,2,3].map(i=>`
      <div class="row"><b>${labels[i]}</b>
      <span>${fmt(sums[i])} <small>/ ${fmt(goals[i])} g</small></span></div>
      <div class="track"><div style="width:${width(i)};background:${colors[i]}"></div></div>`).join('')}</div>`;
  const entries = state.days[day] || [];
  $('count').textContent = entries.length+' logged';
  $('entries').replaceChildren();
  entries.forEach(({name,meal,qty,values:[k,p,c,f,fiber]},i)=>{
    const button = document.createElement('button');
    button.className = 'row entry';
    button.innerHTML = '<span><b></b><small></small></span><span>'+fmt(k*qty)+' kcal ›</span>';
    button.querySelector('b').textContent = name;
    button.querySelector('small').textContent = meal+' × '+qty+' · '+fmt(p*qty)+'g P · '+fmt((c-fiber)*qty)+'g net C · '+fmt(f*qty)+'g F';
    button.onclick = ()=>edit(i);
    $('entries').append(button);
  });
  const week = getWeek();
  const logged = week.filter(([d])=>state.days[d]?.length);
  $('average').textContent = logged.length ? fmt(logged.reduce((s,row)=>s+row[1],0)/logged.length)+' kcal per logged day' : 'No meals logged this week';
  $('chart').replaceChildren();
  const max = Math.max(goals[0],...week.map(row=>row[1]));
  for (const [d,k] of week) {
    const button = document.createElement('button');
    button.title = d+' · '+fmt(k)+' kcal';
    button.innerHTML = (state.days[d]?.length?Math.round(k):'–')+'<i style="height:'+90*k/max+'px"></i>'+new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'});
    button.onclick = ()=>selectDate(d);
    $('chart').append(button);
  }
}
function getWeek() {
  return Array.from({length:7},(_,i)=>{
    const d = shift(i-6);
    return [d,...totals(d)];
  });
}
$('csv').onclick = ()=>{
  const rows = getWeek().map(([d,...v])=>[d,...v.map(n=>n.toFixed(3)),state.days[d]?.length||0].join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['date,kcal,protein,net_carbs,fat,entries\n'+rows.join('\n')+'\n'],{type:'text/csv'}));
  a.download = 'fuelbook-'+$('date').value+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
let index, settings;
function edit(i=-1, goals=false) {
  index=i;
  settings=goals;
  $("calcFromGoals").hidden=!goals;
  const entry=state.days[$('date').value]?.[i];
  $('title').textContent=goals?'Daily goals':entry?'Edit food':'Log food';
  $('remove').hidden=!entry;
  $('food').hidden=goals;
  $('item').disabled=$('qty').disabled=goals;
  $('item').value=entry?.name||'';
  $('qty').value=entry?.qty||1;
  $('meal').value=entry?.meal||'Breakfast';
  const values=goals?state.goals:entry?.values;
  const fields=goals?labels:['Calories','Protein','Total carbs','Fat','Fiber'];
  $('fields').innerHTML=fields.map((name,j)=>`<label>${name} ${j?'(g)':'(kcal)'}
    <input type="number" required min="${goals?0.1:0}" max="100000" step="any" value="${values?.[j]??(j===4?0:'')}"></label>`).join('');
  $('hint').textContent=goals?'These targets apply to every date.':'Enter total carbs including fiber. Fiber is subtracted once.';
  dialog.showModal();
}
function save() {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { alert('Could not save to this browser. Export before leaving.'); }
  dialog.close();
  render();
}
form.onsubmit = event=>{
  event.preventDefault();
  const values=Array.from($('fields').querySelectorAll('input'),el=>el.valueAsNumber);
  if (settings) state.goals=values;
  else {
    if(values[4]>values[2]) {
      $('hint').textContent='Fiber cannot exceed total carbs.';
      return;
    }
    const entries=state.days[$('date').value] ||= [];
    entries[index<0?entries.length:index]={name:$('item').value.trim(),meal:$('meal').value,qty:$('qty').valueAsNumber,values};
  }
  save();
};
$('remove').onclick=()=>{
  if(confirm('Delete this food?')) {
    state.days[$('date').value].splice(index,1);
    save();
  }
};
$('close').onclick=()=>dialog.close();
$('add').onclick=()=>edit();
$('goals').onclick=()=>edit(-1,true);
$('prev').onclick=()=>selectDate(shift(-1));
$('next').onclick=()=>selectDate(shift(1));
$('today').onclick=()=>selectDate();
$('date').onchange=()=>selectDate($('date').value);
selectDate();

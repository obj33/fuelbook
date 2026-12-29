'use strict';
function dailyNutrition(day, entries, today) {
  if (!entries?.length || !/^\d{4}-\d\d-\d\d$/.test(day) || day>today)
    throw Error('Choose a logged day through today.');
  const amounts = [0,0,0,0,0];
  for (const {qty,values} of entries) {
    if (!Number.isFinite(qty) || qty<=0 || values.length!==5 ||
        values.some(v=>!Number.isFinite(v)||v<0) || values[4]>values[2])
      throw Error('Check your serving and nutrient values.');
    values.forEach((value,i)=>amounts[i]+=qty*value);
  }
  if (amounts.some(v=>v>100000)) throw Error('Check unusually large totals.');
  return {day,amounts};
}
if (typeof module!=='undefined') module.exports=dailyNutrition;
else (() => {
  const ios=window.webkit?.messageHandlers?.nutrition;
  const android=window.FuelHealth;
  const target=ios?'Apple Health':android?'Health Connect':null;
  const card=document.createElement('article');
  document.querySelector('footer').before(card);
  card.innerHTML='<h2>Health connections</h2><p></p>';
  const info=card.querySelector('p');
  if (!target) {
    info.textContent='Open the installed Fuelbook app on iPhone or Android to share nutrition totals with Apple Health or Health Connect. This browser diary stays separate.';
    return;
  }
  $('csv').hidden=true;
  info.textContent='Send daily totals only. No health history is read. Send again after edits to update this day. Removing foods here leaves previous exports in Health.';
  const send=document.createElement('button');
  send.className='primary';
  send.textContent='Share with '+target;
  const status=document.createElement('p');
  status.setAttribute('role','status');
  card.append(send,status);
  const review=document.createElement('dialog');
  review.innerHTML='<h2>Review totals</h2><p></p><button>Cancel</button> <button class="primary">Allow &amp; send</button>';
  document.body.append(review);
  review.querySelector('button').onclick=()=>review.close();
  let pending;
  send.onclick=()=>{
    try {
      const day=$('date').value;
      pending=dailyNutrition(day,state.days[day],localDate(new Date()));
      const [k,p,c,f,b]=pending.amounts.map(fmt);
      review.querySelector('p').textContent=day+' · '+target+' · '+k+' kcal, '+p+' g protein, '+c+' g total carbs, '+f+' g fat and '+b+' g fiber. Avoid sharing the same food from another app.';
      review.showModal();
    } catch(e) { status.textContent=e.message; }
  };
  window.healthResult=code=>{
    send.disabled=false;
    status.textContent=({ok:'Sent '+pending.day+' to '+target+'.',denied:'Allow nutrition writes in '+target+' settings and try again.',missing:target+' is unavailable. Check installation and updates.'})[code]||'Could not send. Check permissions and retry.';
  };
  review.querySelector('.primary').onclick=()=>{
    review.close();
    send.disabled=true;
    status.textContent='Waiting for '+target+'…';
    try {
      if (ios) ios.postMessage(pending);
      else android.send(JSON.stringify(pending));
    } catch { window.healthResult('error'); }
  };
})();

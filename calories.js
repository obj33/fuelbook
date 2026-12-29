'use strict';
function caloriePlan({sex,age,cm,kg,activity,goal}) {
  // Health Canada adult DRI equations, in ascending activity order.
  const equations={
    m:[[753.07,6.50,14.10],[581.47,8.30,14.94],[1004.82,6.52,15.91],[-517.88,15.61,19.11]],
    f:[[584.90,5.72,11.71],[575.77,6.60,12.14],[710.25,6.54,12.34],[511.83,9.07,12.56]]
  };
  const change={lose:-300,maintain:0,gain:300};
  if(!Number.isInteger(age)||age<19||age>110)throw Error('This estimate is for adults aged 19 to 110.');
  if(!Number.isFinite(cm)||!Number.isFinite(kg)||cm<100||cm>250||kg<30||kg>500)
    throw Error('Check height, weight and units. These measurements are outside the calculator range.');
  if(!Object.hasOwn(equations,sex)||!Number.isInteger(activity)||activity<0||activity>3||!Object.hasOwn(change,goal))
    throw Error('Choose an equation, activity level and goal.');
  if(goal==='lose'&&kg/(cm/100)**2<18.5)
    throw Error('Your weight is low for your height. Ask a clinician about an appropriate goal before attempting weight loss.');
  const [base,h,w]=equations[sex][activity];
  const maintenance=Math.round((base-(sex==='m'?10.83:7.01)*age+h*cm+w*kg)/10)*10;
  const target=maintenance+change[goal];
  if(target<(sex==='m'?1500:1200)||target>6500)
    throw Error('This estimate is outside Fuelbook’s suggested range. Check your details or ask a dietitian for a personal goal.');
  return {target,maintenance,delta:change[goal]};
}
function metricHeight(feet,inches){return (feet*12+inches)*2.54}
if(typeof module!=='undefined')module.exports={caloriePlan,metricHeight};
else (()=>{
  const modal=$('calculator'),profile=$('profile'),result=$('recommendation');
  let plan=null;
  function invalidate(){
    plan=null;result.hidden=true;$('calcError').textContent='';
  }
  function open(){
    invalidate();
    modal.showModal();
    modal.scrollTop=0;
  }
  $('openCalc').onclick=open;
  $('calcFromGoals').onclick=()=>{dialog.close();open()};
  $('dismissCalc').onclick=()=>modal.close();
  profile.oninput=invalidate;
  profile.onchange=invalidate;
  $('gender').onchange=()=>{
    $('formulaRow').hidden=$('formula').disabled=$('gender').value!=='other';
  };
  const value=id=>$(id).valueAsNumber;
  $('units').onchange=()=>{
    const metric=$('units').value==='metric';
    const height=metric?metricHeight(value('feet'),value('inches')):value('cm');
    if(metric)$('cm').value=Number.isFinite(height)?Number(height.toFixed(2)):'';
    else {
      const total=Math.round(height/2.54*100)/100;
      $('feet').value=Number.isFinite(total)?Math.floor(total/12):'';
      $('inches').value=Number.isFinite(total)?Number((total%12).toFixed(2)):0;
    }
    if($('bodyWeight').value)$('bodyWeight').value=Number((value('bodyWeight')*(metric?0.45359237:1/0.45359237)).toFixed(3));
    $('feetRow').hidden=$('feet').disabled=$('inches').disabled=metric;
    $('cmRow').hidden=$('cm').disabled=!metric;
    $('weightUnit').textContent=metric?'kg':'lb';
  };
  profile.onsubmit=event=>{
    event.preventDefault();invalidate();
    const metric=$('units').value==='metric';
    try{
      plan=caloriePlan({
        sex:$('gender').value==='other'?$('formula').value:$('gender').value,
        age:value('years'),activity:Number($('activity').value),goal:$('direction').value,
        cm:metric?value('cm'):metricHeight(value('feet'),value('inches')),
        kg:value('bodyWeight')*(metric?1:0.45359237)
      });
      $('targetKcal').textContent=fmt(plan.target);
      $('explanation').textContent='Estimated maintenance is '+fmt(plan.maintenance)+' kcal/day. '+
        (plan.delta===0?'No adjustment for maintenance.':(plan.delta>0?'Added 300 kcal for gain.':'Subtracted 300 kcal for loss.'))+
        ' Current goal is '+fmt(state.goals[0])+' kcal.';
      result.hidden=false;
      result.scrollIntoView({block:'nearest'});
    }catch(e){$('calcError').textContent=e.message;$('calcError').scrollIntoView({block:'nearest'})}
  };
  $('useTarget').onclick=()=>{
    if(!plan||result.hidden)return;
    const updated={...state,goals:[plan.target,...state.goals.slice(1)]};
    try{localStorage.setItem(key,JSON.stringify(updated))}
    catch{$('calcError').textContent='Storage unavailable. Your goal was not changed.';return}
    state=updated;
    modal.close();render();
    $('goalReceipt').textContent='Calorie goal updated.';
  };
  dialog.addEventListener('close',()=>{$('goalReceipt').textContent=''});
})();

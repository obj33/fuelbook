'use strict';
function readLabel(text){
 const clean=text.replace(/\r/g,'').replace(/(\d),(\d)/g,'$1.$2');
 const get=(name,unit=true)=>{
   const r=new RegExp('(?:^|\\n)\\s*'+name+'[ :\\t]*(?:\\n\\s*)?(\\d{1,5}(?:\\.\\d+)?)'+(unit?'\\s*(?:g\\b|grams?\\b)':'(?![\\d.])'),'i');
   const m=clean.match(r);
   return m?Number(m[1]):null;
 };
 return [get('calories',false),get('protein'),get('total\\s+carb(?:ohydrates?|s)?'),get('total\\s+fat'),get('(?:dietary\\s+)?fib(?:er|re)')];
}
function validCode(s){
 if(!/^(?:\d{8}|\d{12,14})$/.test(s))return false;
 return [...s].reverse().reduce((a,c,i)=>a+Number(c)*(i%2?3:1),0)%10===0;
}
// UPC-A uses EAN-13 with a leading zero. Match the four run widths per digit.
const widths=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
const parity=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function digit(w,allowG){
 const unit=w.reduce((a,b)=>a+b,0)/7;
 let best=1.15, match;
 for(let i=0;i<(allowG?20:10);i++){
   const pat=widths[i%10];
   const score=w.reduce((s,x,j)=>s+(x/unit-Number(pat[i<10?j:3-j]))**2,0);
   if(score<best){match=[String(i%10),i<10?'L':'G'];best=score}
 }
 return match;
}
function decodeRuns(runs){
 for(const n of [6,4])for(let k=0;k+8*n+11<=runs.length;k+=2){
   const mid=k+3+n*4,end=mid+5+n*4;
   const guards=[...runs.slice(k,k+3),...runs.slice(mid,mid+5),...runs.slice(end,end+3)];
   if(Math.max(...guards)>Math.min(...guards)*3)continue;
   let s='',p='';
   for(let i=0;i<n*2;i++){
     const j=k+3+i*4+(i>=n?5:0),pair=digit(runs.slice(j,j+4),i<n&&n===6);
     if(!pair)break;
     s+=pair[0];if(i<n)p+=pair[1];
   }
   if(s.length!==n*2)continue;
   if(n===6){const first=parity.indexOf(p);if(first<0)continue;s=first+s}
   if(validCode(s))return s;
 }
}
function decodeLine(line){
 const low=Math.min(...line),high=Math.max(...line);
 if(high-low<45)return;
 const threshold=(low+high)/2;
 const runs=[];let dark=false;
 for(const v of line){
   if((v<threshold)!==dark){dark=!dark;runs.push(1)}
   else if(runs.length)runs[runs.length-1]++;
 }
 if(!dark)runs.pop();
 return decodeRuns(runs)||decodeRuns(runs.reverse());
}
async function scanBars(canvas){
 if(window.BarcodeDetector)try{
   const res=await new BarcodeDetector().detect(canvas);
   const code=res.find(x=>validCode(x.rawValue))?.rawValue;
   if(code)return code;
 }catch{}
 const {width:w,height:h}=canvas;
 const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const seen=new Map();
 for(const vertical of [false,true]){
   const length=vertical?h:w,depth=vertical?w:h;
   for(const slope of [0,.12,-.12,.25,-.25,.45,-.45]){
     for(let offset=1;offset<28;offset++){
       const line=[];
       for(let i=0;i<length;i++){
         const j=Math.round(depth*offset/28+slope*(i-length/2));
         if(j>=0&&j<depth)line.push(data[(vertical?i*w+j:j*w+i)*4+1]);
       }
       const result=decodeLine(line);
       if(result&&seen.has(result))return result;
       if(result)seen.set(result,true);
     }
   }
 }
 return '';
}
async function recognizeLabel(canvas){
 if(!window.Tesseract)await new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src= './tesseract.min.js';script.onload=resolve;script.onerror=reject;
   document.head.append(script);
 });
 const worker=await Tesseract.createWorker('eng',1,{
   workerPath:'./worker.min.js',workerBlobURL:false,corePath: './tesseract-core-lstm.js',
   langPath:new URL('.',document.baseURI).href.slice(0,-1),gzip:false
 });
 try{
   await worker.setParameters({tessedit_pageseg_mode:'6'});
   return (await worker.recognize(canvas)).data.text;
 }finally{await worker.terminate()}
}
if(typeof module!=='undefined')module.exports={readLabel,validCode,decodeLine};

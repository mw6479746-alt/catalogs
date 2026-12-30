/* المساعدة الصوتية - Gemini Live عن طريق Firebase AI Logic */
(function(){
/* الصق هنا appId من Firebase: Project settings ← Your apps ← Web app */
var APP_ID='1:302163432957:web:176a7f719b05582831b594';
var MODELS=['gemini-4-live','gemini-3.8-live']; /* لو الأول فشل يجرب التاني */
var MAX_MS=3*60*1000; /* أقصى مدة للمكالمة */
var V='https://www.gstatic.com/firebasejs/13.5.1/';
var LIVE=!!APP_ID&&!!navigator.mediaDevices&&!!window.AudioWorkletNode;

function key(id,variant,part,grams){
  var x=P[id];if(!x)return {error:'المنتج مش موجود، دوري بـ search_products الأول'};
  var k=id,v=null;
  if(x.variants&&x.variants.length){
    v=x.variants.filter(function(a){return a.id===variant})[0];
    if(!v)return {error:'اسألي العميل يختار الشكل',variants:x.variants.map(function(a){return {variant_id:a.id,name:a.n}})};
    k+='@'+v.id;
  }
  if(grams){if(!((v&&v.g)||x.gram))return {error:'المنتج ده مش بيتباع بالجرام'};return {k:k+'~g'}}
  if(part!==undefined&&part!==null){if(!x.parts||!x.parts[part])return {error:'القطعة مش موجودة'};k+='~'+part}
  return {k:k};
}
function info(x){
  return {id:x.id,name:x.name,price:x.price,unit:x.gram?'لتر':x.parts?'مجموعة':'قطعة',price_per_gram:x.gram,details:(x.desc||'').slice(0,200),
    variants:(x.variants||[]).map(function(v){return {variant_id:v.id,name:v.n,price:v.p||x.price,details:v.d}}),
    parts:(x.parts||[]).map(function(a,i){return {part:i,name:a.n,price:a.p}})};
}
var T={
  search_products:function(a){
    var l=voiceFind(a.query||'');
    term='';document.getElementById('q').value='';
    if(l.length){var i=CATALOG.sections.findIndex(function(s){return s.items.indexOf(l[0])>-1});setCat(i)}
    return {results:l.map(info)};
  },
  add_to_cart:function(a){
    var r=key(a.product_id,a.variant_id,a.part,a.grams);if(r.error)return r;
    if(a.grams){if(a.grams<minG())return {error:'أقل كمية '+minG()+' جرام'};cart[r.k]=Math.round(a.grams);save();draw()}
    else chg(r.k,Math.max(1,Math.round(a.quantity||1)));
    return {added:true,line_total:line(r.k),cart_total:tot()[0]};
  },
  show_cart:function(){
    openCart();
    return {total:tot()[0],items:Object.keys(cart).filter(ok).map(function(k){return {name:P[pid(k)].name+(isV(k)?' - '+vOf(k).n:''),amount:cart[k]+(isG(k)?' جرام':''),line_total:line(k)}})};
  }
};
var S={type:'string'},N={type:'number'};
function obj(p,req){return {type:'object',properties:p,required:req||[]}}
var TOOLS=[{functionDeclarations:[
  {name:'search_products',description:'البحث في منتجات الكتالوج. ابعتي اسم المنتج أو نوعه بالعربي.',parameters:obj({query:S},['query'])},
  {name:'add_to_cart',description:'إضافة منتج للسلة بعد موافقة العميل',parameters:obj({product_id:S,variant_id:S,part:N,quantity:N,grams:N},['product_id'])},
  {name:'show_cart',description:'عرض السلة وإجماليها',parameters:obj({})}
]}];
var SYS='إنتي "مي" مساعدة مبيعات في PROTEIN and COSMETICS، بتبيعي بالجملة لأصحاب الكوافيرات ومراكز التجميل. اتكلمي مصري بسيط وردودك قصيرة. '+
 'متقوليش أي منتج أو سعر من دماغك: دوري الأول بـ search_products. لو المنتج ليه أشكال أو قطع أو بيتباع بالجرام، اسألي العميل قبل ما تضيفي. '+
 'متوعديش بنتايج علاجية ولا تقولي معلومة مش موجودة في تفاصيل المنتج. الأسعار مش شاملة الشحن. '+
 'متاخديش اسم أو رقم أو عنوان بالصوت: اعرضي السلة وقولي للعميل يكتب بياناته ويدوس إرسال على واتساب.';

/* نسجل سبب قفل الاتصال عشان يظهر في رسالة الخطأ */
var why='',WS=window.WebSocket;
window.WebSocket=function(u,p){var w=p===undefined?new WS(u):new WS(u,p);w.addEventListener('close',function(e){if(String(u).indexOf('BidiGenerateContent')>-1)why=e.code+' '+e.reason});return w};
window.WebSocket.prototype=WS.prototype;['CONNECTING','OPEN','CLOSING','CLOSED'].forEach(function(k,i){window.WebSocket[k]=i});
var lib=null;
function load(){
  return lib||(lib=Promise.all([import(V+'firebase-app.js'),import(V+'firebase-ai.js')]).then(function(m){
    var app=m[0].initializeApp({apiKey:FB_KEY,projectId:FB_PROJECT,appId:APP_ID},'assistant'),ai=m[1];
    var back=ai.getAI(app,{backend:new ai.GoogleAIBackend()});
    return {ai:ai,models:MODELS.map(function(name){return ai.getLiveGenerativeModel(back,{
      model:name,systemInstruction:SYS,tools:TOOLS,
      generationConfig:{responseModalities:[ai.ResponseModality.AUDIO],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}}})})};
  }).catch(function(e){lib=null;throw e}));
}
var old=document.getElementById('mic');
if(!LIVE&&!old)return;
if(old)old.style.display='none';
var css=document.createElement('style');css.textContent=
'#mai{position:fixed;right:10px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:19;width:88px;height:99px;padding:0;border:0;background:none;cursor:pointer}'+
'#mai svg{width:100%;height:100%;overflow:visible;animation:mfl 3s ease-in-out infinite;filter:drop-shadow(0 8px 10px rgba(0,0,0,.3))}'+
'#mai .eye{transform-box:fill-box;transform-origin:center;animation:mbl 4s infinite}'+
'#mai .mo{transform-box:fill-box;transform-origin:center;display:none}#mai .ring{display:none;transform-origin:50px 62px}'+
'#mai.listen .ring{display:block;animation:mrg 1.4s ease-out infinite}'+
'#mai.think svg{animation:mth .9s ease-in-out infinite}'+
'#mai.talk svg{animation:mtk .5s ease-in-out infinite}#mai.talk .sm{display:none}#mai.talk .mo{display:block;animation:mmo .28s ease-in-out infinite alternate}'+
'#maib{position:fixed;right:14px;bottom:calc(178px + env(safe-area-inset-bottom));z-index:19;max-width:220px;background:#fff;color:#111;border:1px solid #e5e5df;border-radius:14px 14px 4px 14px;padding:9px 13px;font-size:13px;line-height:1.6;box-shadow:0 6px 18px rgba(0,0,0,.18)}#maib[hidden]{display:none}'+
'@keyframes mfl{50%{transform:translateY(-7px)}}@keyframes mbl{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}'+
'@keyframes mrg{from{transform:scale(.9);opacity:.9}to{transform:scale(1.5);opacity:0}}@keyframes mth{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}'+
'@keyframes mtk{50%{transform:translateY(-4px) scale(1.06,.96)}}@keyframes mmo{from{transform:scaleY(.25)}to{transform:scaleY(1.2)}}';
document.head.appendChild(css);
var b=document.createElement('button');b.id='mai';b.type='button';b.setAttribute('aria-label','كلّم مي');
b.innerHTML='<svg viewBox="0 0 100 112"><circle class="ring" cx="50" cy="62" r="42" fill="none" stroke="#f5c400" stroke-width="4"/>'+
/* الشعر من ورا */
'<circle cx="50" cy="13" r="13" fill="#4a2a1a"/>'+
'<path d="M50 14C22 14 12 36 13 60c1 18-3 27-6 33 12 6 24 3 28-5h30c4 8 16 11 28 5-3-6-7-15-6-33 1-24-9-46-37-46Z" fill="#4a2a1a"/>'+
/* الرقبة واللبس */
'<path d="M42 82h16v14H42Z" fill="#e8ab80"/>'+
'<path d="M16 112c2-15 13-20 26-21q8 9 16 0c13 1 24 6 26 21Z" fill="#111"/>'+
'<path d="M37 99h26l3 13H34Z" fill="#f5c400"/>'+
/* الوش */
'<circle cx="21" cy="59" r="6" fill="#f4bd92"/><circle cx="79" cy="59" r="6" fill="#f4bd92"/>'+
'<circle cx="21" cy="66" r="3" fill="#f5c400"/><circle cx="79" cy="66" r="3" fill="#f5c400"/>'+
'<ellipse cx="50" cy="56" rx="29" ry="31" fill="#f8c9a0"/>'+
/* القُصة والتوكة */
'<path d="M20 55C17 30 32 21 50 21s34 10 30 34c-5-9-10-13-14-16C56 45 35 42 20 55Z" fill="#4a2a1a"/>'+
'<path d="M37 21q13-7 26 0" fill="none" stroke="#f5c400" stroke-width="5" stroke-linecap="round"/>'+
'<path d="M32 49q6-4 12-1M56 48q6-3 12 1" fill="none" stroke="#4a2a1a" stroke-width="2.5" stroke-linecap="round"/>'+
'<g fill="#2a170d"><ellipse class="eye" cx="38" cy="58" rx="5" ry="6.5"/><ellipse class="eye" cx="62" cy="58" rx="5" ry="6.5"/></g>'+
'<circle cx="40" cy="55.5" r="1.8" fill="#fff"/><circle cx="64" cy="55.5" r="1.8" fill="#fff"/>'+
'<ellipse cx="29" cy="69" rx="5" ry="3" fill="#f2857a" opacity=".55"/><ellipse cx="71" cy="69" rx="5" ry="3" fill="#f2857a" opacity=".55"/>'+
'<path d="M49 63q-2 5 2 5" fill="none" stroke="#d99a70" stroke-width="2" stroke-linecap="round"/>'+
'<path class="sm" d="M41 73q9 9 18 0" fill="none" stroke="#c0392b" stroke-width="3.5" stroke-linecap="round"/>'+
'<ellipse class="mo" cx="50" cy="76" rx="7" ry="6" fill="#8e2a22"/></svg>';
var bub=document.createElement('div');bub.id='maib';bub.hidden=true;
document.body.appendChild(bub);document.body.appendChild(b);
var bt=null;
/* لو رفعت mai-idle.mp4 و mai-talk.mp4 على الريبو، تظهر البنت الحقيقية بدل الرسمة */
(function(){
  function vid(src){var v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=src;
    v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;border:3px solid #f5c400;background:#111';return v}
  var i=vid('mai-idle.mp4'),t=vid('mai-talk.mp4'),n=0;
  function ready(){
    if(++n<2)return;
    b.innerHTML='';b.style.width=b.style.height='92px';b.appendChild(i);b.appendChild(t);
    function sync(){var k=b.className==='talk';t.style.display=k?'block':'none';i.style.display=k?'none':'block';(k?t:i).play().catch(function(){});(k?i:t).pause()}
    new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['class']});sync();
  }
  i.addEventListener('loadeddata',ready,{once:true});t.addEventListener('loadeddata',ready,{once:true});i.load();t.load();
})();
function say(t,ms){clearTimeout(bt);bub.textContent=t;bub.hidden=!t;if(t&&ms)bt=setTimeout(function(){bub.hidden=true},ms)}
function mood(m){if(b.className!==m)b.className=m}
say('أهلاً، أنا مي 👋 دوس عليا واطلب بصوتك',6000);
/* من غير appId: المساعدة تشغّل البحث بالصوت البسيط */
if(!LIVE){
  b.onclick=function(){old.click()};
  new MutationObserver(function(){var on=old.textContent==='⏺';mood(on?'listen':'');say(on?'سامعاك...':'')}).observe(old,{childList:true,characterData:true,subtree:true});
  return;
}
/* بق مي يتحرك طول ما صوتها شغال */
var endAt=0,actx=null,P0=window.AudioBufferSourceNode&&AudioBufferSourceNode.prototype;
if(P0){
  var st=P0.start,sp=P0.stop;
  P0.start=function(w){if(this.buffer){actx=this.context;endAt=Math.max(endAt,Math.max(w||0,actx.currentTime)+this.buffer.duration)}return st.apply(this,arguments)};
  P0.stop=function(){endAt=0;return sp.apply(this,arguments)};
}
var session=null,talk=null,timer=null,busy=false;
var tick=null;
function stop(){
  clearTimeout(timer);clearInterval(tick);endAt=0;mood('');say('');var t=talk,s=session;talk=session=null;busy=false;
  if(t)t.stop().catch(function(){});if(s)s.close().catch(function(){});
}
function handle(calls){
  var c=calls[0],res;mood('think');
  try{res=T[c.name]?T[c.name](c.args||{}):{error:'أمر غير معروف'}}catch(e){res={error:e.message}}
  return Promise.resolve({id:c.id,name:c.name,response:res});
}
b.onclick=function(){
  if(session||busy){stop();return}
  if(!window.__drawn)return;
  busy=true;mood('think');say('ثانية واحدة...');
  load().then(function(l){
    var i=0;
    function open(){return l.models[i].connect().catch(function(e){if(++i<l.models.length&&busy)return open();throw e})}
    return open().then(function(s){
      if(!busy){s.close();return}
      session=s;
      return l.ai.startAudioConversation(s,{functionCallingHandler:handle}).then(function(t){
        if(session!==s){t.stop();return}
        talk=t;say('سامعاك، اتكلم (دوس عليا عشان أقفل)',5000);timer=setTimeout(stop,MAX_MS);
        tick=setInterval(function(){mood(actx&&actx.currentTime<endAt?'talk':'listen')},120);
      });
    });
  }).catch(function(e){console.error(e);stop();alert('المساعدة مش متاحة دلوقتي، اطلب من الكتالوج عادي\n'+e.message+(why?'\nالسبب: '+why:''))});
};
})();

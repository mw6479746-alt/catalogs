/* البحث بالصوت (مجاني - صوت المتصفح) */
(function(){
var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
var STOP='عايز عاوز عايزه محتاج هات هاتلي وريني ورينى ضيف اضيف من في فى على لو سمحت ممكن جرام جم كيلو لتر نص ربع و يا ال'.split(' ');
var NUM={'خمسين':50,'ميه':100,'مايه':100,'ميت':100,'ميتين':200,'متين':200,'ربع':250,'تلتميه':300,'نص':500,'خمسميه':500};
function clean(s){return norm(String(s)).replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}).replace(/[^\u0621-\u064Aa-z0-9 ]/g,' ')}
function bare(w){return w.length>4?w.replace(/^(ال|وال|بال|لل)/,''):w}
function words(s){return clean(s).split(/\s+/).filter(Boolean).map(bare)}
function grams(said){
  var t=clean(said);if(!/جرام|جم/.test(t))return 0;
  var m=t.match(/(\d+)\s*(جرام|جم)/);if(m)return +m[1];
  var w=words(said);for(var i=0;i<w.length;i++)if(NUM[w[i]])return NUM[w[i]];
  return 0;
}
function find(said){
  var stop=STOP.map(function(w){return norm(w)});
  var q=words(said).filter(function(w){return stop.indexOf(w)<0&&!NUM[w]&&!/^\d+$/.test(w)});
  if(!q.length)return [];
  var res=[];
  CATALOG.sections.forEach(function(s){s.items.forEach(function(x){
    var hay=words([x.name,s.name].concat((x.variants||[]).map(function(v){return v.n})).join(' ')).join(' ');
    var n=q.filter(function(w){return hay.indexOf(w)>-1}).length;
    if(n)res.push({x:x,n:n});
  })});
  var best=Math.max.apply(null,res.map(function(r){return r.n}).concat(0));
  return res.filter(function(r){return r.n===best}).slice(0,8).map(function(r){return r.x});
}
function pick(id,g){
  var x=P[id];
  if(x.variants&&x.variants.length)return variantsUI(id);
  if(g&&x.gram){addG(id);document.getElementById('gI').value=g;gT();return}
  chg(id,1);closeSh();
}
function show(said){
  var list=find(said),g=grams(said),pn=document.getElementById('pn');
  pv=null;document.getElementById('sh').style.display='flex';
  pn.innerHTML='<h2 style="margin:0 0 6px">سمعت: "'+esc(said)+'"</h2>'+
    (list.length?list.map(function(x){return '<div class="row"><span>'+esc(x.name)+'<br><small style="color:#6b6b66">'+(g&&x.gram?g+' جرام':fmt(x.variants?vmin(x):x.price)+' ج.م')+'</small></span><button class="add" style="margin:0" data-v="'+x.id+'">'+(x.variants?'اختار الشكل':'+ أضف')+'</button></div>'}).join(''):'<div class="emp">ملقتش المنتج، جرب تقول اسمه بس</div>')+
    '<button class="clr" onclick="closeSh()">قفل</button>';
  pn.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){pick(b.dataset.v,g)}});
}
window.voiceShow=show;window.voiceFind=find;
if(!SR)return; /* المتصفح مش بيدعم الصوت: الزرار مش بيظهر */
var b=document.createElement('button');b.id='mic';b.type='button';b.textContent='🎤';b.setAttribute('aria-label','اطلب بصوتك');
b.style.cssText='position:fixed;right:14px;bottom:calc(86px + env(safe-area-inset-bottom));width:56px;height:56px;border-radius:50%;border:2px solid #f5c400;background:#111;font-size:24px;z-index:19;box-shadow:0 6px 18px rgba(0,0,0,.3)';
document.body.appendChild(b);
var rec=null;
function idle(){rec=null;b.textContent='🎤';b.style.background='#111'}
b.onclick=function(){
  if(rec){rec.stop();return}
  if(!window.__drawn)return;
  rec=new SR();rec.lang='ar-EG';rec.interimResults=false;
  rec.onresult=function(e){show(e.results[0][0].transcript)};
  rec.onerror=function(e){if(e.error==='not-allowed')alert('اسمح للموقع يستخدم المايك');else if(e.error!=='aborted')alert('ماسمعتش كويس، جرب تاني')};
  rec.onend=idle;
  b.textContent='⏺';b.style.background='#c0392b';rec.start();
};
})();

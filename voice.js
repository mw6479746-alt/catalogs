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
var VERBS='عايز عاوز عايزه عاوزه محتاج محتاجه هات هاتلي جيب جيبلي وريني ورينى اعرض اعرضلي ضيف اضيف من في فى على عن لو سمحت ممكن يا انا كل كله كلها جميع قايمه قائمه انواع نوع منتجات المنتجات منتج قسم عندك عندكم ايه اللي و كمان وكمان'.split(' ');
/* يقسم الجملة لو العميل طلب أكتر من حاجة: "ميكس كوفي وبرو فيلر" */
function parts(said,vocab){
  var out=[[]];
  clean(said).split(/\s+/).filter(Boolean).forEach(function(w){
    if(w==='و'||w==='كمان'||w==='وكمان'){out.push([]);return}
    if(w.length>2&&w.charAt(0)==='و'&&vocab.indexOf(' '+bare(w))<0&&vocab.indexOf(' '+bare(w.slice(1)))>-1){out.push([]);w=w.slice(1)}
    out[out.length-1].push(bare(w));
  });
  return out.filter(function(p){return p.length});
}
function has(hay,q){return q.filter(function(w){return hay.indexOf(w)>-1}).length}
function text(list){return ' '+words(list.join(' ')).join(' ')+' '}
function names(x){return [x.name].concat((x.variants||[]).map(function(v){return v.n}))}
function find(said){
  var secs=CATALOG.sections,all=[],out=[];
  secs.forEach(function(s){all.push(s.name);s.items.forEach(function(x){all=all.concat(names(x))})});
  var vocab=text(all),verbs=VERBS.map(function(w){return bare(norm(w))}),stop=STOP.map(function(w){return norm(w)});
  function put(l){l.forEach(function(x){if(out.indexOf(x)<0)out.push(x)})}
  parts(said,vocab).forEach(function(p){
    var k=p.filter(function(w){return verbs.indexOf(w)<0&&!/^\d+$/.test(w)&&w!=='جرام'&&w!=='جم'});
    var q=k.filter(function(w){return stop.indexOf(w)<0&&!NUM[w]});
    if(!q.length)return;
    /* اسم قسم؟ هات القسم كله */
    var sec=secs.filter(function(s){return has(text([s.name]),k)===k.length});
    if(!sec.length)sec=secs.filter(function(s){return has(text([s.name]),q)===q.length});
    var same=sec.filter(function(s){return words(s.name).join(' ')===q.join(' ')});if(same.length)sec=same;
    if(sec.length){sec.forEach(function(s){put(s.items)});return}
    var res=[];
    secs.forEach(function(s){s.items.forEach(function(x){
      var n=has(text(names(x)),q),m=has(text(names(x).concat(s.name)),q);
      if(n)res.push({x:x,n:n*10+m});
    })});
    var best=Math.max.apply(null,res.map(function(r){return r.n}).concat(0));
    put(res.filter(function(r){return r.n===best}).map(function(r){return r.x}));
  });
  return out;
}
var back=null,wrapped=false;
function pick(id,g,said){
  var x=P[id],v=x.variants&&x.variants.length;
  if(v||(g&&x.gram)){
    /* بعد ما يخلص من الشاشة دي يرجع للقايمة */
    if(!wrapped){wrapped=true;var c=window.closeSh;window.closeSh=function(){c();if(back){var f=back;back=null;f()}}}
    back=function(){show(said)};
    if(v)return variantsUI(id);
    addG(id);document.getElementById('gI').value=g;gT();return;
  }
  var top=document.getElementById('pn').scrollTop;
  chg(id,1);show(said);document.getElementById('pn').scrollTop=top;
}
function show(said){
  var list=find(said),g=grams(said),pn=document.getElementById('pn');
  pv=null;document.getElementById('sh').style.display='flex';
  pn.innerHTML='<h2 style="margin:0 0 6px">سمعت: "'+esc(said)+'"</h2>'+
    (list.length?'<div style="color:#6b6b66;font-size:13px">'+list.length+' منتج</div>'+list.map(function(x){var n=cart[x.id]||0;return '<div class="row"><span>'+esc(x.name)+'<br><small style="color:#6b6b66">'+(g&&x.gram?g+' جرام':fmt(x.variants&&x.variants.length?vmin(x):x.price)+' ج.م')+' • '+esc(CATALOG.sections.filter(function(c){return c.items.indexOf(x)>-1})[0].name)+'</small></span><button class="add" style="margin:0" data-v="'+x.id+'">'+(x.variants&&x.variants.length?'اختار الشكل':n?'في السلة: '+n+' +':'+ أضف')+'</button></div>'}).join(''):'<div class="emp">ملقتش المنتج، جرب تقول اسمه بس</div>')+
    '<button class="send" style="background:#111;color:#f5c400" id="vc">تم</button>';
  document.getElementById('vc').onclick=function(){back=null;closeSh()};
  pn.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){pick(b.dataset.v,g,said)}});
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

/* إعدادات Firebase و Cloudinary */
var FB_KEY='AIzaSyAAH4h-9AwfbiMOhZW3XU7UZg-lESyG4Tk';
var FB_PROJECT='proteinandcosmetic';
var CLOUD_NAME='zvudniha';      // لو الـ Cloud name مختلف غيّره هنا بس
var UPLOAD_PRESET='products';

var FB_DOC='https://firestore.googleapis.com/v1/projects/'+FB_PROJECT+'/databases/(default)/documents/catalog/main';

// بيرجّع {data,time} ، أو null لو لسه مفيش بيانات متخزنة، أو خطأ لو الاتصال فشل
function fbRead(ms){
  var ac=window.AbortController?new AbortController():null,t=ac&&setTimeout(function(){ac.abort()},ms||8000);
  return fetch(FB_DOC+'?key='+FB_KEY,{cache:'no-store',signal:ac?ac.signal:undefined}).then(function(r){
    if(r.status===404)return r.json().then(function(j){
      if(!/Document .* not found/i.test((j.error||{}).message||''))throw new Error('قاعدة بيانات Firestore لسه ماتعملتش');return null});
    if(!r.ok)throw new Error('Firestore '+r.status);
    return r.json().then(function(j){return{data:JSON.parse(j.fields.json.stringValue),time:j.updateTime}});
  }).finally(function(){clearTimeout(t)});
}
function imgUrl(C,id){var u=C&&C.urls&&C.urls[id];return u?u.replace('/upload/','/upload/f_auto,q_auto/'):'img-'+id+'.jpg'}

// للموقع: Firebase الأول، ولو فشل آخر نسخة محفوظة، وبعدها products.js
function startApp(){
  function run(d){
    if(d){CATALOG_LIVE=d}
    var C=CATALOG_LIVE||CATALOG;
    if(typeof IMGT==='undefined')window.IMGT={};
    for(var k in (C.thumbs||{}))IMGT[k]=C.thumbs[k];
    window.CATALOG_DATA=C;
    var s=document.createElement('script');s.textContent='var CATALOG_FINAL=window.CATALOG_DATA;\n'+document.getElementById('app').textContent;
    document.body.appendChild(s);
  }
  var saved=null;try{saved=JSON.parse(localStorage.getItem('fbcat')||'null')}catch(e){}
  fbRead(5000).then(function(r){
    if(r){try{localStorage.setItem('fbcat',JSON.stringify(r.data))}catch(e){}run(r.data)}else run(null);
  },function(){run(saved)});
}
var CATALOG_LIVE=null;

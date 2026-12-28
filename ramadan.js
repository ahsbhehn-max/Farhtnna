(function(){
  'use strict';
  var $=function(id){return document.getElementById(id);};
  var fields={to:$('toName'),from:$('fromName'),message:$('messageText')};
  var inputs={to:$('toInput'),from:$('fromInput'),message:$('messageInput')};
  var defaults={to:'أحبّتنا',from:'أحمد',message:'بمناسبة حلول شهر رمضان المبارك، نسأل الله أن يملأ أيامكم نوراً، وقلوبكم طمأنينة، وبيوتكم بركة، وأن يتقبّل منكم الصيام والقيام وصالح الأعمال.'};
  function clean(value,max){return String(value||'').trim().slice(0,max);}
  function readParams(){
    var p=new URLSearchParams(location.search);
    var data={to:clean(p.get('to'),50),from:clean(p.get('from'),40),message:clean(p.get('message'),300)};
    Object.keys(data).forEach(function(k){if(data[k]){fields[k].textContent=data[k];inputs[k].value=data[k];}});
  }
  function apply(){
    var data={to:clean(inputs.to.value,50)||defaults.to,from:clean(inputs.from.value,40)||defaults.from,message:clean(inputs.message.value,300)||defaults.message};
    Object.keys(data).forEach(function(k){fields[k].textContent=data[k];});
    $('status').textContent='تم تحديث التهنئة بنجاح.';
    return data;
  }
  $('editToggle').addEventListener('click',function(){
    var open=$('editor').hidden;
    $('editor').hidden=!open;this.setAttribute('aria-expanded',String(open));
    if(open)$('editor').scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  $('applyBtn').addEventListener('click',apply);
  $('shareBtn').addEventListener('click',function(){
    var d=apply(),url=new URL(location.href);
    url.search='';
    Object.keys(d).forEach(function(k){url.searchParams.set(k,d[k]);});
    var link=url.toString();
    function done(){ $('status').textContent='تم نسخ رابط التهنئة. أرسله لمن تحب 🌙'; }
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(link).then(done).catch(function(){fallback(link);});}
    else fallback(link);
    function fallback(text){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy');done();}catch(e){$('status').textContent='انسخ الرابط من شريط العنوان.';}t.remove();}
  });
  readParams();
})();
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var fields={to:$('toName'),from:$('fromName'),message:$('messageText')};
var inputs={to:$('toInput'),from:$('fromInput'),message:$('messageInput')};
var defaults={to:'أحبّتنا',from:'أحمد',message:'بمناسبة حلول شهر رمضان المبارك، نسأل الله أن يملأ أيامكم نوراً، وقلوبكم طمأنينة، وبيوتكم بركة، وأن يتقبّل منكم الصيام والقيام وصالح الأعمال.'};
var targetDate=new Date(2027,1,8,0,0,0).getTime();
function clean(value,max){return String(value||'').trim().slice(0,max);}
function readParams(){var p=new URLSearchParams(location.search);var data={to:clean(p.get('to'),50),from:clean(p.get('from'),40),message:clean(p.get('message'),300)};Object.keys(data).forEach(function(k){if(data[k]){fields[k].textContent=data[k];inputs[k].value=data[k];}});}
function apply(){var data={to:clean(inputs.to.value,50)||defaults.to,from:clean(inputs.from.value,40)||defaults.from,message:clean(inputs.message.value,300)||defaults.message};Object.keys(data).forEach(function(k){fields[k].textContent=data[k];});$('status').textContent='تم تحديث التهنئة بنجاح.';return data;}
function countdown(){var diff=targetDate-Date.now();if(diff<=0){$('days').textContent='000';$('hours').textContent='00';$('minutes').textContent='00';$('seconds').textContent='00';$('countdownNote').textContent='رمضان مبارك، تقبّل الله طاعاتكم';return;}var day=Math.floor(diff/86400000);diff%=86400000;var hour=Math.floor(diff/3600000);diff%=3600000;var minute=Math.floor(diff/60000);var second=Math.floor((diff%60000)/1000);$('days').textContent=String(day).padStart(3,'0');$('hours').textContent=String(hour).padStart(2,'0');$('minutes').textContent=String(minute).padStart(2,'0');$('seconds').textContent=String(second).padStart(2,'0');}
function openCard(){$('openButton').disabled=true;$('musicPlayer').src='https://www.youtube-nocookie.com/embed/KS_yWgAIbSw?autoplay=1&loop=1&playlist=KS_yWgAIbSw&controls=0&playsinline=1&rel=0';$('opening').classList.add('is-open');$('greetingCard').classList.add('visible');$('greetingCard').setAttribute('aria-hidden','false');setTimeout(function(){$('opening').style.display='none';},1100);}
$('openButton').addEventListener('click',openCard);
$('editToggle').addEventListener('click',function(){var open=$('editor').hidden;$('editor').hidden=!open;this.setAttribute('aria-expanded',String(open));if(open)$('editor').scrollIntoView({behavior:'smooth',block:'nearest'});});
$('applyBtn').addEventListener('click',apply);
$('shareBtn').addEventListener('click',function(){var d=apply(),url=new URL(location.href);url.search='';Object.keys(d).forEach(function(k){url.searchParams.set(k,d[k]);});var link=url.toString();function done(){$('status').textContent='تم نسخ رابط التهنئة. أرسله لمن تحب 🌙';}function fallback(text){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy');done();}catch(e){$('status').textContent='انسخ الرابط من شريط العنوان.';}t.remove();}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(link).then(done).catch(function(){fallback(link);});}else fallback(link);});
readParams();countdown();setInterval(countdown,1000);
})();
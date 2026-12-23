'use strict';
const $=id=>document.getElementById(id), fields=['date','time','severity','gaze','occlusion','medication','side','notes'];
let db, editing=null;
const localDate=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const status=s=>$('status').textContent=s;
function tx(mode,fn){return new Promise((resolve,reject)=>{let t=db.transaction('records',mode),s=t.objectStore('records'),r=fn(s),v;r.onsuccess=()=>v=r.result;t.oncomplete=()=>resolve(v);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('保存失敗'));});}
const all=()=>tx('readonly',s=>s.getAll());
function reset(){editing=null;$('form').reset();$('date').value=localDate();}
async function render(){let rows=await all();rows.sort((a,b)=>b.updated.localeCompare(a.updated));$('list').replaceChildren();for(let r of rows){let li=document.createElement('li');li.append(document.createTextNode(`${r.date} ${r.time}：複視 ${r.severity} `));let b=document.createElement('button');b.textContent='編集';b.onclick=()=>{editing=r.id;fields.forEach(k=>$(k).value=r[k]??'');window.scrollTo(0,0)};li.append(b);let d=document.createElement('button');d.textContent='削除';d.onclick=async()=>{if(confirm('この記録を削除しますか？')){await tx('readwrite',s=>s.delete(r.id));if(editing===r.id)reset();await render()}};li.append(d);$('list').append(li)}}
function fail(e){status('処理できませんでした：'+e.message)}
$('form').onsubmit=async e=>{e.preventDefault();try{let r={id:editing||crypto.randomUUID(),updated:new Date().toISOString()};fields.forEach(k=>r[k]=$(k).value);await tx('readwrite',s=>s.put(r));reset();await render();status('保存しました。')}catch(e){fail(e)}};
$('clear').onclick=reset;
function blobDownload(blob,name){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
const jsonBlob=async()=>new Blob([JSON.stringify({version:1,records:await all()},null,2)],{type:'application/json'});
$('json').onclick=async()=>{try{blobDownload(await jsonBlob(),'mg-backup.json')}catch(e){fail(e)}};
$('share').onclick=async()=>{try{let f=new File([await jsonBlob()],'mg-backup.json',{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else blobDownload(f,f.name)}catch(e){if(e.name!=='AbortError')fail(e)}};
function cell(v){let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
$('csv').onclick=async()=>{try{let rows=await all(),keys=['id',...fields,'updated'],labels=['ID','日付','記録時点','複視程度','視線','片眼遮蔽','服薬','副作用','メモ','更新日時'];let csv=[labels.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\r\n');blobDownload(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'daily.csv');status('CSVを出力しました。OneDriveへ保存してください。')}catch(e){fail(e)}};
$('import').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;let data=JSON.parse(await f.text());if(data.version!==1||!Array.isArray(data.records)||data.records.some(r=>!r||typeof r.id!=='string'||typeof r.updated!=='string'||fields.some(k=>typeof r[k]!=='string')))throw Error('形式が不正です');if(confirm('バックアップを取り込みますか？同じIDは上書きします。')){for(let r of data.records)await tx('readwrite',s=>s.put(r));await render();status('復元しました。')}}catch(e){fail(e)}finally{e.target.value=''}};
(async()=>{try{db=await new Promise((resolve,reject)=>{let r=indexedDB.open('mg-daily',1);r.onupgradeneeded=()=>r.result.createObjectStore('records',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});reset();await render();if('serviceWorker'in navigator)await navigator.serviceWorker.register('./sw.js');}catch(e){fail(e)}})();

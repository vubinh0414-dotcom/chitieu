const C='chitieu-v11',F=['./','index.html','manifest.json','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});

// ---- Thông báo 0h: Worker đẩy push, máy tự lấy tin Telegram mới vào IndexedDB rồi hiện thông báo ----
const idbOpen=()=>new Promise((res,rej)=>{const r=indexedDB.open('piggy',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbGet=db=>new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get('D');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const idbPut=(db,v)=>new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,'D');t.oncomplete=res;t.onerror=()=>rej(t.error)});
async function dailySync(){
  let title='Thỏ thủ quỹ',msg='Mở app để cập nhật dữ liệu hôm nay';
  try{
    const db=await idbOpen(),D=await idbGet(db);
    if(D&&D.cfg&&D.cfg.url){
      const r=await fetch(D.cfg.url+'/messages?after='+(D.last||0),{headers:{Authorization:'Bearer '+D.cfg.token}});
      if(r.ok){
        const L=await r.json();let n=0;D.raw=D.raw||[];
        L.forEach(m=>{if(!D.raw.some(x=>x.id===m.id)){D.raw.push(m);n++}D.last=Math.max(D.last||0,m.id)});
        if(L.length){D.__t=Date.now();await idbPut(db,D)}
        title='Đã đồng bộ';msg=n?n+' tin mới từ Telegram':'Hôm nay chưa có tin mới';
      }else{title='Chưa đồng bộ được';msg='Mã '+r.status+', mở app để thử lại'}
    }
  }catch(e){}
  await self.registration.showNotification(title,{body:msg,icon:'icon-192.png',badge:'icon-192.png',tag:'daily-sync'});
}
self.addEventListener('push',e=>e.waitUntil(dailySync()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});

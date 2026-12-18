// 麻將記錄 離線快取（v2）
// 頁面：先抓網路的最新版，抓不到就用手機裡的快取；兩者都沒有時顯示離線提示，不會再出現空白錯誤。
var C='mj-v2';
var A=['./','index.html','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(C).then(function(c){
    return Promise.all(A.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){});}));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==C;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
function offline(){
  return new Response('<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>麻將記錄</title></head>'+
    '<body style="font-family:-apple-system,sans-serif;background:#1b4350;color:#fff;text-align:center;padding:60px 24px">'+
    '<h2>目前連不上網路</h2><p>你的紀錄都還存在手機裡，不會不見。</p><p>請確認網路連線，或暫時關閉 VPN／防護 App 後再試一次。</p>'+
    '<button onclick="location.reload()" style="font-size:17px;padding:10px 22px;border-radius:10px;border:0;background:#e8c26a">重新載入</button></body></html>',
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
}
self.addEventListener('fetch',function(e){
  var r=e.request;
  if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(u.origin!==location.origin)return;
  var page=r.mode==='navigate'||(r.headers.get('accept')||'').indexOf('text/html')>=0;
  e.respondWith(caches.open(C).then(function(c){
    var net=fetch(r).then(function(res){
      if(res&&res.ok){c.put(page?'index.html':r,res.clone()).catch(function(){});}
      return res;
    });
    if(page){
      return net.then(function(res){
        if(res&&res.ok)return res;
        return c.match('index.html').then(function(h){return h||res;});
      }).catch(function(){
        return c.match('index.html').then(function(h){return h||c.match('./');}).then(function(h){return h||offline();});
      });
    }
    return c.match(r,{ignoreSearch:true}).then(function(hit){
      if(hit){net.catch(function(){});return hit;}
      return net.catch(function(){return new Response('',{status:504});});
    });
  }));
});

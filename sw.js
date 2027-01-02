// Keeps the app's own files on the phone so it opens offline. Raise the number after changing any file.
const C='bingo-beach-v6',F=['./','index.html','style.css','app.js','manifest.webmanifest','carve.woff2','rup.woff2','coins.png','beach.jpg','beach.mp4','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^bingo-(beach|2027)-/.test(n)&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())
  // forgotten background tabs may still run an older version: reload those, never the window in use
  .then(()=>self.clients.matchAll({type:'window'})).then(a=>Promise.all(a.filter(c=>c.visibilityState==='hidden').map(c=>c.navigate(c.url).catch(()=>{}))))));
// iPhones ask for video in pieces, so a stored video has to be handed over in pieces too
async function part(r,range){const b=await r.blob(),m=/bytes=(\d*)-(\d*)/.exec(range),n=b.size;let a=m&&m[1]?+m[1]:0,z=m&&m[2]?+m[2]:n-1;if(m&&!m[1]&&m[2]){a=Math.max(0,n-+m[2]);z=n-1}z=Math.min(z,n-1);if(a>z)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(a,z+1,'video/mp4'),{status:206,headers:{'Content-Type':'video/mp4','Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method==='GET')e.respondWith(caches.open(C).then(c=>c.match(q.url,{ignoreSearch:true})).then(r=>{const g=q.headers.get('range');return r?(g?part(r,g):r):fetch(q)}))});

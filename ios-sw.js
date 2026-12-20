const version='garden-iphone-1'
const base=new URL('./',self.location)
const abs=file=>new URL(file,base).href
const shell=['ios.html','garden-icon.png','garden.webmanifest']
const music=['rain','wave','piano','forest','moonlight','chime'].map(n=>'ios-'+n+'.mp3')
const files=new Set([...shell,...music].map(abs))
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(shell.map(abs))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('garden-iphone-')&&name!==version)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url)
  if(r.method!=='GET'||r.headers.has('range'))return
  u.search=''
  if(!files.has(u.href))return
  e.respondWith((async()=>{
    const c=await caches.open(version)
    const hit=await c.match(u.href)
    if(hit)return hit
    const res=await fetch(r)
    if(res.status===200)try{await c.put(u.href,res.clone())}catch{}
    return res
  })())
})

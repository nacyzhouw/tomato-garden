const version='garden-iphone-4'
const base=new URL('./',self.location)
const abs=file=>new URL(file,base).href
const matchingPage=async response=>response?.ok&&(await response.clone().text()).includes("const cacheKey='"+version+"'")
const shell=['ios.html','garden-icon.png','garden.webmanifest']
const music=['rain','wave','piano','forest','moonlight','chime'].map(n=>'ios-'+n+'.mp3')
const files=new Set([...shell,...music].map(abs))
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  const old=await caches.keys()
  await cache.addAll(shell.map(f=>new Request(abs(f),{cache:'reload'})))
  const page=await cache.match(abs('ios.html'))
  if(!await matchingPage(page))throw Error('Waiting for complete garden release')
  for(const name of old){
    if(name===version||!name.startsWith('garden-iphone-'))continue
    const prior=await caches.open(name)
    for(const path of music){
      const hit=await prior.match(abs(path))
      if(hit?.ok)await cache.put(abs(path),hit)
    }
  }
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
    if(u.pathname.endsWith('/ios.html')){
      try{
        const live=await fetch(r,{cache:'no-cache'})
        if(await matchingPage(live)){
          await c.put(u.href,live.clone())
          return live
        }
      }catch{}
    }
    const hit=await c.match(u.href)
    if(hit)return hit
    const res=await fetch(r)
    if(res.status===200)try{await c.put(u.href,res.clone())}catch{}
    return res
  })())
})

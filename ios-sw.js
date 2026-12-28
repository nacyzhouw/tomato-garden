const version='garden-iphone-10'
const base=new URL('./',self.location)
const abs=file=>new URL(file,base).href
const pageURL=abs('ios.html')
self.addEventListener('message',e=>{
  if(e.data==='garden-version')e.ports[0]?.postMessage(version)
})
const extras=['garden-icon.png','garden.webmanifest'].map(abs)
const music=['rain','wave','piano','forest','moonlight'].flatMap(n=>['.mp3','.mp3.partial'].map(ext=>abs('ios-'+n+ext)))
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(version)
  const page=await fetch(pageURL+'?shell='+version,{cache:'no-store'})
  if(!page.ok||!(await page.clone().text()).includes('<meta name="garden-shell" content="'+version+'">'))throw Error('Waiting for complete release')
  await c.put(pageURL,page)
  for(const name of (await caches.keys()).reverse()){
    if(!/^garden-iphone-\d+$/.test(name)||name===version)continue
    const prior=await caches.open(name)
    for(const path of music){
      if(await c.match(path))continue
      const hit=await prior.match(path)
      if(hit?.status===200)await c.put(path,hit)
    }
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim()
  const c=await caches.open(version)
  // Optional install metadata can load in parallel without delaying first control.
  await Promise.all(extras.map(async path=>{
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5000)
    try{
      const r=await fetch(path,{signal:ctl.signal})
      if(r.ok)await c.put(path,r)
    }catch{}finally{clearTimeout(timer)}
  }))
  for(const name of await caches.keys())if(/^garden-iphone-[1-9]$/.test(name))await caches.delete(name)
})()))
// Keep startup independent of the network. Music is validated, resumed and cached
// by the player, so there is no second writer or cached partial HTTP response.
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url)
  if(r.method!=='GET'||r.headers.has('range'))return
  u.search=''
  if(u.href!==pageURL&&!extras.includes(u.href))return
  e.respondWith((async()=>{
    let c
    try{
      c=await caches.open(version)
      const hit=await c.match(u.href)
      if(hit)return hit
    }catch{}
    const res=await fetch(r)
    if(c&&res.status===200&&u.href!==pageURL)try{await c.put(u.href,res.clone())}catch{}
    return res
  })())
})

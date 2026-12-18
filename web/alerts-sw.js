self.addEventListener('push',event=>{
  let data={};
  try{data=event.data?.json()||{};}catch{}
  const path=/^[a-f0-9-]{36}$/i.test(data.shop)?'/?join='+data.shop:'/';
  event.waitUntil(self.registration.showNotification(data.title||'قُرب',{body:data.body||'لديك تحديث في تذكرتك.',tag:(data.shop||'')+'-'+(data.tag||'update'),icon:data.branded && path!=='/'?'/notification-icon/'+data.shop:'/app-icon-192.png',badge:'/app-icon-192.png',silent:false,lang:'ar',dir:'rtl',data:{path}}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL(event.notification.data?.path || '/',self.location.origin);
  if(url.origin!==self.location.origin) return;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const match=windows.find(w=>new URL(w.url).search===url.search && new URL(w.url).pathname===url.pathname);
    if(match) return match.focus();
    return self.clients.openWindow(url.href);
  })());
});

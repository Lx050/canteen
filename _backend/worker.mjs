// Cloudflare Worker. D1 binding DB; text bindings TEAM and AUD for Cloudflare Access.
// Dates/times stored in Shanghai local time. One canteen and one breakfast per day.
const enc=new TextEncoder()
const local=(ms=Date.now())=>new Date(ms+28800000).toISOString().slice(0,16)
const rand=()=>crypto.randomUUID().replaceAll('-','')
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const head={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}
function page(title,body,status=200,cookie=''){
 return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · 园区食堂</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f4eb;color:#1c3029;font:22px/1.65 system-ui,"PingFang SC",sans-serif;overflow-wrap:anywhere}main{margin:auto;max-width:720px;min-height:100vh;padding:30px clamp(18px,5vw,42px) 64px;background:#fffef8}header{font-weight:650;color:#235644;border-left:5px solid #b66b33;padding-left:12px;line-height:1.3}h1,h2{color:#113f34;line-height:1.35;text-wrap:balance}h1{font-size:1.55em;margin:24px 0}h2{font-size:1.19em;margin:1.35em 0 .4em}p{margin:.6em 0}section{padding:18px;background:#e8f2e9;border-radius:10px;margin:20px 0}aside{background:#fff0d9;color:#743714;padding:14px;margin:18px 0;border-left:4px solid #ad612d}.num{font:bold 2.4em/1.3 ui-monospace,monospace;letter-spacing:.07em;color:#104437;text-align:center}small{display:block;color:#415c50;font-size:19px}button,.btn{display:block;width:100%;padding:14px 10px;text-align:center;line-height:1.4;font-family:inherit;font-size:22px;font-weight:bold;color:white;background:#124c40;border:0;border-radius:9px;cursor:pointer;margin:18px 0;text-decoration:none;min-height:56px}button:disabled{opacity:.6}.alt{background:#e1eee5;color:#164738}.danger{color:#833313;background:#f9eadb}a{color:#13483d}input,textarea{max-width:100%;min-width:0;width:100%;font:inherit;padding:10px 12px;border:1px solid #809488;border-radius:6px;color:#162c25;background:white;display:block}label{display:block;margin:14px 0}summary{cursor:pointer;padding:14px 0;font-weight:bold;color:#194c40}details{border-top:1px solid #bdcec3;margin-top:18px}dl{margin:0}dl div{display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:8px 0;border-bottom:1px solid #ccdad0}dd{margin:0;font-weight:bold;color:#114538}form{margin:0}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #ac602f}textarea{font-size:18px}strong{color:#104437}
</style><main><header>园区食堂　·　早餐</header><h1>${esc(title)}</h1>${body}</main><script>
document.querySelectorAll("form").forEach(f=>f.onsubmit=()=>{if(f.dataset.confirm&&!confirm(f.dataset.confirm))return false;const submit=f.querySelector("button:not([type]), button[type=submit]");if(submit)submit.disabled=true})
window.onpageshow=e=>{if(e.persisted)location.reload()}
const clip=document.querySelector('#copy');if(clip)clip.onclick=async()=>{let a=document.querySelector('textarea');try{await navigator.clipboard.writeText(a.value);clip.textContent='已复制，可粘贴到微信群'}catch{a.select();clip.textContent='请长按上面的文字复制'}}
const menuField=document.querySelector('#breakfast-menu'), voice=document.querySelector('#menu-voice');
if(menuField&&voice){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const note=document.querySelector('#menu-voice-status');
 let listen=null;
 function fallback(){note.textContent='请点菜单框，在手机键盘上点麦克风。说完先看一遍文字，再发布。';menuField.focus();}
 voice.onclick=async()=>{
  if(listen)return;
  if(typeof Speech!=='function'||typeof Speech.available!=='function'){fallback();return;}
  voice.disabled=true;
  try {
   if(await Speech.available({langs:['zh-CN'],processLocally:true})!=='available'){fallback();return;}
   const r=new Speech();r.lang='zh-CN';r.processLocally=true;r.continuous=false;r.interimResults=false;listen=r;
   let failed=false;
   r.onresult=e=>{const words=Array.from(e.results,x=>x[0].transcript).join('');const joined=[menuField.value.trim(),words.trim()].filter(Boolean).join('，');menuField.value=joined.slice(0,140);note.textContent=joined.length>140?'菜单最多 140 字，请删掉不需要的文字再发布。':'已写进菜单。请核对菜名、价格和地点，再发布。';};
   r.onerror=()=>{failed=true;fallback();};
   r.onend=()=>{listen=null;voice.disabled=false;if(!failed&&note.textContent==='正在听，说完稍等一下。')note.textContent='没听清，请再试一次或用键盘语音。';};
   r.start();note.textContent='正在听，说完稍等一下。';
  }catch{listen=null;fallback();}finally{if(!listen)voice.disabled=false;}
 };
}
if(location.hash.length===33){const i=document.querySelector('[name=invite]');if(i&&/^[a-f0-9]+$/.test(location.hash.slice(1))){i.value=location.hash.slice(1);i.parentElement.hidden=true;i.parentElement.style.display='none'}}
</script></html>`,{status,headers:{...head,'Content-Type':'text/html;charset=UTF-8',...(cookie?{'Set-Cookie':cookie}:{})}})
}
const redirect=(location,cookie)=>new Response(null,{status:303,headers:{...head,location,...(cookie?{'Set-Cookie':cookie}:{})}})
const cookie=(key,val,age)=>'__Host-'+key+'='+val+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age
const getCookie=(r,k)=>(r.headers.get('Cookie')||'').split(/; */).find(s=>s.startsWith('__Host-'+k+'='))?.split('=')[1]||''
const input=(label,key,type='text',value='',extra='required')=>`<label>${label}<input type="${type}" name="${key}" value="${esc(value)}" ${extra}></label>`
const hidden=(name,v)=>`<input type="hidden" name="${name}" value="${esc(v)}">`
const form=(op,body,btn,ask='')=>`<form method="post" data-confirm="${esc(ask)}">${hidden('op',op)}${body}<button>${btn}</button></form>`
const link=(p,t)=>`<a class="btn alt" href="${p}">${t}</a>`
const facts=rows=>'<dl>'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v??'—')+'</dd></div>').join('')+'</dl>'
const info=m=>`<section><strong>${m.day.slice(5).replace('-',' 月 ')} 日　早餐</strong><p>${esc(m.menu)}</p><small>前一晚 ${m.cutoff.slice(-5)} 截止预约<br>当天留到 ${m.hold.slice(-5)}（北京时间）</small></section>`
let keys,until=0
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
async function owner(req,env){
 try{
 const parts=req.headers.get('Cf-Access-Jwt-Assertion')?.split('.')
 if(parts?.length!==3)return false
 const [a,b,c]=parts,parse=s=>JSON.parse(new TextDecoder().decode(decode(s))),h=parse(a),p=parse(b),now=Date.now()/1000
 if(!env.TEAM||!env.AUD||h.alg!=='RS256'||p.iss!=='https://'+env.TEAM||!Array.isArray(p.aud)||!p.aud.includes(env.AUD)||!(p.exp>now)||p.nbf>now||!p.email)return false
 if(!keys||until<now){keys=(await (await fetch(p.iss+'/cdn-cgi/access/certs')).json()).keys;until=now+600}
 const k=await crypto.subtle.importKey('jwk',keys.find(x=>x.kid===h.kid),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
 return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',k,decode(c),enc.encode(a+'.'+b))
 }catch{return false}
}
const report=`SELECT m.*, count(b.picked) picked,
sum(CASE WHEN b.booked IS NOT NULL AND b.cancelled IS NULL THEN 1 ELSE 0 END) reserved,
coalesce(sum(b.cancels),0) cancels,
sum(CASE WHEN b.picked<=m.hold THEN 1 ELSE 0 END) ontime
FROM meals m LEFT JOIN bookings b ON m.day=b.day `
const csvText=v=>{let s=String(v??'');if(/^[\\s\\x00-\\x1f]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
function csv(rows){
 const names='早餐日期,菜单,截止时间,保留到,预约上限,有效预约,取消次数,预约取餐,按时取餐,预约未领,临时售出,制作总份数,实际售出,剩余份数,未买到人数,最低需求份数,废弃食材成本元,平均等待分钟,新增管理分钟,班次和备注,收摊时间'
 const lines=rows.map(r=>{let sold=r.picked+r.walk;return [r.day,r.menu,r.cutoff,r.hold,r.capacity,r.reserved,r.cancels,r.picked,r.ontime,r.closed?r.reserved-r.picked:null,r.walk,r.made,r.closed?sold:null,r.closed?r.made-sold:null,r.missed,r.closed?sold+r.missed:null,r.waste==null?null:r.waste/100,r.wait,r.minutes,r.note,r.closed].map(csvText).join(',')})
 return new Response('\ufeff'+[names,...lines].join('\r\n'),{headers:{...head,'Content-Type':'text/csv;charset=utf-8','Content-Disposition':'attachment; filename="breakfast.csv"'}})
}
async function handle(req,env){
 const url=new URL(req.url),path=url.pathname.replace(/\/$/,''),post=req.method==='POST'
 const admin=path==='/admin'||path==='/admin/kitchen'||path==='/admin/export'
 if(!admin&&!['/order','/kitchen'].includes(path))return new Response('Not found',{status:404})
 const fail=(msg,status=400)=>page('请再看一下',msg+link(path,'返回重新查看'),status)
 if(!['GET','POST'].includes(req.method))return fail('操作不支持',405)
 if(admin&&!await owner(req,env))return fail('请使用管理邮箱登录。',403)
 if(post&&(req.headers.get('Origin')!==url.origin||!req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('Content-Length'))>6000))return fail('请从本站重新提交。',403)
 const f=post?new URLSearchParams(await req.text()):new URLSearchParams(),val=k=>(f.get(k)||'').trim(),op=val('op')
 const db=env.DB,q=(s,...args)=>args.length?db.prepare(s).bind(...args):db.prepare(s),one=(s,...a)=>q(s,...a).first(),run=async(s,...a)=>(await q(s,...a).run()).meta.changes
 const now=local(),day=now.slice(0,10),next=local(Date.now()+86400000).slice(0,10)
 const read=d=>one(report+' WHERE m.day=? GROUP BY m.day',d)
 const num=(key,max=9999)=>/^\d{1,6}$/.test(val(key))&&Number(val(key))<=max?Number(val(key)):NaN
 if(path==='/order'){
 const m=await read(next),today=await read(day)
 let id=getCookie(req,'meal');if(!/^[0-9a-f]{32}$/.test(id))id=''
 const token=id||rand(),person=await hash(token+next),set=id?'':cookie('meal',token,2592000)
 if(post){
 if(!id||val('day')!==next||!m||now>=m.cutoff)return fail('预约已截止或页面已过期，请重新查看。')
 if(op==='cancel'){
 if(!await run('UPDATE bookings SET cancelled=?,cancels=cancels+1 WHERE day=? AND person=? AND picked IS NULL AND cancelled IS NULL',now,next,person))return fail('这份早餐已经取消或已领取。')
 }else if(op==='reserve'){
 if(val('invite')!==m.invite)return fail('请从食堂发到群里的完整链接打开，或请班组长帮忙。',403)
 const ticket=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
 const cmd=`INSERT OR IGNORE INTO bookings(day,person,ticket,first_at,booked)
 SELECT day,?,?,?,? FROM meals WHERE day=? AND cutoff>? AND closed IS NULL
 AND capacity>(SELECT count(*) FROM bookings WHERE day=? AND cancelled IS NULL)
 ON CONFLICT(day,person) DO UPDATE SET cancelled=NULL,booked=excluded.booked WHERE bookings.cancelled IS NOT NULL`
 for(let i=0;i<5;i++){
 const wrote=await run(cmd,person,String(100000+(Number(ticket)-100000+i)%900000),now,now,next,now,next)
 if(wrote||await one('SELECT 1 FROM bookings WHERE day=? AND person=? AND cancelled IS NULL',next,person))return redirect('/order')
 }
 return fail('预约已满，请询问食堂。',409)
 }else return fail('操作无效')
 return redirect('/order')
 }
 const receipt=async(m,key)=>{
 if(!m)return ''
 const b=await one('SELECT ticket,picked,cancelled FROM bookings WHERE day=? AND person=?',m.day,key)
 if(!b||b.cancelled)return ''
 const expired=!!m.closed||now>m.hold
 return '<h2>'+m.day.slice(5)+'　'+(b.picked?'已领取':expired?'留餐已结束':'已为您留一份')+'</h2><p>'+esc(m.menu)+'</p>'+(b.picked?'<p>领取时间 '+b.picked.slice(-5)+'</p>':expired?'请到窗口询问余量。':'<section>到窗口出示取餐号<div class="num">'+b.ticket+'</div>留到早上 '+m.hold.slice(-5)+'。请截图保存，别转发给别人。</section>')+(now<m.cutoff?form('cancel',hidden('day',m.day),'取消这份早餐','确定不吃这份早饭了？'):'')
 }
 const a=await receipt(today,await hash(token+day)),b=await receipt(m,person)
 const canceled=m&&!b&&await one('SELECT 1 FROM bookings WHERE day=? AND person=? AND cancelled IS NOT NULL',next,person)
 const offer=!m?'<h2>明早的菜单还没发</h2><p>食堂发到群里后，再从群里打开就行。</p>':info(m)+(now>=m.cutoff?'明早的预约已截止。':m.reserved>=m.capacity?'已约满，可到窗口问问当天余量。':form('reserve',hidden('day',next)+input('请优先从群里的完整预约链接打开；备用：输入预约码','invite','text','','required maxlength="32" autocomplete="off"')+'<small>每人一份，班组已代报请勿重复。仅记录匿名预约号、日期及领取情况，用于备餐统计。请用同一浏览器查取餐号。</small>','明早给我留一份'))
 return page('我的早餐',a+(b||((canceled?'<aside>已取消明早的预约。</aside>':'')+offer)),200,set)
 }
 if(path==='/admin/export')return csv((await q(report+' GROUP BY m.day ORDER BY m.day DESC').all()).results)
 const stats=r=>facts([['有效预约',r.reserved],['取消次数',r.cancels],['已取餐',r.picked],[r.closed?'未领取':'还没领',r.reserved-r.picked]])
 if(path==='/admin'){
 const tomorrow=await read(next)
 if(post){
 if(op==='shift'){
 const key=rand().slice(0,20)
 await run('INSERT OR REPLACE INTO shifts(id,digest,expires) VALUES(1,?,?)',await hash(key),Date.now()+43200000)
 return page('当班口令已生成','<p>只给今天值班的人。12 小时后失效，新口令会让旧口令立即失效。</p><textarea readonly rows="4">'+url.origin+'/kitchen\n'+key+'</textarea><button id="copy">复制地址和口令</button>'+link('/admin','回到管理页'))
 }
 if(op==='stop'){await run('DELETE FROM shifts');return redirect('/admin')}
 if(op!=='publish'||val('day')!==next)return fail('日期已变，请重新填写。')
 const cap=num('capacity',2000),menu=val('menu')
 if(!menu||menu.length>140||!cap||!/^([01]\d|2[0-3]):[0-5]\d$/.test(val('until'))||!/^([01]\d|2[0-3]):[0-5]\d$/.test(val('hold')))return fail('请检查菜单、份数和时间。')
 if(day+'T'+val('until')<=now)return fail('今天的截止时间已过，请改为稍后的时间。')
 if(!await run(`INSERT INTO meals(day,menu,cutoff,hold,capacity,invite,created) VALUES(?,?,?,?,?,?,?)
 ON CONFLICT(day) DO UPDATE SET menu=excluded.menu,capacity=excluded.capacity,cutoff=excluded.cutoff,hold=excluded.hold
 WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE day=excluded.day)`,next,menu,day+'T'+val('until'),next+'T'+val('hold'),cap,rand(),now))return fail('已经有人报过餐，菜单和时间已锁定。')
 return redirect('/admin')
 }
 let html=link('/admin/kitchen','今天取餐和收摊登记')
 if(tomorrow){
 html+=info(tomorrow)+stats(tomorrow)
 if(now<tomorrow.cutoff)html+='<h2>发给员工</h2><textarea readonly rows="5">'+esc(next+' 早餐　'+tomorrow.menu+'\n今天 '+tomorrow.cutoff.slice(-5)+' 前预约，明早留到 '+tomorrow.hold.slice(-5)+'。\n'+url.origin+'/order#'+tomorrow.invite)+'</textarea><button id="copy">复制群通知</button><small>直接复制整条通知发到园区群。不用抄邀请码，也不用改链接。</small>'
 else html+='<aside>预约已截止。请按有效预约留餐，另按以往客流备料。</aside>'
 }
 if(!tomorrow||!tomorrow.reserved&&!tomorrow.cancels){
 const edit='<p>用餐日期　'+next+'</p>'+form('publish',hidden('day',next)+('<label for="breakfast-menu">明早吃什么？<textarea id="breakfast-menu" name="menu" rows="3" required maxlength="140" placeholder="例如：小米粥、包子、鸡蛋；6 元；一楼窗口">'+esc(tomorrow?.menu)+'</textarea></label><button type="button" class="alt" id="menu-voice" style="margin:0 0 6px">说菜单</button><small id="menu-voice-status" role="status">可直接输入或粘贴。也可以用手机键盘的麦克风；说完先核对文字。</small>')+input('最多能留几份','capacity','number',tomorrow?.capacity,'required min="1" max="2000"')+input('今晚几点截止','until','time',tomorrow?.cutoff.slice(-5)||'20:00')+input('明早留到几点','hold','time',tomorrow?.hold.slice(-5)||'08:30')+'<small>北京时间。有人报餐后不能再修改。发布后请将群通知发给员工。</small>','发布明早菜单','确认能按这个数量和时间留餐？')
 html+=tomorrow?'<details><summary>修改明早菜单</summary>'+edit+'</details>':'<h2>安排明早的早餐</h2>'+edit
 }
 const shift=await one('SELECT expires FROM shifts WHERE expires>?',Date.now())
 html+='<details><summary>食堂同事要代班？</summary><p>可核销、查看汇总、登记今天的收摊数据，不能导出历史记录。</p>'+(shift?'<p>当前有效至 '+local(shift.expires).replace('T',' ')+'</p>'+form('stop','','立即停用口令','确认让现有口令失效？'):'')+form('shift','','生成当班口令','生成新口令后旧口令立即失效，继续吗？')+'</details>'
 const rows=(await q(report+' GROUP BY m.day ORDER BY m.day DESC LIMIT 30').all()).results
 html+='<h2>最近 30 个供餐日</h2>'+link('/admin/export','导出全部日报（CSV）')
 for(const r of rows)html+='<details><summary>'+r.day+'　'+(r.closed?'剩 '+(r.made-r.walk-r.picked)+' 份':r.day>day?'明日预约':r.day===day?'今日供餐':'未收摊')+'</summary><p>'+esc(r.menu)+'</p>'+stats(r)+(r.closed?facts([['临时售出',r.walk],['总制作',r.made],['实际售出',r.walk+r.picked],['未买到人数',r.missed],['最低需求',r.walk+r.picked+r.missed],['浪费成本（元）',r.waste==null?null:r.waste/100],['平均等待（分）',r.wait],['多花工时（分）',r.minutes],['备注',r.note]]):'')+(r.day<=day?link('/admin/kitchen?day='+r.day,'查看或补录'):'')+'</details>'
 return page('食堂管理',html)
 }
 if(!admin){
 const key=op==='login'?val('key'):getCookie(req,'shift')
 if(!/^[a-f0-9]{20}$/.test(key)||!await one('SELECT 1 FROM shifts WHERE digest=? AND expires>?',await hash(key),Date.now()))return page('食堂窗口',(key?'<aside>口令有误或已过期。</aside>':'')+form('login',input('请输入负责人给的当班口令','key','password','','required maxlength="32" autocomplete="off"'),'进入窗口'),key?403:200)
 if(op==='login')return redirect('/kitchen',cookie('shift',key,43200))
 if(op==='exit')return redirect('/kitchen',cookie('shift','',0))
 }
 const d=admin&&url.searchParams.get('day')||day
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||d>day||new Date(d+'T00:00:00Z').getTime()!==Date.parse(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)return fail('请核对日期。')
 const m=await read(d),urlDay=path+'?day='+d
 const back=admin?link('/admin','菜单和历史记录'):form('exit','','退出窗口')
 if(post){
 if(val('day')!==d)return fail('日期已变化，请刷新。')
 if(op==='pickup'){
 if(d!==day||!m||m.closed||!/^\d{6}$/.test(val('ticket')))return fail('请检查取餐号或当日供餐状态。')
 if(now>m.hold&&!val('late'))return page('已过留餐时间','请先确认还有余量，再核销。'+form('pickup',hidden('day',d)+hidden('ticket',val('ticket'))+hidden('late','1'),'确认还有餐，继续核销')+link(path,'放弃核销'))
 const n=await run(`UPDATE bookings SET picked=? WHERE day=? AND ticket=? AND cancelled IS NULL AND picked IS NULL AND EXISTS(SELECT 1 FROM meals WHERE day=? AND closed IS NULL)`,now,d,val('ticket'),d)
 if(n)return page('核销成功','<section>取餐号 '+val('ticket')+'<br>请发一份早餐。</section>'+link(path,'核销下一份'))
 const b=await one('SELECT picked FROM bookings WHERE day=? AND ticket=? AND cancelled IS NULL',d,val('ticket'))
 return page('请勿发餐',(b?.picked?'这份早餐 '+b.picked.slice(-5)+' 已经领过。':'没有这份有效预约。'+(m.closed?'已经收摊。':''))+link(path,'重新输入'),409)
 }
 if(op!=='close'||(m?.closed&&!admin))return fail('已经收摊，请联系管理员核对。')
 const made=num('made'),walk=num('walk'),missed=num('missed'),note=val('note'),waste=val('waste')?Math.round(Number(val('waste'))*100):null,wait=val('wait')?num('wait',600):null,minutes=val('minutes')?num('minutes',1440):null
 if([made,walk,missed,waste,wait,minutes].some(x=>x!==null&&(!Number.isFinite(x)||x<0||x>100000000))||made<walk+(m?.picked||0)||note.length>150)return fail('核对数字。制作份数至少要等于预约已取加临时售出。')
 if(!m)await run('INSERT OR IGNORE INTO meals(day,menu,cutoff,hold,capacity,invite,created) VALUES(?,?,?,?,0,?,?)',d,val('base').slice(0,140)||'未启用预约',d+'T00:00',d+'T00:00',rand(),now)
 const saved=await run(`UPDATE meals SET made=?,walk=?,missed=?,waste=?,wait=?,minutes=?,note=?,closed=? WHERE day=? AND (closed IS NULL OR ?=1) AND ?=(SELECT count(picked) FROM bookings WHERE day=?)`,made,walk,missed,waste,wait,minutes,note,now,d,+admin,num('picked'),d)
 if(!saved)return fail('取餐记录有更新，请核对后重新提交。',409)
 return redirect(admin?urlDay:path)
 }
 const tm=await read(next)
 let body='<p>'+d+'　'+esc(m?.menu||'未启用预约')+'</p>'
 if(m?.capacity)body+=stats(m)
 if(m?.closed)body+='<section>已收摊'+facts([['实际售出',m.walk+m.picked],['剩余份数',m.made-m.walk-m.picked],['没买到的人数',m.missed]])+'</section>'
 if(m?.capacity&&!m.closed&&d===day)body+=form('pickup',hidden('day',d)+input('六位取餐号','ticket','text','','required pattern="[0-9]{6}" maxlength="6" autocomplete="off" inputmode="numeric"'),'确认发一份')
 if(!m?.closed||admin){
 const field=(t,k)=>input(t,k,'number',m?.[k]??'','required min="0" max="9999"')
 body+='<details><summary>'+(m?.closed?'更正收摊记录':'收摊登记')+'</summary>'+form('close',hidden('day',d)+hidden('picked',m?.picked||0)+(!m?input('今天的菜单','base','text','','required maxlength="140"'):'')+field('一共做了几份','made')+field(m?.capacity?'临时卖出几份（不含已核销）':'一共卖出几份','walk')+field('几个人没买到','missed')+input('扔掉的食材值多少元（可不填）','waste','number',m?.waste==null?'':m.waste/100,'min="0" step=".01"')+input('平均排队几分钟（可不填）','wait','number',m?.wait,'min="0"')+input('多花几分钟管理（可不填）','minutes','number',m?.minutes,'min="0"')+input('班次变化、剩了什么（不填姓名）','note','text',m?.note,'maxlength="150"'),'保存收摊记录','已确认数字？收摊后不能继续核销。')+'</details>'
 }
 if(d===day)body+='<h2>明早备餐</h2>'+(tm?info(tm)+'<p>已预约 <strong>'+tm.reserved+' 份</strong>。另看平日临时客流备料。</p>':'还没发布菜单。')
 return page('食堂窗口',body+back)
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return page('暂时没有完成','请刷新后核对记录，再试一次。',503)}}}

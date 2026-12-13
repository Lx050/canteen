import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const DB={prepare(s){let q=sql.prepare(s),a=[];return{bind(...b){a=b;return this},first(){return q.get(...a)},run(){return {meta:q.run(...a)}},all(){return {results:q.all(...a)}}}}}
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify'])
const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey)
globalThis.fetch=async()=>Response.json({keys:[{...jwk,kid:'test'}]})
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
let time=Date.parse('2026-12-10T17:00:00+08:00');Date.now=()=>time
const sign=b64({alg:'RS256',kid:'test'})+'.'+b64({email:'test@example.org',iss:'https://unit.test',exp:time/1000+200000,aud:['test']})
const token=sign+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(sign))).toString('base64url')
const site='https://canteen.example',jars={}
async function go(user,path,body,expected=200,origin=site){
 const headers={origin,cookie:jars[user]||''}
 if(user==='admin')headers['Cf-Access-Jwt-Assertion']=token
 const r=await worker.fetch(new Request(site+path,{method:body?'POST':'GET',headers,body:body?new URLSearchParams(body):undefined}),{DB,TEAM:'unit.test',AUD:'test'})
 const c=r.headers.get('set-cookie');if(c)jars[user]=c.split(';')[0]
 const html=await r.text()
 assert.equal(r.status,expected,[user,path,r.status,html.match(/<main>.*?<\/main>/s)?.[0]?.slice(0,200)].join(' '))
 return html
}
const day='2026-12-11'
await go('x','/admin',null,403);await go('x','/admin/export',null,403)
await go('admin','/admin/kitchen',{op:'close',day:'2026-12-10',made:60,walk:58,picked:0,missed:0,base:'粥'},303)
await go('admin','/admin',{op:'publish',day,menu:'馒头 <b>',capacity:1,until:'20:00',hold:'08:30'},303)
let page=await go('admin','/admin');let invite=page.match(/order#([a-f0-9]{32})/)[1];assert(page.includes('&lt;b&gt;'))
let staff=(await go('admin','/admin',{op:'shift'})).match(/kitchen\n(\w+)</)[1]
await go('s','/kitchen',{op:'login',key:staff},303)
await go('s','/admin/export',null,403)
const book={op:'reserve',day,invite}
await go('a','/order');await go('b','/order')
await go('a','/order',{...book,invite:'bad'},403)
await go('a','/order',book,403,'https://external.example')
await go('a','/order',book,303);await go('a','/order',book,303)
await go('b','/order',book,409)
await go('a','/order',{day,op:'cancel'},303)
await go('a','/order',book,303)
const ticket=(await go('a','/order')).match(/class="num">(\d+)/)[1]
assert.equal(sql.prepare('select count(*) n from bookings').get().n,1)
time+=4*3600000
await go('a','/order',{op:'cancel',day},400)
time+=11*3600000
await go('s','/kitchen',null,403)
staff=(await go('admin','/admin',{op:'shift'})).match(/kitchen\n(\w+)</)[1]
await go('s','/kitchen',{op:'login',key:staff},303)
assert((await go('s','/kitchen',{op:'pickup',ticket,day})).includes('核销成功'))
await go('s','/kitchen',{op:'pickup',ticket,day},409)
const close={op:'close',day,walk:14,missed:3,made:16,waste:'3.50',picked:1,note:'=bad'}
await go('s','/kitchen',{...close,made:10},400)
await go('s','/kitchen',close,303)
await go('s','/kitchen',close,400)
const csv=await go('admin','/admin/export')
assert(csv.includes('"15","1","3","18","3.5"'));assert(csv.includes("'=bad"));assert(!csv.includes(ticket));assert(!csv.includes(invite))
console.log('All workflow assertions passed.')

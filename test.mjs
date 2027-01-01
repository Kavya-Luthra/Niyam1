import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DB_PATH:':memory:',PORT:5193},stdio:['ignore','pipe','inherit']})
try{
await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('exit',reject)})
let cookie=''
async function call(a,b,status=200){
const r=await fetch('http://127.0.0.1:5193/api/'+a,b?{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(b)}:{headers:{cookie}})
assert.equal(r.status,status,a)
cookie=r.headers.get('set-cookie')?.split(';')[0]??cookie
if(r.ok)return r.json()
}
assert.equal((await call('state')).products.length,8)
const creds={email:'test@example.com',password:'example12345',name:'Test'}
await call('register',creds)
await call('admin',{},403)
await call('wish',{ids:[1]})
await call('demo',{items:[{id:1,qty:2,size:'M',price:0}],code:'NIYAM10',pin:'123456',phone:'1234567890'})
await call('logout',{})
await call('admin',{},400)
await call('login',creds)
const d=await call('state')
assert.equal(d.user.wish,'[1]')
assert.equal(d.orders[0].total,2698)
console.log('API tests passed')
}finally{child.kill()}


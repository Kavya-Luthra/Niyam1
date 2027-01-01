import express from 'express'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {mkdirSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import mail from 'nodemailer'
await build({entryPoints:['src.tsx'],external:['/0.jpg'],bundle:true,minify:true,outfile:'public/app.js',loader:{'.woff2':'file'},jsx:'automatic'})
const app=express(),env=process.env, db=new DatabaseSync(env.DB_PATH||'store.db')
db.exec(`CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT,admin INTEGER DEFAULT 0,hash TEXT,address TEXT DEFAULT '',wish TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS tokens(id TEXT PRIMARY KEY,email TEXT,kind TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT,data TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,email TEXT,data TEXT,status TEXT,total INTEGER);
CREATE TABLE IF NOT EXISTS init(flag INTEGER);`)
const run=(sql,...args)=>db.prepare(sql).run(...args),all=(sql,...args)=>db.prepare(sql).all(...args)
if(!all('SELECT * FROM init').length){
const seed=[
['Oversized Graphic Tee',1499,'T-Shirts','Washed black cotton with a dropped shoulder and a full-width distressed sun print.'],
['Black Hoodie',2499,'Hoodies','Brushed fleece, ribbed cuffs and a kangaroo pocket. A quiet chest print gives way to a full back graphic.'],
['Logo Cap',799,'Accessories','Six black panels, a curved brim and a raised ivory embroidery finish. Adjustable strap.'],
['Classic Band Tee',999,'T-Shirts','Natural cream jersey with a black sun print and a relaxed crew neckline.'],
['Tour Edition Tee',1599,'T-Shirts','A red-lit crowd fills the back of this black crew neck, drawn from the live photo archive.'],
['Limited Edition Poster',599,'Posters','An A3 concert print in deep red and black on heavyweight matte paper.'],
['Canvas Tote',699,'Accessories','Long shoulder straps and heavy black canvas with an oversized cream screen print.'],
['Collector’s Enamel Pin',399,'Accessories','Black enamel edged in warm metal with a push-back fastening for denim or canvas.']]
seed.forEach(([name,price,category,description],art)=>run('INSERT INTO products(data) VALUES(?)',JSON.stringify({name,price,category,description,art,stock:0,limited:[4,5,7].includes(art),sizes:['T-Shirts','Hoodies'].includes(category)?'S,M,L,XL,XXL':'One size'})))
run('INSERT INTO init VALUES(1)')
}
const catalog=()=>all('SELECT * FROM products').map(({id,data})=>({id,...JSON.parse(data)}))
const token=()=>randomBytes(32).toString('hex'),digest=x=>createHash('sha256').update(x).digest('hex')
const hash=async(p,s=token())=>s+':'+(await promisify(scrypt)(p,s,64)).toString('hex')
const check=(ok,message='Invalid details')=>{if(!ok)throw Object.assign(new Error(message),{status:400})}
const limits=new Map()
app.use(express.static('public'))
app.use('/api',(req,res,next)=>{
res.set('Cache-Control','no-store')
if(req.method==='POST'&&!req.is('application/json'))return res.sendStatus(403)
const sid=req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]+)/)?.[1]||''
req.sid=digest(sid)
req.user=all("SELECT email,name,address,wish,admin FROM users JOIN tokens USING(email) WHERE id=? AND kind='session' AND expires>?",req.sid,Date.now())[0]
if(req.user)req.user.admin=!!req.user.admin&&req.user.email===env.ADMIN_EMAIL
next()
})
app.get('/api/state',(req,res)=>res.json({products:catalog(),user:req.user,orders:req.user?all('SELECT * FROM orders WHERE email=?',req.user.email):[]}))
app.post('/api/:action',express.json({limit:'5mb'}),async(req,res)=>{
const a=req.params.action,b=req.body,u=req.user,email=String(b.email||'').trim().toLowerCase(),p=b.password
const issue=(kind,ms)=>{const t=token();run('INSERT INTO tokens VALUES(?,?,?,?)',digest(t),email,kind,Date.now()+ms);return t}
if(['login','register','forgot','reset','subscribe'].includes(a)){
const key=req.ip+Math.floor(Date.now()/600000)
limits.set(key,(limits.get(key)||0)+1);check(limits.get(key)<30,'Try again in ten minutes')
check(/^\S+@\S+\.\S+$/.test(email)&&email.length<255)
const existing=all('SELECT * FROM users WHERE email=?',email)[0]
if(a==='subscribe')run('INSERT OR IGNORE INTO subscribers VALUES(?)',email)
else if(a==='forgot'){
check(env.SMTP_URL&&env.ORIGIN&&env.FROM,'Password recovery needs email configuration.')
if(existing)await mail.createTransport(env.SMTP_URL).sendMail({from:env.FROM,to:email,subject:'Reset your NIYAM password',text:env.ORIGIN+'/reset#'+issue('reset',900000)})
}else{
check(typeof p==='string'&&p.length>=10&&p.length<=128,'Use 10–128 characters')
if(a==='reset'){
const h=await hash(p)
check(run("DELETE FROM tokens WHERE id=? AND email=? AND kind='reset' AND expires>?",digest(b.token),email,Date.now()).changes,'Expired or invalid link')
run('UPDATE users SET hash=? WHERE email=?',h,email);run('DELETE FROM tokens WHERE email=?',email)
}else if(a==='register'){
check(email!==env.ADMIN_EMAIL&&!existing&&typeof b.name==='string'&&b.name.trim(),'Account unavailable')
run('INSERT INTO users(email,name,hash) VALUES(?,?,?)',email,b.name,await hash(p))
}else check(existing&&timingSafeEqual(Buffer.from(existing.hash),Buffer.from(await hash(p,existing.hash.split(':')[0]))),'Invalid credentials')
res.cookie('sid',issue('session',604800000),{httpOnly:true,sameSite:'lax',secure:env.ORIGIN?.startsWith('https'),maxAge:604800000})
}
}else{
check(u,'Please sign in')
if(a==='logout'){run('DELETE FROM tokens WHERE id=?',req.sid);res.clearCookie('sid')}
else if(a==='profile')run('UPDATE users SET name=?,address=? WHERE email=?',b.name,b.address,u.email)
else if(a==='wish')run('UPDATE users SET wish=? WHERE email=?',JSON.stringify(b.ids),u.email)
else if(a==='demo'){
const items=b.items.map(i=>{const product=catalog().find(x=>x.id===i.id);check(product&&product.sizes.split(',').includes(i.size)&&Number.isInteger(i.qty)&&i.qty>=1&&i.qty<=20);return {name:product.name,size:i.size,qty:i.qty,price:product.price}})
check(items.length&&/^\d{6}$/.test(b.pin)&&/^\d{10}$/.test(b.phone))
const sub=items.reduce((s,i)=>s+i.qty*i.price,0)
run('INSERT INTO orders(email,data,status,total) VALUES(?,?,?,?)',u.email,JSON.stringify({...b,items}),'Demo',sub+(sub>=2000?0:99)-(b.code==='NIYAM10'?Math.round(sub*.1):0))
}else{
if(!u.admin)return res.sendStatus(403)
if(a==='admin')return res.json({orders:all('SELECT * FROM orders'),customers:all('SELECT name,email FROM users'),subscribers:all('SELECT * FROM subscribers')})
if(a==='status'){check(['Demo','Reviewed','Cancelled'].includes(b.status));run('UPDATE orders SET status=? WHERE id=?',b.status,b.id)}
else if(a==='delete')run('DELETE FROM products WHERE id=?',b.id)
else if(a==='save'){
check(b.name&&b.description&&b.sizes&&Number.isInteger(b.price)&&b.price>0&&Number.isInteger(b.stock)&&b.stock>=0)
if(b.image){const match=b.image.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);check(match);mkdirSync('public/uploads',{recursive:true});b.art='/uploads/'+token()+'.'+match[1];writeFileSync('public'+b.art,Buffer.from(match[2],'base64'));delete b.image}
check(Number.isInteger(b.art)||String(b.art).startsWith('/uploads/'),'Upload a product photo')
const {id,...data}=b
if(id)run('UPDATE products SET data=? WHERE id=?',JSON.stringify(data),id)
else run('INSERT INTO products(data) VALUES(?)',JSON.stringify(data))
}else check(false)
}}
res.json({})
})
app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.status===400?err.message:'Request failed. Check your details.'}))
app.get(/^(?!\/api).*$/,(_,res)=>res.sendFile('index.html',{root:'public'}))
if(process.argv.includes('--create-admin')){
check(env.ADMIN_EMAIL&&env.ADMIN_PASSWORD?.length>=14)
run('INSERT INTO users(email,name,hash,admin) VALUES(?,?,?,1)',env.ADMIN_EMAIL,'Admin',await hash(env.ADMIN_PASSWORD))
}else app.listen(Number(env.PORT||5192),'127.0.0.1',err=>{if(err)throw err;console.log('Listening',env.PORT||5192)})





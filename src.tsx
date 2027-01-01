import {useState as state,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {preload} from 'react-dom'
import {Search,Heart,UserRound,ShoppingBag,Menu,X,ArrowRight,ArrowLeft,ArrowUpRight,ChevronDown,Trash2} from 'lucide-react'
import '@fontsource/anton/latin-400.css'
import '@fontsource/barlow-condensed/latin-600.css'
import './style.css'
type Product={id:number,name:string,category:string,price:number,sizes:string,art:number|string,description:string,limited:boolean,stock:number}
type Item={id:number,size:string,qty:number}
const categories=['All Products','T-Shirts','Hoodies','Accessories','Posters','Limited Editions']
const [,route,id]=location.pathname.split('/'),money=n=>'₹'+n.toLocaleString('en-IN')
const insta='https://www.instagram.com/niyamszn/',spotify='https://open.spotify.com/artist/5gSTgaslwP1tp7SO8cHBYL'
const policies={shipping:'Demo shipping within India is ₹99, waived on merchandise subtotals of ₹2,000 or more. No physical orders are dispatched.',returns:'Concept products cannot be purchased or returned. Return terms will be published before sales open.',privacy:'Cart and guest favourites are stored in your browser. Accounts, saved addresses, subscriptions and demo orders are stored on the store server. Use sample checkout details. Contact NIYAM on Instagram to request deletion.',terms:'This collection is a design preview. Prices, sizing and stock are illustrative. Saving a demo order creates no purchase, reservation or payment obligation.'}
const logo=<a href="/" className="logo" aria-label="NIYAM home"/>

// Make the paper transparent and retain the original ink texture. Clamp the
// near-white and near-black pixels in the JPEG to clear and opaque respectively.
function LogoInk(){
  return <svg className="logo-ink" aria-hidden="true" width="0" height="0">
    <defs>
      <filter id="niyam-ink" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="luminanceToAlpha"/>
        <feComponentTransfer>
          <feFuncA type="linear" slope="-1.25" intercept="1.15"/>
        </feComponentTransfer>
        <feComposite operator="in" in2="SourceGraphic" result="ink"/>
        <feFlood floodColor="var(--cream)"/>
        <feComposite operator="in" in2="ink"/>
      </filter>
    </defs>
  </svg>
}
const social=<div className="row"><a href={insta}>Instagram ↗</a><a href={spotify}>Spotify ↗</a></div>
const form=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>}
const input=(name,value='',type='text',extra={})=><input key={name} required {...{name,type,defaultValue:value,placeholder:name, 'aria-label':name,...extra}}/>

const livePhotos = [
  {src:'/niyam-live-hd.png', alt:'NIYAM on stage under gold confetti and plumes of smoke'},
  {src:'/niyam-orange-hd.png', alt:'NIYAM performing under orange stage lights'},
  {src:'/niyam-crowd-hd.png', alt:'A wide view of the crowd and the illuminated NIYAM stage'},
  {src:'/niyam-duo-hd.png', alt:'Two NIYAM vocalists performing together'},
]

function HomeHero(){
  const [slide,show]=state(0)
  const count=livePhotos.length
  // Load the next HD file on intent, without downloading the whole carousel up front.
  function slideControl(direction:number){
    const target=(slide+direction+count)%count
    const prepare=()=>preload(livePhotos[target].src,{as:'image'})
    return {onPointerEnter:prepare,onFocus:prepare,onClick:()=>show(target)}
  }
  const number=(i:number)=>String(i).padStart(2,'0')
  return <div className="hero">
    <div className="stage">
      <img className="photo" {...livePhotos[slide]} fetchPriority="high"/>
    </div>
    <div className="copy">
      <div className="eyebrow">Official merchandise</div>
      <h1>WEAR THE<br/>SOUND<span>.</span></h1>
      <p>The official NIYAM merchandise collection.</p>
      <div className="row">
        <a className="btn" href="/shop">Shop collection <ArrowRight/></a>
        <a className="btn outline" href="#about">Discover Niyam <ArrowUpRight/></a>
      </div>
    </div>
    <div className="controls">
      <div className="row" aria-live="polite">
        {number(slide+1)}
        <div className="track"><i style={{width:100/count+'%',left:slide*100/count+'%'}}/></div>
        {number(count)}
      </div>
      <a href="#collection">Scroll to explore <ChevronDown/></a>
      <div className="row">
        <button aria-label="Previous photo" {...slideControl(-1)}><ArrowLeft/></button>
        <button aria-label="Next photo" {...slideControl(1)}><ArrowRight/></button>
      </div>
    </div>
  </div>
}

function Gallery(){
  const dialog=useRef<HTMLDialogElement>(null)
  const [photo,select]=state<number>()
  return <section id="gallery">
    <h2>On & off stage</h2>
    <div className="gallery">
      {[7,3,8,5,1,10].map((n,index)=>
        <button key={n} aria-label={'Enlarge live photo '+(index+1)} onClick={()=>{
          select(n)
          dialog.current?.showModal()
        }}>
          <img loading="lazy" alt="NIYAM live" src={'/'+n+'.jpg'}/>
        </button>
      )}
    </div>
    <dialog ref={dialog} aria-label="NIYAM live photo" onClick={()=>dialog.current?.close()}>
      <button className="close" aria-label="Close photo"><X/></button>
      {photo && <img alt="NIYAM live" src={'/'+photo+'.jpg'}/>}
    </dialog>
  </section>
}

function Art({art,back=false}:{art:number|string,back?:boolean}){
return <div className="art" style={typeof art==='number'?{backgroundImage:'url(/'+(back?'back':'sheet')+'.png)',backgroundPosition:(art%3*50)+'% '+Math.floor(art/3)*50+'%',backgroundSize:'300%'}:{backgroundImage:'url('+art+')'}}/>}
function App(){
const [data,set]=state<any>(),[layer,open]=state(''),[notice,tell]=state(''),[q,search]=state(''),[cat,filter]=state(categories[0]),[sort,order]=state('Featured'),[quick,view]=state<Product>(),[cart,update]=state<Item[]>(JSON.parse(localStorage.cart||'[]')),[wish,like]=state<number[]>(JSON.parse(localStorage.wish||'[]')),[code,apply]=state(sessionStorage.code||''),[admin,manage]=state<any>(),[editing,edit]=state<any>({}),[busy,wait]=state(false)
async function api(action,body?){
wait(true)
try{const r=await fetch('/api/'+action,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const d=await r.json();if(!r.ok)throw Error(d.error);return d}catch(e){tell(e.message);return null}finally{wait(false)}}
async function load(){const d=await api('state');if(d){set(d);if(d.user)like(JSON.parse(d.user.wish));if(route==='admin'&&d.user?.admin)manage(await api('admin',{}))}}
useEffect(()=>{load()},[])
useEffect(()=>{if(notice){const t=setTimeout(()=>tell(''),4200);return ()=>clearTimeout(t)}},[notice])
useEffect(()=>{document.body.style.overflow=layer?'hidden':'';window.onkeydown=e=>{if(e.key==='Escape')open('')}},[layer])
useEffect(()=>{if(data&&location.hash&&route!=='reset')document.getElementById(location.hash.slice(1))?.scrollIntoView()},[!!data])
if(!data)return <main>{notice||'Loading NIYAM…'}</main>
const products:Product[]=data.products,u=data.user,p=products.find(x=>x.id===Number(id))
const list=cart.filter(i=>products.some(x=>x.id===i.id&&x.sizes.split(',').includes(i.size)))
const find=i=>products.find(x=>x.id===i.id)!
const sub=list.reduce((s,i)=>s+find(i).price*i.qty,0),shipping=sub&&sub<2000?99:0,discount=code==='NIYAM10'?Math.round(sub*.1):0
function save(items:Item[]){localStorage.cart=JSON.stringify(items);update(items)}
function favorite(x){return <button aria-label="Toggle favourite" aria-pressed={wish.includes(x.id)} onClick={()=>{const ids=wish.includes(x.id)?wish.filter(v=>v!==x.id):[...wish,x.id];like(ids);if(u)api('wish',{ids});else localStorage.wish=JSON.stringify(ids)}}><Heart fill={wish.includes(x.id)?'currentColor':'none'}/></button>}
function grid(arr:Product[]){return arr.length?<div className="grid">{arr.map(x=><article key={x.id}><a href={'/product/'+x.id}><Art art={x.art}/><h3>{x.name}</h3>{money(x.price)} · Concept</a>{favorite(x)}<button className="quick" onClick={()=>{view(x);open('quick')}}>Quick view</button></article>)}</div>:<p>No pieces here yet. <a href="/shop">Explore all products →</a></p>}
const results=products.filter(x=>x.name.toLowerCase().includes(q.toLowerCase())&&(cat===categories[0]||cat===x.category||cat===categories[5]&&x.limited)).sort((a,b)=>sort==='Newest'?b.id-a.id:sort==='Featured'?0:sort==='Price ↑'?a.price-b.price:b.price-a.price)
const nav=<nav onClick={()=>open('')}>{[['','Home'],['shop','Shop'],['#about','About'],['#gallery','Gallery']].map(([url,label])=><a className={route===url?'active':''} key={url} href={'/'+url}>{label}</a>)}</nav>
const summary=<section><h2>Your bag</h2>{list.map((i,k)=><div className="line" key={k}><Art art={find(i).art}/><div><b>{find(i).name}</b><p>{money(find(i).price*i.qty)}</p><select aria-label="Size" value={i.size} onChange={e=>save(list.map(j=>j===i?{...j,size:e.target.value}:j))}>{find(i).sizes.split(',').map(s=><option key={s}>{s}</option>)}</select> <Qty n={i.qty} change={qty=>save(list.map(j=>j===i?{...j,qty}:j))}/></div><button aria-label="Remove" onClick={()=>save(list.filter(j=>j!==i))}><Trash2/></button></div>)}
{list.length?<><form className="row" onSubmit={e=>{let v=form(e).discount.toUpperCase();if(v!=='NIYAM10')return tell('Invalid discount code');apply(v);sessionStorage.code=v}}>{input('discount',code)}<button>Apply</button></form><p>Subtotal {money(sub)} · Shipping {money(shipping)} · Discount {money(discount)}</p><h3>Total {money(sub+shipping-discount)}</h3><p>Concepts only · No payment or delivery</p>{route!=='checkout'&&<a className="btn" href="/checkout">Demo checkout →</a>}</>:<a href="/shop">Your bag is empty. Shop collection →</a>}</section>
const account=u?<><h2>{u.name}</h2><p>{u.email}</p><form onSubmit={async e=>{if(await api('profile',form(e))){tell('Saved');load()}}}>{input('name',u.name)}<textarea name="address" placeholder="Saved address" defaultValue={u.address}/><button className="btn">Save profile</button></form><h3>Order history</h3>{orders(data.orders)}{u.admin&&<a href="/admin">Manage store →</a>} <button onClick={async()=>{if(await api('logout',{}))location.href='/'}}>Log out</button></>:<Auth api={api}/>
function orders(rows){return rows?.length?rows.map(o=><details key={o.id}><summary>#{o.id} · {o.status} · {money(o.total)}</summary>{o.email}{JSON.parse(o.data).items.map((i,k)=><p key={k}>{i.qty} × {i.name} · {i.size}</p>)}{route==='admin'&&<select value={o.status} onChange={async e=>{await api('status',{id:o.id,status:e.target.value});load()}}>{['Demo','Reviewed','Cancelled'].map(s=><option key={s}>{s}</option>)}</select>}</details>):<p>No orders yet.</p>}
function detail(x){return <Detail key={x.id} x={x} favorite={favorite(x)} add={(size,qty,buy)=>{const same=list.find(j=>j.id===x.id&&j.size===size);if((same?.qty||0)+qty>20)return tell('Maximum 20 per size');save(same?list.map(j=>j===same?{...j,qty:j.qty+qty}:j):[...list,{id:x.id,size,qty}]);if(buy)location.href='/checkout';else open('bag')}}/>}
return <>
<LogoInk/>
<header className={route ? undefined : "home-header"}><button className="mobile" aria-label="Menu" onClick={()=>open('menu')}><Menu/></button>{logo}{nav}<div className="tools"><button aria-label="Search" onClick={()=>open('search')}><Search/></button><a aria-label="Account" href="/account"><UserRound/></a><a aria-label="Wishlist" href="/wishlist"><Heart/></a><button aria-label="Shopping bag" onClick={()=>open('bag')}><ShoppingBag/><small>{list.reduce((s,i)=>s+i.qty,0)}</small></button></div></header>
{!route?<><HomeHero/>
<main id="collection"><div className="spread"><h2>Featured collection</h2><a href="/shop">View all ↗</a></div><p>Concept previews only. No items are for sale yet.</p>{grid(products.slice(0,4))}
<section id="about" className="split"><img src="/6.jpg" alt="NIYAM backstage"/><div>{logo}<h2>About NIYAM</h2><p>Two voices on stage. A crowd singing back. This first collection takes its colours from NIYAM’s live shows, from the red stage lights to the black and white of the photo archive.</p>{social}</div></section>
<Gallery/>
<section><h2>Get in the loop.</h2><p>New releases, limited drops and exclusive updates.</p><form className="row" onSubmit={async e=>{const el=e.currentTarget;if(await api('subscribe',form(e))){el.reset();tell('You’re on the list.')}}}>{input('email','','email')}<button className="btn">Subscribe</button></form></section></main></>:<main>
{route==='shop'?<><h2>Shop collection</h2><p>Concept previews · Purchases unavailable</p><div className="row filters">{input('search','','search',{onChange:e=>search(e.target.value)})}<select aria-label="Sort" onChange={e=>order(e.target.value)}>{['Featured','Newest','Price ↑','Price ↓'].map(s=><option key={s}>{s}</option>)}</select></div><div className="row cats">{categories.map(c=><button className={c===cat?'active':''} key={c} onClick={()=>filter(c)}>{c}</button>)}</div>{grid(results)}</>:route==='wishlist'?<><h2>Wishlist</h2>{grid(products.filter(x=>wish.includes(x.id)))}</>:route==='product'&&p?<>{detail(p)}<section><h2>Related products</h2>{grid(products.filter(x=>x!==p).slice(0,4))}</section></>:route==='checkout'?<div className="split">{summary}{!!list.length&&(u?<form onSubmit={async e=>{if(await api('demo',{...form(e),items:list,code})){save([]);location.href='/account'}}}><h2>Demo checkout</h2><p>Use sample details only. This saves a demo order to your profile.</p>{input('name',u.name)}{input('email',u.email,'email')}{input('phone','','tel',{pattern:'[0-9]{10}'})}{input('address',u.address)}{input('city')}{input('state')}{input('pin','','text',{pattern:'[0-9]{6}'})}<select name="payment"><option>Demo · Razorpay unavailable</option></select><button className="btn" disabled={busy}>Save demo order</button></form>:<div>{account}</div>)}</div>:['account','reset'].includes(route)?<div className="narrow">{account}</div>:route==='admin'&&admin?<><h2>Store admin</h2><p>Sales ₹0 · {admin.orders.length} demo orders · {admin.customers.length} accounts</p>
<form key={editing.id||0} onSubmit={async e=>{const f=new FormData(e.currentTarget),file=f.get('photo') as File;const b:any={...editing,...Object.fromEntries(f),limited:f.has('limited'),price:Number(f.get('price')),stock:Number(f.get('stock'))};delete b.photo;if(file.size)b.image=await new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(file)});if(await api('save',b)){edit({});load()}}}>
{['name','price','stock','sizes','description'].map(k=><div key={k}>{k}{input(k,editing[k],['price','stock'].includes(k)?'number':'text')}</div>)}<select name="category" defaultValue={editing.category}>{categories.slice(1,5).map(c=><option key={c}>{c}</option>)}</select><div><input type="checkbox" name="limited" defaultChecked={editing.limited}/> Limited</div><input type="file" name="photo" accept="image/png,image/jpeg,image/webp"/><button className="btn">{editing.id?'Update':'Add'} product</button></form>
{products.map(x=><p key={x.id}>{x.name} · {x.stock} units <button onClick={()=>{edit(x);scrollTo(0,0)}}>Edit</button> <button onClick={async()=>{if(confirm('Delete product?')){await api('delete',{id:x.id});load()}}}>Delete</button></p>)}<h3>Orders</h3>{orders(admin.orders)}<h3>Customers</h3>{admin.customers.map(c=><p key={c.email}>{c.name} · {c.email}</p>)}<h3>Subscribers</h3>{admin.subscribers.map(c=><p key={c.email}>{c.email}</p>)}</>:<><h2>{route in policies?route:'Page unavailable'}</h2><p>{policies[route]||'Check your link or sign in with the appropriate account.'}</p></>}
</main>}
<footer>{logo}<a href="/shop">Shop</a><a href="/#about">About</a><a href={insta}>Contact</a>{social}{Object.keys(policies).map(k=><a key={k} href={'/'+k}>{k}</a>)}</footer>
{layer&&<div className="shade" onClick={()=>open('')}><aside className={layer} onClick={e=>e.stopPropagation()}><button className="close" aria-label="Close" onClick={()=>open('')}><X/></button>{layer==='menu'?nav:layer==='bag'?summary:layer==='quick'?detail(quick):<><h2>Search</h2>{input('search',q,'search',{autoFocus:true,onChange:e=>search(e.target.value)})}{grid(results)}</>}</aside></div>}
{notice&&<output>{notice}</output>}{busy&&<div className="loading"/>}</>}

function Qty({n,change}){return <b className="qty"><button aria-label="Decrease" disabled={n<=1} onClick={()=>change(n-1)}>−</button>{n}<button aria-label="Increase" disabled={n>=20} onClick={()=>change(n+1)}>+</button></b>}
function Detail({x,add,favorite}){
const sizes=x.sizes.split(','),[size,pick]=state(sizes[0]),[qty,count]=state(1),[pic,select]=state(0)
return <div className="split"><div><div className="zoom"><Art art={pic===2?8:x.art} back={pic===1||pic===2&&x.art===1}/></div>{typeof x.art==='number'&&<div className="row">{['Primary','Alternate',...([0,1].includes(x.art)?['Lifestyle']:[])].map((s,i)=><button key={s} className={pic===i?'active':''} onClick={()=>select(i)}>{s}</button>)}</div>}</div>
<div><label>Concept · Preview only</label><h2><a href={'/product/'+x.id}>{x.name}</a></h2><h3>{money(x.price)} {favorite}</h3><p>{x.description}</p><div className="row cats">{sizes.map(s=><button key={s} className={size===s?'active':''} onClick={()=>pick(s)}>{s}</button>)}</div>
<Qty n={qty} change={count}/><div className="row"><button className="btn" onClick={()=>add(size,qty,false)}>Add to cart</button><button className="btn outline" onClick={()=>add(size,qty,true)}>Buy now · demo</button></div>
{sizes.length>1&&<details><summary>Sample size chart</summary>{sizes.map((s,i)=><p key={s}>{s} · Chest {38+2*i} in · Length {26+i} in</p>)}</details>}<details><summary>Shipping</summary><p>{policies.shipping}</p></details>{route!=='product'&&<a href={'/product/'+x.id}>Full details ↗</a>}</div></div>}
function Auth({api}){
const [mode,set]=state(route==='reset'?'reset':'login'),[sent,show]=state(false)
return <><h2>{mode==='forgot'?'Forgot password':mode}</h2><form onSubmit={async e=>{if(await api(mode,{...form(e),token:location.hash.slice(1)})){if(mode==='forgot')show(true);else location.href=route==='checkout'?'/checkout':'/account'}}}>{mode==='register'&&input('name')}{input('email','','email')}{mode!=='forgot'&&input('password','','password',{minLength:10,placeholder:'Password · 10+ characters'})}<button className="btn">{mode==='forgot'?'Send reset link':mode}</button></form>{sent&&<p>Check your inbox if registered.</p>}<div className="row">{['login','register','forgot'].filter(m=>m!==mode).map(m=><button key={m} onClick={()=>set(m)}>{m==='forgot'?'Forgot password?':m}</button>)}</div></>}
createRoot(document.getElementById('root')!).render(<App/>)

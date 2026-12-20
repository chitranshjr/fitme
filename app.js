const html=htm.bind(React.createElement),{useState:state,useRef:ref,useEffect:effect}=React
const seed=JSON.parse(document.getElementById('seed').textContent)
const server=location.origin==='http://127.0.0.1:8765',key='fitme.product.v1'
const iso=t=>new Date(t).toISOString().slice(0,10),today=()=>iso(Date.now()-new Date().getTimezoneOffset()*60000)
const shift=(d,n)=>iso(Date.parse(d)+86400000*n)
const format=(d,options={day:'numeric',month:'short'})=>new Date(d).toLocaleDateString('en-GB',{...options,timeZone:'UTC'}).toLowerCase()
const macros=['kcal','protein','carbs','fat','fibre'],body=['weight','fat','muscle']
const sum=(a,k)=>a.length?+a.reduce((s,m)=>s+m[k],0).toFixed(1):'—'
const valid=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(d)===d
function check(data){
 for(const k of ['meals','scans']){
 const a=data[k]
 if(!Array.isArray(a)||new Set(a.map(x=>x.id)).size!==a.length||!a.every(x=>valid(x.date)&&typeof x.id==='string'&&(k==='meals'?['meal','food','source'].every(f=>typeof x[f]==='string'):typeof x.time==='string'&&x.fat<=100&&x.weight>0&&x.muscle<=x.weight)&&(k==='meals'?macros:body).every(f=>Number.isFinite(x[f])&&x[f]>=0)))throw Error('invalid '+k)
 }
 if(!Array.isArray(data.complete)||!data.complete.every(valid))throw Error('invalid dates')
 return data
}
let revision=0
async function load(){
 if(server){const [r,d]=await (await fetch('/data')).json();revision=r;return check(d)}
 const raw=localStorage.getItem(key)
 if(!raw)return seed
 const [r,d]=JSON.parse(raw);revision=r;return check(d)
}
async function persist(d){
 check(d)
 const raw=JSON.stringify([revision+1,d])
 if(server){
 const res=await fetch('/data',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify([revision,d])})
 if(!res.ok)throw Error('save failed. reload to check for changes in another tab.')
 }else{
 if(JSON.parse(localStorage.getItem(key)||'[0]')[0]!==revision)throw Error('data changed in another tab. reload first.')
 localStorage.setItem(key,raw)
 }
 revision++
}
function Rating({a,done,toggle}){
 const p=sum(a,'protein'),f=sum(a,'fibre')
 const grade=!a.length?'no entries':!done?'in progress':p>=100?f>=25?'great':'good':p>=80?'fair':'poor'
 return html`<div id="rating"><div class="line"><b>daily nutrition · ${grade}</b>${!!a.length&&html`<button onClick=${toggle}>${done?'reopen day':'finish day'}</button>`}</div>
 ${!!a.length&&html`<p>${p} / 100 g protein · ${f} / 25 g fibre</p><small>${p>=100?'protein goal met. ':+(100-p).toFixed(1)+' g protein remaining. '}${f>=25?'fibre goal met.':+(25-f).toFixed(1)+' g fibre remaining.'}</small>`}
 <details><summary>how the rating works</summary><p>great meets both targets. good meets protein only. fair is 80 to under 100 g protein. poor is below 80 g. only finished days are rated. these working targets don’t assess calorie balance or confirm changes in muscle or fat.</p></details></div>`
}
function Trends({d,choose,meals}){
 const [metric,set]=state('kcal'),rail=ref(null)
 const end=d>=shift(today(),-6)&&d<=today()?today():d
 const days=Array.from({length:7},(_,i)=>shift(end,i-6)),values=days.map(day=>sum(meals.filter(x=>x.date===day),metric))
 const peak=Math.max(1,...values.filter(Number.isFinite))
 effect(()=>{const r=rail.current,b=r.querySelector('.selected');if(b)r.scrollLeft+=b.getBoundingClientRect().left-r.getBoundingClientRect().left-(r.clientWidth-b.offsetWidth)/2},[d])
 function move(n){
 const r=rail.current
 if(n<0?r.scrollLeft>2:r.scrollLeft+r.clientWidth<r.scrollWidth-2)r.scrollBy({left:n*(r.firstElementChild.offsetWidth+8)*3,behavior:'smooth'})
 else choose(n<0?shift(end,-7):shift(end,7)>today()?today():shift(end,7))
 }
 return html`<div id="rail" role="region" aria-label="nutrition trends"><div class="line"><div><h2>${end===today()?'last 7 days':'7-day trends'}</h2><small>${format(days[0])} – ${format(end)} · ${values.filter(Number.isFinite).length}/7 logged</small></div>
 <nav><button aria-label="earlier days" onClick=${()=>move(-1)}>←</button><button aria-label="later days" onClick=${()=>move(1)}>→</button></nav></div>
 <div id="switch">${macros.slice(0,4).map(k=>html`<button key=${k} className=${k} aria-pressed=${k===metric} onClick=${()=>set(k)}>${k}${k==='kcal'?'':' · g'}</button>`)}</div>
 <div id="week" className=${metric} ref=${rail} onKeyDown=${e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const next=shift(e.target.dataset.day,e.key==='ArrowLeft'?-1:1);if(next<=today()){choose(next);requestAnimationFrame(()=>rail.current.querySelector('.selected')?.focus())}}}}>
 ${days.map((day,i)=>html`<button key=${day} data-day=${day} aria-pressed=${day===d} className=${day===d?'selected':''} onClick=${()=>choose(day)}>${format(day,{weekday:'short'})}<b>${+day.slice(-2)}</b><i><span style=${{height:((+values[i]||0)*100/peak)+'%'}}></span></i>${values[i]}</button>`)}</div></div>`
}
function Body({scans,edit}){
 const sorted=[...scans].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),x=sorted[0],start=sorted.at(-1)
 return html`<h2 class="line">body composition<button onClick=${()=>edit('scans')}>+ scan</button></h2>
 <div id="bodycard">${!x?'add a scan to start tracking':html`<footer><b>fat loss & muscle gain</b><span>latest · ${x.date} · ${x.time}</span></footer>
 <div id="metrics">${['fat','muscle','weight'].map((k,i)=>{const delta=+(x[k]-start[k]).toFixed(1);return html`<div key=${k}><small>${['body fat','skeletal muscle','weight'][i]}</small><strong>${x[k]}${i?' kg':'%'}</strong><em>${x===start?'baseline':(delta>0?'+':'')+delta+(i?' kg':' pp')+' vs start'}</em></div>`})}</div>
 <div id="split"><span style=${{width:x.fat+'%'}}></span></div><footer>fat · ${(x.weight*x.fat/100).toFixed(1)} kg<span>fat-free · ${(x.weight*(1-x.fat/100)).toFixed(1)} kg</span></footer>
 <details><summary>scan history · ${sorted.length}</summary>${sorted.map(m=>html`<div class="item" key=${m.id}><p>${m.date} · ${m.time}<br/>${m.fat}% fat · ${m.muscle} kg muscle · ${m.weight} kg total</p><button onClick=${()=>edit('scans',m)}>edit</button></div>`)}</details>`}</div>`
}
const chips=a=>html`<div class="chips">${macros.slice(1).map(k=>html`<span key=${k} className=${k}>${k} ${sum(a,k)} g</span>`)}</div>`
function Diary({a,edit}){
 const icons={morning:'☕',breakfast:'🥣','post-workout':'💪',afternoon:'🍛',evening:'🍔',dinner:'🍽️',lunch:'🍱',snack:'🍎'}
 return html`<h2 class="line">meal diary<button class="primary" onClick=${()=>edit('meals')}>+ log meal</button></h2>
 ${!a.length&&html`<article>no meals logged for this date.</article>`}
 ${[...new Set(a.map(x=>x.meal))].map(name=>{
 const group=a.filter(x=>x.meal===name)
 return html`<article key=${name}><div class="line"><b>${icons[name]||'🍽️'} ${name}</b><b>${sum(group,'kcal')} kcal</b></div>${chips(group)}
 ${group.map(x=>html`<div key=${x.id} style=${{textAlign:'left'}}><div class="item"><span>${x.food}${group.length>1?' · '+x.kcal+' kcal':''}</span><button onClick=${()=>edit('meals',x)}>edit</button></div>${group.length>1&&chips([x])}<small>${x.source}</small></div>`)}</article>`
 })}`
}
function Editor({draft,close,save}){
 const {kind,x}=draft,meal=kind==='meals',dialog=ref(null)
 effect(()=>{dialog.current.showModal()},[])
 const field=(k,label,type='number')=>html`<label key=${k} className=${type==='text'?'full':''}>${label}<input name=${k} type=${type} defaultValue=${x[k]??''} required=${k!=='source'} min=${type==='number'?0:undefined} max=${type==='date'?today():undefined} step=${type==='number'?'0.1':undefined} /></label>`
 function submit(e){
 e.preventDefault()
 const m=Object.fromEntries(new FormData(e.target))
 for(const k of meal?macros:body)m[k]=Number(m[k])
 if(meal){m.meal=m.meal.trim().toLowerCase();m.food=m.food.trim();if(!m.food||!m.meal)return alert('include a meal and food');m.source=m.source||'manual entry'}
 save({...m,id:x.id||crypto.randomUUID()})
 }
 return html`<dialog ref=${dialog} onCancel=${close}><h2>${x.id?'edit':'add'} ${meal?'meal':'scan'}</h2><form onSubmit=${submit}>
 ${field('date','date','date')}${!meal&&field('time','time','time')}
 ${meal&&field('meal','meal · e.g. lunch','text')}${meal&&field('food','food & portion','text')}
 ${(meal?macros:body).map((k,i)=>field(k,meal?k+(i?' · g':''):['weight · kg','body fat · %','skeletal muscle · kg'][i]))}
 ${meal&&field('source','notes · optional','text')}
 <button type="button" onClick=${close}>cancel</button><button class="primary">save</button>
 ${x.id&&html`<button type="button" class="full" onClick=${()=>confirm('delete this entry?')&&save(null)}>delete entry</button>`}
 </form></dialog>`
}
function App({initial,offline}){
 const [data,set]=state(initial),[d,choose]=state(today()),[draft,open]=state(null),file=ref(null),busy=ref(false)
 const a=data.meals.filter(m=>m.date===d),done=data.complete.includes(d)
 async function commit(next){
 if(busy.current)return false
 busy.current=true
 try{if(offline)check(next);else await persist(next);set(next);return true}
 catch(e){alert('could not save · '+e.message);return false}
 finally{busy.current=false}
 }
 function edit(kind,x={date:d,time:'08:00'}){open({kind,x})}
 async function save(m){
 const {kind,x}=draft,list=[...data[kind]],i=list.findIndex(z=>z.id===x.id)
 if(!m)list.splice(i,1);else if(i<0)list.push(m);else list[i]=m
 const next={...data,[kind]:list}
 if(kind==='meals')next.complete=data.complete.filter(date=>list.some(z=>z.date===date))
 if(await commit(next)){open(null);if(m&&kind==='meals')choose(m.date)}
 }
 function backup(){
 const link=document.createElement('a')
 link.download='fitme-'+today()+'.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 async function restore(e){
 const f=e.target.files[0];if(!f)return;e.target.value=''
 try{const next=check(JSON.parse(await f.text()));if(confirm('replace current data with '+next.meals.length+' meals and '+next.scans.length+' scans? export first to keep a copy.'))await commit(next)}
 catch{alert('invalid fitme backup. nothing changed.')}
 }
 return html`<header><b>fitme.</b><div><input type="date" aria-label="view date" max=${today()} value=${d} onChange=${e=>valid(e.target.value)&&e.target.value<=today()&&choose(e.target.value)}/><button onClick=${()=>choose(today())}>today</button></div></header>
 ${offline&&html`<p role="alert">storage unavailable · changes are temporary. export before closing.</p>`}
 <h1>${d===today()?'today’s intake':format(d,{day:'numeric',month:'long',year:'numeric'})}</h1>
 <section id="stats">${macros.slice(0,4).map((k,i)=>html`<div key=${k} className=${k}><small>${k}${i?' · g':''}</small><strong>${sum(a,k)}</strong></div>`)}</section>
 <${Rating} a=${a} done=${done} toggle=${()=>commit({...data,complete:done?data.complete.filter(x=>x!==d):[...data.complete,d]})}/>
 <${Trends} d=${d} choose=${choose} meals=${data.meals}/>
 <${Diary} a=${a} edit=${edit}/>
 <${Body} scans=${data.scans} edit=${edit}/>
 <div class="tools"><small>${offline?'temporary session':server?'local sqlite database':'this browser only'} · no automatic chat sync</small><button onClick=${backup}>export backup</button><button onClick=${()=>file.current.click()}>restore backup</button><input hidden ref=${file} type="file" accept=".json" onChange=${restore}/></div>
 ${draft&&html`<${Editor} draft=${draft} close=${()=>open(null)} save=${save}/>`}`
}
const root=ReactDOM.createRoot(document.getElementById('app'))
load().then(initial=>root.render(html`<${App} initial=${initial}/>`)).catch(()=>root.render(html`<${App} initial=${seed} offline/>`))

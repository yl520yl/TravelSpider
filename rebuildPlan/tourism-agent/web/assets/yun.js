
(()=>{
const root=document.getElementById('ynnight'),el=s=>root.querySelector(s),main=el('#ybody'),data=geometry;
const tower=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0 -84V0" stroke="#09213a" stroke-width="2"/>'+Array.from({length:11},(_,i)=>'<path fill="#e2bd85" d="M-'+(10-i*.55)+' '+(-i*6)+'h'+(20-i*1.1)+'v-6h-'+(20-i*1.1)+'Z"/><path fill="#082840" d="M-'+(14-i*.8)+' '+(-i*6-7)+'q12 3 '+(28-i*1.6)+' 0l-4 3h-'+(20-i*1.6)+'Z"/>').join('')+'</g>'
el('#yvillage').innerHTML=tower(755,125,.55)+tower(783,123,.94)+tower(811,120,.61)
let s={city:'全省',chat:false,demo:false,mode:'trip',topic:'',month:'',event:''},draft=''
const get=k=>data.find(d=>d[0]===k),total=(a,i)=>a.reduce((t,r)=>t+r[i],0),amount=d=>total(d[5],1),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const colors=['#263e52','#1a5376','#166f94','#069f9e','#58dfcc'],color=n=>colors[n>=20?4:n>=10?3:n>=5?2:n?1:0]
const link=(a,b,c='link')=>'<button class="'+c+'" data-go="'+a+'">'+b+'</button>'
const toggle=(a,b,c,d,on)=>'<div class="switch">'+link(a,b,on?'':'active')+link(c,d,on?'active':'')+'</div>'
const art=['M5 5h19a4 4 0 0 1 4 4v21H9a4 4 0 0 1-4-4Zm6 7h11m-11 6h7M5 25h23','M17 31S5 19 5 12A12 12 0 0 1 29 12Q29 20 17 31ZM17 8a5 5 0 1 0 .01 10','M3 6h28v19H16l-8 6v-6H3ZM17 11v5m0 4v1','M2 18h7l5-12 6 22 5-14 3 4h5']
function stats(rows){return '<div class="stats">'+rows.map(([a,b,c],i)=>'<div class="stat'+(s.demo&&i===3?' alarm':'')+'"><div class="dim">'+a+'</div><div class="num" style="'+(isNaN(b)?'font:600 21px/1.94 Microsoft YaHei':'')+'">'+b+'</div><small>'+c+'</small><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="'+art[i]+'"/></svg></div>').join('')+'</div>'}
function geo(){
return '<svg class="map" viewBox="-5 0 442 448" aria-label="云南省笔记覆盖分布"><g fill="none" stroke="#4399bc" opacity=".34" pointer-events="none"><circle cx="220" cy="224" r="203" stroke-dasharray="2 5"/><circle cx="220" cy="224" r="162"/><circle class="radar" cx="220" cy="224" r="211" stroke-width="3" stroke-dasharray="62 269.44" stroke="#81eede"/></g><g class="land">'+data.map(d=>'<path class="'+(s.city===d[0]?'sel':'')+'" data-city="'+d[0]+'" fill="'+color(amount(d))+'" opacity="'+(s.city==='全省'||s.city===d[0]?1:.56)+'" d="'+d[4]+'"/>').join('')+'</g>'+data.map(d=>'<text x="'+d[2]+'" y="'+(d[3]+4)+'" fill="'+(amount(d)>=10&&(s.city==='全省'||s.city===d[0])?'#031e31':'#ecfaff')+'">'+d[0]+'</text>').join('')+data.filter(d=>d[0]===s.city).map(d=>'<g pointer-events="none" transform="translate('+d[2]+' '+(d[3]-16)+')"><circle class="ping" r="8" fill="none" stroke="white" stroke-width="2"/><circle r="4" fill="white" stroke="#046a8b"/></g>').join('')+'</svg><div class="line dim">'+colors.map((v,i)=>'<span><i class="key" style="background:'+v+'"></i>'+['暂无','1–4','5–9','10–19','20+ 篇'][i]+'</span>').join('')+'</div>'}
let db, connected=false, busy=false, pending=null, error='', selectedIssue=''
const severity=['','关注','预警','优先核查']
const sessions=new Map()
const event=()=>db.events.find(e=>e.id===s.event)
const stages=['待核查','已确认','已排除','处理中','待复查','已关闭','重新打开']
const logKey=()=> 'yunlan.review.v1.'+s.event
function logs(){
  try{
    const list=JSON.parse(localStorage.getItem(logKey())||'[]')
    return Array.isArray(list)?list:[]
  }catch{return []}
}
function review(){
  const list=logs(),current=list.at(-1)?.stage||stages[0]
  return '<details class="sheet"><summary>处置记录 · '+esc(current)+'</summary>'+
    '<p>仅保存到当前浏览器，不对外发布。</p><form class="line pad" id="review"><select aria-label="处理状态" name="stage">'+options(stages.map(x=>[x,x]),current)+'</select>'+
    '<input name="reason" aria-label="复核说明" placeholder="填写核查结论或复查安排" required maxlength="200"><button class="cta">保存记录</button></form><div role="status" id="saved"></div>'+
    list.slice().reverse().map(x=>'<article><b>'+esc(x.stage)+'</b>　<small>'+esc(x.date)+'</small><p>'+esc(x.reason)+'</p></article>').join('')+'</details>'
}
const options=(items,value)=>items.map(([k,v])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(v)+'</option>').join('')
const pick=(key,label,items)=>'<select aria-label="'+label+'" data-field="'+key+'">'+options(items,s[key])+'</select>'
const cityPick=()=>pick('city','选择州市',[['全省','全省有数据地区'],...data.map(d=>[d[0],d[0]+(d[1].endsWith('市')?'市':'州')])])
const months=()=>[...new Set(db.notes.map(r=>r.date.slice(0,7)))].sort().reverse()
function calc(){
  const rows=db.notes.filter(r=>r.date.startsWith(s.month))
  data.forEach(d=>{
    const counts=new Map()
    for(const r of rows.filter(r=>r.city===d[0])){
      if(!counts.has(r.name)) counts.set(r.name,[r.name,0,0])
      const c=counts.get(r.name); c[1]++; c[2]+=r.neg
    }
    d[5]=[...counts.values()].sort((a,b)=>b[1]-a[1])
  })
  return rows.filter(r=>s.city==='全省'||s.city===r.city)
}
function excerpts(rows){
  return rows.map(r=>'<article><b>'+esc(r.name||r.aspects.join('、')||'负面评论')+'</b>　<small>'+esc(r.date||'')+' · '+esc(r.id)+'</small><p>'+esc(r.text)+'</p></article>').join('')
}
function board(){
  const toggleBar=toggle('area','地区分析','alert','预警演示',s.demo)
  if(s.demo)return '<div class="line spread pad">'+toggleBar+'<span class="tag warn">昆明酒店 · 模拟映射，不代表实际舆情</span></div>'+alarm()+(event()?review():'')
  const rows=calc(),all=s.city==='全省',count=rows.length,neg=rows.reduce((v,r)=>v+r.neg,0)
  const rank=all?data.map(d=>[d[0],amount(d)]).filter(d=>d[1]).sort((a,b)=>b[1]-a[1]):get(s.city)[5]
  const bars=rank.map(([k,v],i)=>link((all?'city:':'poi:')+esc(k),'<i>'+String(i+1).padStart(2,'0')+'</i><span>'+esc(k)+'</span><span class="track"><span style="width:'+v/rank[0][1]*100+'%"></span></span><strong>'+v+'</strong>','rank'))
  const intro=!count?'当前范围暂无样本。请更换地区或时间。':esc(rank[0][0])+'有 '+rank[0][1]+' 篇，占当前样本 '+(rank[0][1]*100/count).toFixed(1)+'%。样本量不代表游客数量，负面标记不等于投诉。'
  return '<div class="line spread pad">'+toggleBar+'<div class="line">'+cityPick()+pick('month','统计月份',[['','全部时间'],...months().map(m=>[m,m])])+link('reset','重置')+'</div></div>'+
    stats([['有效笔记',count,'已标注地区'],['涉及对象',new Set(rows.map(r=>r.name)).size,'按名称去重'],['负面标记',count?neg:'—',count?'占比 '+(neg*100/count).toFixed(1)+'%':'无可用记录'],['预警评级',count?'暂不评级':'暂无数据',count?'州市月度样本不足':'当前范围无样本']])+
    '<div class="duo"><section class="sheet"><div class="line spread"><h2>云南文旅样本分布</h2><span class="tag">'+(all?rank.length+' / 16 州市':s.city+' · '+count+' 篇')+'</span></div>'+geo()+'<small>边界来源 · 阿里云 DataV v3，年份未标明</small></section>'+
    '<section class="sheet"><div class="line spread"><h2>'+s.city+(all?' · 地区覆盖':' · 对象分布')+'</h2><small>笔记量 / 篇</small></div><div class="rule"></div>'+
    (bars.slice(0,5).join('')+(rank.length>5?'<details><summary>展开其余 '+(rank.length-5)+' 项</summary>'+bars.slice(5).join('')+'</details>':''))+
    '<div class="note mint"><h3>✦　样本解读</h3><p>'+intro+'</p>'+link(count?'analysis':'reset',count?'向智能助手追问 →':'恢复全省 →')+'</div><div class="rule"></div><div class="line spread"><b>舆情预警与决策</b>'+link('alert','查看模拟回放 ↗')+'</div><small>使用独立的昆明酒店演示样本</small></section></div>'+
    (count?'<details class="sheet"><summary>查看样本摘录 · '+count+' 篇（按原始标签归类，相关性待核实）</summary>'+excerpts(rows)+'</details>':'')
}
function chart(e){
  const pts=e.points,max=Math.max(50,Math.ceil((Math.max(...pts.map(p=>p.rate))+5)/10)*10)
  const y=v=>205-168*v/max
  const coords=pts.map((p,i)=>(54+i*110)+','+y(p.rate)).join(' ')
  return '<svg viewBox="0 0 440 245" width="100%" role="img" aria-label="四个月负面率和前三月基线">'+[0,.25,.5,.75,1].map(v=>'<text x="0" y="'+(y(v*max)+4)+'" fill="#adcbdf" font-size="12">'+v*max+'%</text><path stroke="#345065" d="M47 '+y(v*max)+'H420"/>').join('')+
    '<polygon points="54,205 '+coords+' 384,205" fill="#2cbbb924"/><path d="M47 '+y(e.base)+'H420" stroke="#f6aa61" stroke-dasharray="5 4"/><polyline points="'+coords+'" stroke="#49deca" stroke-width="3" fill="none"/>'+
    pts.map((p,i)=>'<g transform="translate('+(54+i*110)+' 0)" font-size="14" text-anchor="middle" fill="#edfaff"><circle cy="'+y(p.rate)+'" r="5" fill="'+(i===3?'#ffb66e':'#49deca')+'"/><text y="'+(y(p.rate)-12)+'">'+p.rate+'%</text><text y="228">'+p.date+'</text></g>').join('')+'</svg>'
}
function alarm(){
  const e=event()
  if(!e)return '<p>当前没有符合门槛的模拟预警。</p>'
  const last=e.points[3],top=e.issues[0]?.[0]||'负面反馈'
  const rows=e.evidence.filter(r=>!selectedIssue||r.aspects.includes(selectedIssue))
  return '<div class="line pad">'+pick('event','预警队列',db.events.map(x=>[x.id,severity[x.severity]+' · '+x.name+' · '+x.date+' ↑'+x.delta+' 个百分点']))+'<small>共 '+db.events.length+' 条，按等级和增幅排序</small></div>'+
    stats([['有效评论',last.n,e.date],['负面评论',last.k,'上月 '+e.points[2].k+' 条'],['负面率',last.rate+'%','较基线 +'+e.delta+' 个百分点'],['预警等级',severity[e.severity],'模拟回放']])+
    '<div class="duo"><section class="sheet"><h2>'+esc(e.name)+' · 负面率</h2>'+chart(e)+'<small>橙色虚线　历史基线 '+e.base+'% · '+e.base_k+' / '+e.base_n+' 条</small><details><summary>统计依据与规则</summary>'+e.points.map(p=>p.date+'　'+p.k+' / '+p.n).join('<br>')+'<p>连续四月各至少 30 条，当月负面至少 5 条。相较前三月合计负面率，上升 5 个百分点为关注，10 个百分点为预警，连续两期预警则优先核查。</p></details></section>'+
    '<section class="sheet"><h2>模拟预警详情</h2><div class="note warn"><b>负面率上升 '+e.delta+' 个百分点</b><p>本期 '+last.k+' / '+last.n+'。该变化不能直接解释原因。</p></div><div class="note mint"><h3>核查建议 · 运营人员</h3><p>先复核「'+esc(top)+'」相关的负面原文，排除重复和误判，再按问题安排处理。下月复查同口径负面率与样本量。</p>'+link('analysis','追问预警原因 →','cta')+'</div></section></div>'+
    '<details class="sheet"><summary>问题分布与原文 · '+last.k+' 条负面评论</summary><p>按评论编号去重，同一条评论可涉及多个方面。对象与日期为模拟映射。</p><div class="line pad">'+link('issue:','全部',!selectedIssue?'cta':'flat')+e.issues.map(([k,v])=>link('issue:'+esc(k),esc(k)+' '+v,k===selectedIssue?'cta':'flat')).join('')+'</div>'+excerpts(rows)+'</details>'
}
function scope(){
  const analysis=s.mode==='analysis',demo=analysis&&s.demo&&event()
  return {mode:s.mode,city:demo?'昆明':s.city,month:analysis&&!demo?s.month:'',
    event:demo?s.event:'',topic:analysis&&!demo?s.topic:''}
}
const key=()=>JSON.stringify(scope())
function turns(){
  if(!sessions.has(key()))sessions.set(key(),[])
  return sessions.get(key())
}
function answer(r){
  const html=v=>esc(v).replace(/\n/g,'<br>').replace(/\[(\d+)\]/g,(str,num)=>r.sources[num-1]?'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.sources[num-1].url)+'">'+str+'</a>':str)
  return '<div class="line"><span class="avatar">✦</span><b>云游助手</b><small>'+esc(r.model)+' · '+esc(r.region)+'</small></div><div class="msg">'+html(r.summary)+'</div>'+
    r.sections.map(x=>'<div class="note mint"><h3>'+esc(x.title)+'</h3><p>'+html(x.body)+'</p></div>').join('')+
    (r.sources.length?'<details><summary>联网资料 · '+r.date+'</summary>'+r.sources.map((x,i)=>'<p><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">['+(i+1)+'] '+esc(x.title)+'</a></p>').join('')+'</details>':r.searched?'<small>未检索到可靠资料，时效性信息请另行核实。</small>':'')
}
function chat(){
  const trip=s.mode==='trip',q=scope(),history=turns()
  const label=q.event?'模拟回放 · '+q.event.replace('@',' · '):[q.city,q.month,q.topic].filter(Boolean).join(' · ')
  const prompts=trip?['第一次去'+(s.city==='全省'?'云南':s.city)+'怎么玩？','帮我规划轻松的两日游','带孩子出游，交通方便最重要']:q.event?['为什么触发预警？','哪些评论支持这个判断？','给出整改和复查计划']:['当前样本能说明什么？','哪些对象值得进一步核查？','生成专项分析报告']
  return '<div class="line spread pad">'+toggle('trip','旅游咨询','analysis','决策分析',!trip)+link('home','← 返回数据大屏','flat')+'</div>'+
    '<div class="chat"><section class="sheet"><div class="line spread"><span class="tag '+(q.event?'warn':'')+'">'+esc(label)+'</span>'+link('new','新建对话')+'</div><div class="rule"></div>'+
    (history.length?history.map(t=>'<div class="bubble">'+esc(t.user)+'</div>'+answer(t.reply)+'<div class="rule"></div>').join(''):
      '<div class="line"><span class="avatar">✦</span><h2>'+(trip?'想在云南怎样旅行？':'想了解哪些数据？')+'</h2></div><div class="msg">'+(trip?'告诉我目的地、天数、预算和偏好，我会结合本地笔记和联网资料规划行程。':'根据当前筛选结果分析。网络资料不参与统计。')+'</div>')+
    (busy&&pending===key()?'<p role="status">正在核对数据并请求在线模型…</p>':'')+
    '<div class="line pad">'+prompts.map((k,i)=>link('prompt:'+i,esc(k),'flat')).join('')+'</div>'+
    (!db.configured&&!(error&&pending===key())?'<div class="note warn">在线模型尚未配置。请在服务端 .env 设置 DASHSCOPE_API_KEY，重启后刷新。问题可先保存在输入框中。</div>':'')+
    (error&&pending===key()?'<div class="note warn" role="alert">'+esc(error)+'　'+link('retry','重新尝试')+'</div>':'')+
    '<form class="ask"><textarea maxlength="1200" rows="2" aria-label="输入问题" placeholder="输入问题，Enter 发送，Shift + Enter 换行"></textarea><button class="cta" '+(busy?'disabled':'')+'>'+(busy?'生成中':'发送 ↑')+'</button></form></section></div>'
}
function render(){
  root.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.go===(s.chat?'chat':'home')))
  el('#connection').textContent=connected?'在线模型已连接':db.configured?'模型已配置 · 待验证':'模型待配置'
  el('#ytitle').innerHTML='<div class="eyebrow">YUNNAN　 /　 '+(s.chat?'TRAVEL ASSISTANT':'TOURISM INSIGHTS')+'</div><h1>'+(s.chat?'云游智能问答':'文旅舆情与决策中心')+'</h1><p>'+(s.chat?'旅游咨询与数据研判':s.demo?'昆明酒店 · 模拟数据，不代表实际舆情':'云南省 · 已标地区笔记 · '+(s.month||'全部时间'))+'</p>'
  main.innerHTML=(s.chat?chat():board())+'<footer class="line spread"><span>云览云南　/　笔记数据截至 '+months()[0]+'</span><a href="/assets/details.html" target="_blank" rel="noopener">全库分析详情 ↗</a></footer>'
  if(el('textarea')){el('textarea').value=draft;el('textarea').disabled=busy}
}
async function send(){
  if(busy||!draft.trim())return
  const question=draft.trim(),list=turns()
  const history=list.slice(-4).flatMap(t=>[{role:'user',text:t.user},{role:'assistant',text:[t.reply.summary,...t.reply.sections.map(x=>x.title+x.body)].join(' ').slice(0,2400)}])
  busy=true;pending=key();error='';render()
  try{
    const res=await fetch('/api/platform/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...scope(),history,question}),signal:AbortSignal.timeout(150000)})
    const reply=await res.json()
    if(!res.ok)throw Error(typeof reply.detail==='string'?reply.detail:'无法处理问题，请检查输入。')
    list.push({user:question,reply});draft='';connected=true
  }catch(e){connected=false;error=e.name==='TimeoutError'?'请求超时，请稍后重试。':e.message}
  finally{busy=false;render();if(s.chat&&pending===key())el('textarea').scrollIntoView({block:'nearest'})}
}
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-city]');if(!b||!db)return
  const k=b.dataset.go||'city:'+b.dataset.city
  if(k==='retry'){send();return}
  if(k.startsWith('prompt:')){if(!busy){draft=b.textContent;el('textarea').value=draft;el('textarea').focus()}return}
  if(k==='new'){if(busy)return;sessions.delete(key());draft='';error=''}
  if(k==='home')s.chat=false
  if(['chat','trip','analysis'].includes(k)||k.startsWith('poi:')){
    s.chat=true;s.mode=k==='analysis'||k.startsWith('poi:')?'analysis':'trip'
    s.topic=k.startsWith('poi:')?k.slice(4):''
  }
  if(k==='area'||k==='alert')s.demo=k==='alert'
  if(k==='reset'){s.city='全省';s.month=''}
  if(k.startsWith('city:'))s.city=k.slice(5)
  if(k.startsWith('issue:')){selectedIssue=k.slice(6);render();el('details.sheet').open=true;return}
  render()
  if(s.chat||k==='home')root.scrollIntoView({block:'start'})
})
root.addEventListener('change',e=>{
  if(e.target.dataset.field){s[e.target.dataset.field]=e.target.value;s.topic='';selectedIssue='';render()}
})
root.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA')draft=e.target.value})
root.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}})
root.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id!=='review'){send();return}
  const fields=new FormData(e.target),reason=fields.get('reason').trim()
  if(!reason){el('#saved').textContent='请填写复核说明。';return}
  const record={stage:fields.get('stage'),reason,date:new Date().toLocaleString('zh-CN')}
  try{localStorage.setItem(logKey(),JSON.stringify([...logs(),record]))}
  catch{el('#saved').textContent='当前浏览器无法保存，请检查存储权限。';return}
  render();el('#review').closest('details').open=true;el('#saved').textContent='记录已保存在本机。'
})
async function init(){
  main.innerHTML='<p class="pad">加载地区样本和预警记录…</p>'
  try{
    const r=await fetch('/api/platform/data',{cache:'no-store'})
    if(!r.ok)throw Error()
    db=await r.json()
    s.event=db.events[0]?.id||''
    render()
  }catch{
    main.innerHTML='<p class="pad">数据加载失败，请检查服务。 <button class="cta">重试</button></p>'
    main.querySelector('button').onclick=init
  }
}
init()
})()




'use strict';
const $=id=>document.getElementById(id), source=JSON.parse($('catalog').textContent);
const {domains:D,phases:P,roles:R,boundary,catalog_sha256:hash,demo,waves}=source;
const all=sel=>[...document.querySelectorAll(sel)], el=(tag,text,cls)=>{let n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
const fmt=n=>String(n).padStart(2,'0');
const dims=[20,25,10,20,10];
const encode=a=>'LS-'+String(a.reduce((n,k,i)=>n*dims[i]+k,0)).padStart(6,'0');
function decode(id){let n=Number(id.slice(3)),v=[];for(let s of [...dims].reverse()){v.unshift(n%s);n=Math.floor(n/s)}return v}
function card(id){
 const [d,o,p,t,r]=decode(id),domain=D[d].name,phase=P[p].name;
 const [object,focus,evidence]=D[d].objects[o],[task,action,deliverable]=P[p].tasks[t],[role,instruction,output]=R[r];
 return {id,domain,object,phase,task,role,focus,evidence,action,deliverable,instruction,output,guard:boundary,catalog_sha256:hash,peers:R.map((_,i)=>encode([d,o,p,t,i])).filter(x=>x!==id)}
}
function team(id){const group=id.slice(0,-1);return group==='LS-20140'?waves:[R.slice(0,8).map((_,i)=>group+i),[group+'8'],[group+'9']]}
function show(page){all('main section').forEach(s=>s.hidden=s.id!==page);all('[data-page]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.page===page));window.scrollTo(0,0)}
all('[data-page]').forEach(n=>n.onclick=()=>show(n.dataset.page));
$('rev').textContent='v'+source.version+'   /   SHA-256   '+hash.slice(0,12);
let timer;
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2600)}
function save(name,data){const a=el('a','');const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));a.href=url;a.download=name+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),6000)}
const selectors=['domain','object','phase','task','role'];let current;
function choose(id){
 const v=decode(id);
 const options=[D.map(d=>d.name),D[v[0]].objects.map(o=>o[0]),P.map(p=>p.name),P[v[2]].tasks.map(t=>t[0]),R.map(r=>r[0])];
 selectors.forEach((s,i)=>{const node=$(s);node.replaceChildren(...options[i].map((n,j)=>new Option(fmt(j+1)+'  '+n,j)));node.value=v[i]});
 current=card(id);const c=current;
 $('aid').textContent=id;$('cTitle').textContent=c.object+' · '+c.role;$('sub').textContent=c.domain+'  /  '+c.phase+'  /  '+c.task;$('raw').hidden=true;
 $('info').replaceChildren(...[['核查重点',c.focus],['建议证据',c.evidence],['审查任务',c.action],['岗位指令',c.instruction],['应交付',c.output+'，用于形成'+c.deliverable],['权限','只读建议。缺证或不适用时说明原因，交由工程师决定。']].map(([a,b])=>{const n=el('div','','line');n.append(el('span',a),el('span',b));return n}));
 $('siblings').replaceChildren(...c.peers.map(k=>{const item=card(k),b=el('button',item.role);b.title=item.id;b.onclick=()=>choose(k);return b}));
 $('range').textContent=c.object+'　  '+encode([v[0],v[1],0,0,0])+' — '+encode([v[0],v[1],9,19,9]);
}
function go(id){$('query').value='';$('searchResult').replaceChildren();choose(id);show('book')}
selectors.forEach((s,i)=>$(s).onchange=()=>{let a=selectors.map(n=>Number($(n).value));if(i===0||i===2)a[i+1]=0;choose(encode(a));$('searchResult').replaceChildren()});
function find(){
 const q=$('query').value.trim().toLowerCase(), box=$('searchResult');box.replaceChildren();
 if(!q)return;
 if(/^(ls-)?[0-9]{6}$/.test(q)){go('LS-'+q.slice(-6));return}
 let n=0;const add=(text,key)=>{if(++n<=30){const b=el('button',text);b.onclick=()=>go(key);box.append(b)}};
 const [d,o,p,t,r]=decode(current.id);
 D.forEach((x,i)=>x.objects.forEach(([k,a,b],j)=>{if([k,x.name,a,b].join(' ').toLowerCase().includes(q))add(x.name+' / '+k,encode([i,j,p,t,r]))}));
 P.forEach((x,i)=>x.tasks.forEach(([k,a,b],j)=>{if([k,x.name,a,b].join(' ').toLowerCase().includes(q))add(x.name+' / '+k,encode([d,o,i,j,r]))}));
 R.forEach(([name],i)=>{if(name.includes(q))add('职责 / '+name,encode([d,o,p,t,i]))});
 if(!n)box.append(el('p','没有匹配结果。请查找对象、任务或 LS- 加六位数字。','note'));
 if(n>30)box.prepend(el('p','匹配到 '+n+' 项，显示前 30 项。可缩小搜索范围。','note'));
}
$('find').onclick=find;$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)find()};$('query').oninput=()=>{if(!$('query').value)$('searchResult').replaceChildren()};
$('jump').onclick=()=>go('LS-750810');
$('saveCard').onclick=()=>save(current.id,current);
$('saveTeam').onclick=()=>save(current.id+'-team',team(current.id).map(w=>w.map(card)));
$('copy').onclick=async()=>{const c=current,s=[c.id+'　'+c.domain+' / '+c.object+' / '+c.phase+' / '+c.task+' / '+c.role,'核查'+c.focus+'。优先查阅'+c.evidence+'。',c.action+'。',c.instruction,'提交'+c.output+'，用于形成'+c.deliverable+'。',boundary].join('\n');
 try{await navigator.clipboard.writeText(s);toast('已复制岗位指令')}catch{$('raw').hidden=false;$('raw').value=s;$('raw').focus();$('raw').select();toast('请复制下方已选文字')}};
choose('LS-201400');
let stage=0, isMissing=false, data;
const [rule,base,trial]=demo.evidence, inputs=[];
for(const [i,p] of base.points.entries()){
 const tr=el('tr',''),out=el('td','');
 tr.append(el('td',p.pair),el('td',p.x+' / '+p.y));
 const pair=['x','y'].map(axis=>{const td=el('td',''),inp=el('input','');Object.assign(inp,{type:'number',min:'-1000',max:'1000',step:'0.001',required:true,placeholder:'—'});inp.setAttribute('aria-label',p.pair+' 试验 '+axis.toUpperCase());inp.oninput=update;td.append(inp);tr.append(td);return inp});
 inputs.push({pair,out,tr});tr.append(out);$('rows').append(tr)
}
const nn=n=>Number(n.toFixed(3)).toString();
function graph(pts,limit){
 const scale=110/Math.max(1,...pts.map(p=>p.dist),limit||0),cx=245,cy=135;
 let s='<defs><pattern id="g" x="5" y="15" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" fill="none" stroke="#345070" stroke-width="0.75"/></pattern><marker id="tip" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5" fill="#829ebf"/></marker></defs><rect width="490" height="270" fill="url(#g)"/><g font-size="11" font-family="Menlo,monospace" fill="#b2c7e0">';
 s+='<path d="M22 135H466 M245 262V9" stroke="#829ebf" fill="none" marker-end="url(#tip)"/><text x="470" y="128">ΔX</text><text x="254" y="15">ΔY</text>';
 if(limit!==null)s+='<circle cx="245" cy="135" r="'+limit*scale+'" stroke="#98c4ff" stroke-width="1.4" stroke-dasharray="5 5" fill="#3b83de" fill-opacity=".11"/>';
 const step=Math.max(.001,Number((52/scale).toPrecision(1)));
 for(let k=-6;k<=6;k++)if(k&&Math.abs(k*step*scale)<207){const u=cx+k*step*scale;s+='<path d="M'+u+' 132v6" stroke="#a2bada"/><text x="'+u+'" y="151" text-anchor="middle">'+nn(k*step)+'</text>'}
 s+='<circle cx="245" cy="135" r="2" fill="#fff"/>';
 for(let k of [-3,-2,-1,1,2,3])if(Math.abs(k*step*scale)<108){const v=cy-k*step*scale;s+='<path d="M242 '+v+'h6" stroke="#a2bada"/><text x="237" y="'+(v+4)+'" text-anchor="end">'+nn(k*step)+'</text>'}
 const used=[];
 for(let p of pts){
  let x=cx+p.dx*scale,y=cy-p.dy*scale,color=limit===null?'#bbcbdb':p.hot?'#ff9a66':'#54e2cf';
  let lx=x+9,ly=y-7;if(p.dx<=0&&Math.abs(p.dx*scale)<12){lx=x-55;ly=y-8}
  for(let j of [0,17,-17,34,-34,51,-51,68,-68]){
   const cand=ly+j;
   if(cand>=14 && cand<=262 && !used.some(([a,b])=>Math.abs(lx-a)<39&&Math.abs(cand-b)<16)){ly=cand;break}
  }
  used.push([lx,ly]);
  s+='<path d="M245 135 L'+x+' '+y+'" stroke="'+color+'" opacity=".65" stroke-width="1.8"/><circle cx="'+x+'" cy="'+y+'" r="8" fill="'+color+'" opacity=".16"/><circle cx="'+x+'" cy="'+y+'" r="4.5" stroke="#0e2648" stroke-width="1.6" fill="'+color+'"/><text x="'+lx+'" y="'+ly+'" fill="'+color+'" font-size="12.5" stroke="#0e2648" stroke-width="3.2" paint-order="stroke" font-weight="600">'+p.pair+'</text>'
 }
 $('graph').innerHTML=s+'</g>';
}
function stageList(){
 const miss=data.gaps.length>0;
 $('steps').hidden=miss;$('reviewTitle').textContent=miss?'暂停分派 · 需要补证':'会审分工 · 14 个岗位';
 all('[data-step]').forEach(n=>n.classList.toggle('sel',Number(n.dataset.step)===stage));
 $('step').textContent=miss?'缺失项已列在上方。请证据负责人补齐原始记录后再核算。':['8 个本组岗位与 4 个跨域岗位。点击查看相应的审查任务书。','复核员要检查测点配对、样本量和量测误差是否足以支持首轮说法。','汇总岗保留未决分歧，最终由计量负责人和整机总师核实签字。'][stage];
 $('squad').replaceChildren(...(miss?[]:waves[stage].map(id=>{const a=card(id),n=el('button','');n.append(el('code',a.id),el('span',a.object+' · '+a.role),el('small',a.output+' ↗'));n.onclick=()=>go(id);return n})));
}
function update(){
 const limit=$('limit').validity.valid?Number($('limit').value):null,pts=[],gaps=[];
 if(limit===null)gaps.push('上限');const milli=n=>Math.round(n*1000);
 inputs.forEach(({pair,out,tr},i)=>{
  const a=base.points[i],valid=pair.every(v=>v.validity.valid);
  if(!valid){gaps.push(a.pair);out.textContent='—';tr.classList.remove('hot');return}
  const [x,y]=pair.map(q=>Number(q.value)),u=milli(x)-milli(a.x),v=milli(y)-milli(a.y);
  const dist=Math.hypot(u,v)/1000,hot=limit!==null&&(u*u+v*v>milli(limit)**2);
  pts.push({pair:a.pair,x,y,dx:u/1000,dy:v/1000,dist,hot});
  out.textContent=nn(dist);tr.classList.toggle('hot',hot);
 });
 isMissing=gaps.length>0;
 $('full').classList.toggle('sel',!isMissing);$('lack').classList.toggle('sel',isMissing);
 const peak=pts.reduce((m,x)=>!m||x.dist>m.dist?x:m,null),count=pts.filter(q=>q.hot).length;
 const avg=pts.reduce((s,x)=>s+x.dist,0)/pts.length;
 data={limit,pts,gaps};graph(pts,limit);
 $('stats').innerHTML=[['最大差值',peak?nn(peak.dist):'—','nm'],['平均差值',pts.length?nn(avg):'—','nm'],['超限测点',count,'/ 4']].map(([k,n,u])=>'<div><small>'+k+'</small><strong>'+(isMissing?'—':n+' <i>'+u+'</i>')+'</strong></div>').join('');
 const msg=isMissing?'缺失或无效的记录包括 '+gaps.join('、')+'。暂停汇总，请核对原始记录。':count?'最大差值出现在 '+peak.pair+'，为 '+nn(peak.dist)+' nm。请先核对配对关系和量测不确定度，暂不能判断根因。':'4 对读数都在示例上限内。请工程师核对原始记录和样本代表性，不能据此放行。';
 $('result').className='outcome'+(isMissing||count?' alert':'');$('result').replaceChildren(el('strong',isMissing?'补证':count?'异常待复核':'待人工复核'),el('div',msg));stageList();
}
function restore(missing){
 inputs.forEach(({pair},i)=>pair.forEach((v,j)=>v.value=missing&&i===3?'':trial.points[i][j?'y':'x']));
 $('limit').value=rule.limit;stage=0;update()
}
$('full').onclick=$('reset').onclick=()=>restore(false);$('lack').onclick=()=>restore(true);
$('limit').oninput=update;all('[data-step]').forEach(n=>n.onclick=()=>{stage=Number(n.dataset.step);stageList()});
$('saveCase').onclick=()=>{
 if(data.limit===null||inputs.some(({pair})=>pair.some(n=>n.validity.badInput||n.value!==''&&!n.validity.valid)||pair.filter(n=>n.value==='').length===1)){toast('请修正上限或不完整的测点，缺证时整对留空');return}
 const c=JSON.parse(JSON.stringify(demo));c.evidence[0].limit=data.limit;c.evidence[2].points=data.pts.map(({pair,x,y})=>({pair,x,y}));
 c.title='同批次套刻差异复核（交互合成示例）';c.evidence.forEach(e=>e.revision='UI-DEMO');save('overlay-demo',c)
};
restore(false)
const route=source.route.map(([id,owner,scope,hold,deliverable])=>({id,owner,scope,hold,deliverable,lead:card(id),waves:team(id)}));
function openRoad(i){
 const {id,owner,scope,hold,deliverable,lead:a,waves:w}=route[i];
 $('roadlist').replaceChildren(...route.map(({lead},j)=>{
  const b=el('button','',''+(i===j?'sel':''));b.append(el('span',fmt(j+1),'mono'),el('strong',lead.phase),el('small',lead.object));b.onclick=()=>openRoad(j);b.setAttribute('aria-pressed',i===j);return b
 }));
 $('roadheader').replaceChildren(el('div',fmt(i+1)+' / 10　'+id,'mono'),el('h2',a.phase+' · '+a.task),el('p',a.domain+' / '+a.object+' / '+w.flat().length+' 个岗位'));
 $('roadinfo').replaceChildren(...[['责任岗位',owner],['工作内容',scope],['所需证据',a.evidence],['复核条件',hold],['交付记录',deliverable]].map(([k,v])=>{const n=el('div','','line');n.append(el('span',k),el('span',v));return n}));
 $('roadgo').onclick=()=>go(id);$('roadteam').onclick=()=>save(id+'-briefs',w.map(g=>g.map(card)));
 $('roadnext').textContent=i===9?'回到第一阶段':'下一阶段 →';$('roadnext').onclick=()=>openRoad((i+1)%10)
}
openRoad(0);$('saveRoad').onclick=()=>save('pilot-reviews',route);


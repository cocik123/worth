// 노션 강의 원고를 앱 자료(data.js, img/)로 바꾼다: node build.js
// 새 강이 생기면 이것만 다시 돌리면 된다. 판 번호(?v=, 캐시 이름)는 내용에서 계산하므로 손으로 올리지 않는다.
const fs=require('fs'),P=require('path'),crypto=require('crypto');
const at=(...p)=>P.join(__dirname,...p),rd=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'').replace(/^\uFEFF/,'');
const SPRINT=at('../../Gmail/SundaySprint'),RE=P.join(SPRINT,'runs/interactive/real-estate-01'),ST=P.join(SPRINT,'stocks');
const two=n=>String(n).padStart(2,'0'),hex=u=>(u.match(/[0-9a-f]{32}/)||[])[0];
const stop=m=>{console.error('멈춤: '+m);process.exit(1)};

// 0. 주식 7강부터는 그림을 PC에 두지 않고 노션에 바로 올린다. 그 강을 만든 세션 기록에 남은 SVG를 src/svg/NN에 꺼내 둔다.
// 도중에 끊겨 세션 여러 개로 만든 강도 있어서, 같은 폴더의 기록을 오래된 것부터 모두 읽는다.
// 원고 폴더의 svg에는 옛 초안이 같은 이름으로 섞여 있을 수 있어서(7강) 꺼내 둔 것을 먼저 쓴다
const svgDir=(nn,d)=>{const own=P.join(d,'svg'),keep=at('src/svg',nn);if(fs.existsSync(keep))return keep;if(fs.existsSync(own))return own;
 const root=P.join(require('os').homedir(),'.claude/projects'),id=JSON.parse(rd(P.join(d,'_result.json'))).session_id,dir=fs.readdirSync(root).map(p=>P.join(root,p)).find(p=>fs.existsSync(P.join(p,id+'.jsonl')));
 if(!dir)stop(`주식 ${nn}강 그림 원본이 없음`);const got={},logs=fs.readdirSync(dir).filter(n=>n.endsWith('.jsonl')).map(n=>P.join(dir,n)).sort((a,b)=>fs.statSync(a).mtimeMs-fs.statSync(b).mtimeMs);
 for(const l of logs.flatMap(f=>rd(f).split('\n'))){let j;try{j=JSON.parse(l)}catch{continue}
  for(const c of Array.isArray(j.message?.content)?j.message.content:[])if(c.type=='tool_use'&&/create-attachment$/.test(c.name)&&/^[\w.-]+\.svg$/.test(c.input?.filename||'')&&c.input.content)got[c.input.filename]=c.input.content}
 if(!Object.keys(got).length)stop(`주식 ${nn}강 기록에 그림이 없음`);
 fs.mkdirSync(keep,{recursive:true});for(const n in got)fs.writeFileSync(P.join(keep,n),got[n]);return keep};

// 1. 목차: 강 번호, 제목, 핵심 질문, 노션 주소, 부 이름
const hub=f=>{const o={part:{},row:{}};let part='';for(const l of rd(at('src',f)).split('\n')){const c=l.split('|').map(t=>t.trim());if(c.length<5)continue;
 const p=c[2].match(/^<b>\d+부 · (.*)<\/b>$/);if(p){part=p[1];continue}if(!/^\d+$/.test(c[1]))continue;
 const m=c[2].match(/^\[(.*)\]\((.*)\)$/);o.row[+c[1]]={ti:m?m[1]:c[2],u:m?m[2]:'',z:c[3],part}}return o};
const HR=hub('hub-r.md'),HS=hub('hub-s.md'),src=[];
for(const no in HR.row){const own=at('src',`r${two(no)}.md`),f=fs.existsSync(own)?own:P.join(RE,'lessons',two(no)+'.md');if(fs.existsSync(f))src.push({id:'r'+no,su:'r',no:+no,f,...HR.row[no]})}
src.push({id:'smap',su:'s',no:0,f:at('src/s-map.md'),ti:'주가가 오르는 이유, 내리는 이유',z:'뉴스를 보다가 막힐 때 찾아봐요.',u:'https://app.notion.com/p/443f7fd0e09b8161b30cf655e2fc16d5',part:'찾아보는 지도'});
src.push({id:'smasters',su:'s',no:0,f:at('src/s-masters.md'),ti:'대가들의 투자법',z:'누가 무엇을 사고 언제 파는지 견줘요.',u:'https://app.notion.com/p/443f7fd0e09b812d9ca5d8857eb73bea',part:'찾아보는 지도'});
for(const no in HS.row){const own=at('src',`s${two(no)}.md`),d=P.join(ST,'bulk',two(no)),r={id:'s'+no,su:'s',no:+no,...HS.row[no]};
 if(fs.existsSync(own))src.push({...r,f:own});
 // page_url.txt는 강을 끝까지 만든 뒤에 생긴다. 만드는 중인 강은 넣지 않는다
 else if(fs.existsSync(P.join(d,'page_url.txt'))&&fs.existsSync(P.join(d,'lesson.md')))src.push({...r,u:rd(P.join(d,'page_url.txt')).trim(),f:P.join(d,'lesson.md'),svg:svgDir(two(no),d)})}
const byUrl=Object.fromEntries(src.map(x=>[hex(x.u),x.id]));

// 2. 그림: 노션에 올린 이름을 PC의 원본 파일로 되돌린다
const up=Object.fromEntries(Object.entries(JSON.parse(rd(P.join(RE,'up.json')))).map(([k,v])=>[v,k])),R2=['re02-time.svg','re02-permit.svg','re02-2026.svg'];
// 주식 원고의 그림 주소에는 파일 이름이 없고, 파일 번호가 본문 순서와 다를 때도 있다. 설명글의 낱말과 숫자가 그림 속 글자와 많이 겹치는 것끼리 짝짓는다
const words=t=>new Set(t.replace(/<[^>]*>/g,' ').replace(/(\d),(?=\d)/g,'$1').match(/\d+(?:\.\d+)?|[\p{L}]{2,}/gu)||[]);
const match=x=>{const all=fs.readdirSync(x.svg).filter(n=>n.endsWith('.svg')),fs_=all.filter(n=>!all.includes(n.replace('.svg','-fix.svg'))),im=[...tidy(rd(x.f)).matchAll(/^!\[(.*?)\]\((.*)\)$/gm)],o={},sc=[];
 for(const[,alt,u]of im){const n=P.basename(u);if(fs_.includes(n)){o[u]=n;continue}const a=[...words(alt)];for(const f of fs_){const w=[...words(rd(P.join(x.svg,f)))];sc.push([a.filter(t=>w.some(v=>v==t||/\p{L}/u.test(t)&&(v.startsWith(t)||t.startsWith(v)))).length/a.length,u,f])}}
 for(const[s,u,f]of sc.sort((a,b)=>b[0]-a[0]))if(s>=.3&&!o[u]&&!Object.values(o).includes(f)){o[u]=f;const r=sc.filter(c=>c[1]==u&&c[2]!=f&&c[0]>=s-.1);if(r.length)console.log(`${x.id}: 그림 짝을 눈으로 확인 ${f} ${s.toFixed(2)} / ${r.map(c=>c[2]+' '+c[0].toFixed(2))}`)}
 return o};
const pics=new Set();
const pic=(x,url,i)=>{let f;const n=(url.match(/[?&]name=([\w.-]+)/)||[])[1];
 if(n&&x.svg&&fs.existsSync(P.join(x.svg,n)))f=P.join(x.svg,n);
 else if(n)f=P.join(n.startsWith('re')?RE:P.join(ST,'img'),n);
 else if(x.su=='r')f=P.join(RE,up[url]||(x.no==2&&R2[i])||stop(`${x.id} 그림 ${i+1}의 원본을 모름`));
 else f=P.join(x.svg,(x.pair??=match(x))[url]||stop(`${x.id} 그림 ${i+1}의 짝을 찾지 못함`));
 if(!fs.existsSync(f))stop('파일 없음 '+f);const name=P.basename(f);fs.copyFileSync(f,at('img',name));pics.add(name);return name};

// 3. 글: 노션 마크다운 → HTML. 아는 꼴만 바꾸고 나머지 꺾쇠는 글자로 둔다
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const link=(t,u)=>{const id=byUrl[hex(u)];return id?`<a href="#" data-les="${id}">${t}</a>`:/^https?:/.test(u)?`<a href="${u}" target="_blank" rel="noopener">${t}</a>`:t};
// 부동산 용어 풀이. 배우기 전(또는 잊은 뒤)에 만나도 막히지 않게, 강마다 처음 나온 자리에 밑줄을 긋고 누르면 뜻을 보여 준다
const TM=rd(at('src/terms-r.md')).split('\n').slice(1).filter(l=>l.includes('|')).map(l=>l.split('|').map(t=>t.trim())),TI=Object.fromEntries(TM.map((t,i)=>[t[0],i]));
const TX=new RegExp('(?<![\\p{L}\\d])('+TM.map(t=>t[0]).sort((a,b)=>b.length-a.length).join('|')+')(?!\\p{Script=Han})','gu');
const terms=(x,secs)=>{const seen=new Set();for(const s of secs){let skip=0;s[2]=s[2].split(/(<[^>]*>)/).map(p=>{
 if(p[0]=='<'){const m=p.match(/^<(\/?)(h[23]|a|summary|pre|th|label|figure|button|code)\b/);if(m)skip+=m[1]?-1:1;return p}
 return skip?p:p.replace(TX,w=>{const i=TI[w];if(seen.has(w)||+TM[i][1]==x.no)return w;seen.add(w);return`<a href="#" class="tm" data-tm="${i}">${w}</a>`})}).join('')}};
// 문단 앞머리에 묻힌 굵은 소제목을 진짜 소제목으로 꺼낸다. "~예요."로 끝나는 굵은 글은 강조이므로 그대로 둔다
const TRUE={'맞은 때':'원리대로 된 때','맞지 않은 때':'원리와 달랐던 때'};
const lead=s=>{const m=s.match(/^<b>([^<]{2,45})<\/b>(?:\s+(.*))?$/);if(!m||!m[2]&&/=|\?$/.test(m[1]))return;const t=m[1];
 if(!/^(\d+\.|[①-⑩]|첫째|둘째|셋째|맞은 때|맞지 않은 때)/.test(t)&&/[요다까]\s*[.?!]$/.test(t)||m[2]&&/^[^\s(「"]/.test(m[2])==false&&!/^[("「]/.test(m[2]))return;
 return[t.replace(/^(맞은 때|맞지 않은 때)/,w=>TRUE[w]).replace(/\.$/,''),m[2]||'']};
const inl=t=>esc(t).replace(/&lt;mention-page url=&quot;([^&]*)&quot;&gt;(.*?)&lt;\/mention-page&gt;/g,(_,u,s)=>link(s,u)).replace(/&lt;mention-page url=&quot;(.*?)&quot; ?\/&gt;/g,(_,u)=>link(src.find(x=>x.id==byUrl[hex(u)])?.ti||'노션 페이지',u)).replace(/&lt;mention url=&quot;(.*?)&quot;&gt;(.*?)&lt;\/mention&gt;/g,(_,u,s)=>link(s,u)).replace(/&lt;(\/?[bi])&gt;/g,'<$1>').replace(/&lt;br ?\/?&gt;/g,'<br>')
 .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)/g,(_,s,u)=>link(s,u)).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\\([~*_$\[\]<>|\\])/g,'$1');
const tidy=t=>t.replace(/<table-of-contents ?\/>/g,'').replace(/^\t+/gm,'')
 .replace(/^\[그림 (s\d\d-[\w-]+\.svg): (.*)\]$/gm,'![$2]($1)') // 그림 자리를 글로만 적어 둔 원고(주식 20·22강)
 .replace(/^!\[(그림 \d+)(?: \(s\d\d-[\w-]+\.svg\): |: s\d\d-[\w-]+\.svg — )/gm,'![$1. ') // 설명에 섞인 파일 이름(21·35강)
 .replace(/<image source="([^"]+)">\n([\s\S]*?)\n<\/image>/g,(_,u,c)=>`![${c.replace(/\n/g,' ')}](${u})`)
 .replace(/^- (질문 .*)\n  - (.*)$/gm,'<toggle>\n$1\n\n$2\n</toggle>')
 .replace(/(?:^>.*\n?)+/gm,b=>{const s=b.replace(/^> ?/gm,'').trim(),m=s.match(/^(🎯|📜|🔁|💬|⚠️|🔄)\s*/u);return`<callout icon="${m?m[1]:''}">\n${s.slice(m?m[0].length:0)}\n</callout>\n`});
// 주식 원고는 한 문단이 길게는 900자가 넘는다. 폰에서 숨 쉴 곳이 생기게 문장 끝에서만 나눈다. 괄호나 굵은 글씨 안에서는 나누지 않는다
const TURN=/^(<b>|\*\*)?(그런데|그래서|그러면|하지만|반대로|거꾸로|다만|첫째|둘째|셋째|넷째|이제|예를 들어|대신|한편|또 |정리하면|마지막으로|이번에는)/;
const plain=s=>s.replace(/<[^>]*>|\*\*|\]\([^)]*\)/g,'');
const even=s=>{const c=e=>(s.match(e)||[]).length;return c(/\(/g)==c(/\)/g)&&c(/「/g)==c(/」/g)&&c(/“/g)==c(/”/g)&&c(/"/g)%2==0&&c(/\*\*/g)%2==0&&c(/<b>/g)==c(/<\/b>/g)&&c(/<i>/g)==c(/<\/i>/g)};
const split=s=>{if(plain(s).length<=230)return[s];const out=[];let cur='';const a=s.split(/(?<=[요다]\.|요\?|요\.\))\s+/);
 a.forEach((t,i)=>{const n=plain(cur).length,left=plain(a.slice(i).join(' ')).length;if(cur&&even(cur)&&left>50&&(n>=170||n>=90&&TURN.test(t))){out.push(cur);cur=t}else cur+=(cur?' ':'')+t});
 out.push(cur);return out};
// 주식 원고에서 "왜 …일까요?"처럼 굵게 시작하는 문단은 소제목과 본문으로 나눈다
const ask=s=>{const m=s.match(/^(?:<b>([^<]{4,70}[.?])<\/b>|\*\*([^*]{4,70}[.?])\*\*)\s+(.{40,})$/);return m&&[(m[1]||m[2]).replace(/\.$/,''),m[3]]};
const dots=(s,f)=>{const a=s.split(/<br ?\/?>/);if(a.filter(t=>/^\s*· /.test(t)).length<2)return;let h='',li=[];const end=()=>{if(li.length)h+=`<ul>${li.map(t=>`<li>${f(t)}</li>`).join('')}</ul>`;li=[]};
 for(const t of a){if(/^\s*· /.test(t))li.push(t.replace(/^\s*· /,''));else{end();if(t.trim())h+=`<p>${f(t.trim())}</p>`}}end();return h};
const blocks=(x,t,n)=>{const L=t.split('\n'),out=[];let i=0;const until=e=>{const a=[];i++;while(i<L.length&&L[i].trim()!=e)a.push(L[i++]);i++;return a.join('\n')};
 while(i<L.length){const l=L[i],s=l.trim();let m;
  if(!s||s=='---'){i++;continue}
  if(s=='<toggle>'){const b=until('</toggle>').trim(),k=b.search(/\n|<br ?\/?>/);out.push(`<details><summary>${inl((k<0?b:b.slice(0,k)).replace(x.su=='r'?/^질문 \d+ · /:'',''))}</summary>${k<0?'':blocks(x,b.slice(k).replace(/^(\n|<br ?\/?>)/,''),n)}</details>`);continue}
  if(x.su=='r'&&s.startsWith('<callout icon="📜"')){const t=until('</callout>').trim().replace(/^<b>법으로 보면[^\n]*\n*/,'');out.push(`<details class="law"><summary>법으로 보면</summary>${blocks({...x,box:1},t,n)}</details>`);continue}
  if(x.su=='s'&&s.startsWith('<callout icon="📜"')){let t=until('</callout>').trim();const m=t.match(/^(?:<b>([^<]+)<\/b>|\*\*([^*]+)\*\*)\s*(?:<br ?\/?>|\n|$)/);if(m)t=t.slice(m[0].length);
   out.push(`<details class="law"><summary>${inl(m?(m[1]||m[2]).replace(/ — \d+단계 \((.*)\)$/,': $1').replace(/ — [\d·]+단계$/,''):'법과 규정으로 보면')}</summary>${blocks({...x,box:1},t,n)}</details>`);continue}
  if(m=s.match(/^<callout icon="(.*?)"/)){const c={'🎯':'key','📜':'law','🔁':'key'}[m[1]]||'';out.push(`<div class="box ${c}">${blocks({...x,box:1},until('</callout>'),n)}</div>`);continue}
  if(s.startsWith('```')){const b=until('```');out.push(`<pre>${esc(b)}</pre>`);continue}
  if(m=s.match(/^!\[(.*?)\]\((.*)\)$/)){const f=pic(x,m[2],n.i++);let cap='';let j=i+1;while(j<L.length&&!L[j].trim())j++;const c=(L[j]||'').trim().match(/^(?:<i>(.*)<\/i>|\*([^*].*)\*)$/);if(c){cap=c[1]||c[2];i=j}i++;
   const r=x.su=='r',note=r?m[1].replace(/^직접 그린 그림\.? ?/,'').replace(/^(?!.*(자료|만든 예|가정|어림|이론|모의|추정|한도|세법|지방세법)).*$/,''):cap?'':m[1];cap=cap.replace(/^이 그림에서 볼 것: /,'<b>볼 곳:</b> ');
   out.push(`<figure><button data-pic="${f}" aria-label="그림 크게 보기"><img src="img/${f}" alt="${inl(m[1])}" loading="lazy"></button><figcaption>${cap?inl(cap):''}${note?`<small>${inl(note)}</small>`:''}</figcaption></figure>`);continue}
  if(s[0]=='|'){const r=[];while(i<L.length&&L[i].trim()[0]=='|')r.push(L[i++].trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>inl(c.trim())));
   const nc=r[0].length,mx=Math.max(...r.slice(2).flat().map(c=>c.replace(/<[^>]*>/g,'').length));
   if(x.su=='r'&&nc>4&&mx>9){out.push(`<div class="cards">${r.slice(2).map(a=>`<div><b>${a[0].replace(/<\/?b>/g,'')}</b><dl>${a.slice(1).map((c,j)=>c?`<dt>${r[0][j+1]}</dt><dd>${c}</dd>`:'').join('')}</dl></div>`).join('')}</div>`);continue}
   out.push(`<div class="tw${x.su=='r'&&nc>4?' tight':''}"><table><tr>${r[0].map(c=>`<th>${c}</th>`).join('')}</tr>${r.slice(2).map(a=>`<tr>${a.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`);continue}
  if(m=s.match(/^(#{3,4}) (.*)/)){out.push(`<h3>${inl(m[2])}</h3>`);i++;continue}
  if(/^- \[[ x]\] /.test(s)){const a=[];while(i<L.length&&/^- \[[ x]\] /.test(L[i].trim()))a.push(L[i++].trim().slice(6));out.push(`<div class="todo">${a.map(c=>`<label><input type="checkbox" data-chk="${esc(c)}"><span>${inl(c)}</span></label>`).join('')}</div>`);continue}
  if(m=s.match(/^(-|\d+\.) /)){const ol=m[1]!='-',re=ol?/^\d+\. /:/^- /,a=[];while(i<L.length&&re.test(L[i].trim())&&!/^- \[[ x]\]/.test(L[i].trim()))a.push(L[i++].trim().replace(re,''));out.push(ol?`<ol start="${parseInt(m[1])}">${a.map(c=>`<li>${inl(c)}</li>`).join('')}</ol>`:`<ul>${a.map(c=>`<li>${inl(c)}</li>`).join('')}</ul>`);continue}
  if(x.su=='r'&&!x.box&&(m=lead(s))){out.push(`<h3>${inl(m[0])}</h3>${m[1]?`<p>${inl(m[1])}</p>`:''}`);i++;continue}
  if(x.su=='s'){const d=dots(s,inl);if(d){out.push(d);i++;continue}
   // 답과 문제의 ①②③은 한 줄에 붙어 있어도 하나씩 떼어 놓는다
   if(/^① .* ② /s.test(s.replace(/<br ?\/?>/g,' '))){for(const p of s.split(/\s*<br ?\/?>\s*|\s+(?=[②-⑩] )/))if(p.trim())for(const t of split(p.trim()))out.push(`<p>${inl(t)}</p>`);i++;continue}
   const a=!x.box&&ask(s);if(a)out.push(`<h3>${inl(a[0])}</h3>`);if(!/<br/.test(s)){for(const t of split(a?a[1]:s))out.push(`<p>${inl(t)}</p>`);i++;continue}}
  out.push(`<p>${inl(s)}</p>`);i++}
 return out.join('\n')};

// 4. 한 강을 갈피로 나눈다. 한 화면에 한 단계만 보여 스크롤을 줄인다
const lesson=x=>{let t=tidy(rd(x.f)).replace(/^# .*\n/,'').replace(/^(Notion|아이콘): .*\n/gm,''),wrote='',warn='';const n={i:0},sec=[],q=[],R=x.su=='r';
 // 주식 원고의 첫 절 앞에는 노션 주소, 아이콘, 그림 목록 같은 메모만 있다
 if(x.svg)t=t.replace(/^[\s\S]*?(?=^## )/m,'');
 // 부동산: 쓴 날은 출처 안으로 옮기고, 그 강에만 있는 주의만 핵심 끝에 남긴다. 화면 위 질문은 '한 줄 답'과 짝이 맞는 핵심 질문으로 바꾼다
 if(R){t=t.replace(/^기준 날짜: ([^.\n]*)\.? ?(.*)\n/m,(_,d,w)=>{wrote=d;warn=/^금리와 규제는/.test(w)?'':w;return''}).replace(/^<b>핵심 질문<\/b>: (.*)\n+/m,(_,a)=>{x.z=a.replace(/<[^>]*>/g,'').trim();return''});if(!wrote)console.log(x.id+': 쓴 날을 찾지 못함')}
 let end='',step=0;const add=(l,h,b)=>{const s=sec.find(s=>s[0]==l);if(s)s[2]+=(h?`<h2>${inl(h)}</h2>`:'')+b;else sec.push([l,h?inl(h):'',b])};
 const raw=t.trimStart().split(/^## /m);add('핵심','',blocks(x,raw[0],n));
 for(const r of raw.slice(1)){const k=r.indexOf('\n'),h=r.slice(0,k).replace(/^[^\p{L}\d]+/u,'').trim();let b=r.slice(k+1),m;
  if(h=='Anki 카드'){for(const l of b.split('\n').slice(2)){const c=l.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(t=>t.trim());if(l.trim()[0]=='|'&&c.length==2&&!/^-+$/.test(c[0])&&c[0]!='앞면')q.push(c.map(inl))}
   end+=`<h2>${R?'답을 떠올려 보기':'가려 보기'}</h2>${q.map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')}`}
  else if(h=='출처'){const[a,next]=b.split(/^---$/m);end+=`<details class="src"><summary>출처</summary>${wrote?`<p>${wrote}에 쓴 강이에요. 금리와 세금, 규제는 그 뒤에 바뀌었을 수 있어요.</p>`:''}${blocks({...x,box:1},a,n)}</details>`;if(next)end+=`<div class="next">${blocks(x,next.replace(/ → (?=\[)[^\n]*/,''),n)}</div>`}
  else if(R&&/^기억 꺼내기/.test(h)){const i=b.indexOf('<callout icon="🎯"');add('핵심','',(i<0?'':blocks(x,b.slice(i),n))+`<h2>앞에서 배운 것 떠올리기</h2>`+blocks(x,i<0?b:b.slice(0,i),n))}
  else if(/^(기억 꺼내기|먼저 짐작)/.test(h))add('핵심','',`<h2>${inl(h)}</h2>`+blocks(x,b,n));
  else if(/^처음 나오는 용어/.test(h)){// 🎯 상자가 이 절 안에 들어 있는 원고가 있어서 용어만 접는다
   const i=b.indexOf('<callout'),w=i<0?b:b.slice(0,i);add('핵심','',`<details><summary>처음 나오는 용어</summary>${blocks(x,w,n)}</details>`+(i<0?'':blocks(x,b.slice(i),n)))}
  else if(m=h.match(/^\d+단계 · (.*)/)||h.match(/^\d+\. (.*)/))add(String(++step),m[1],blocks(x,b,n));
  else if(/^실제 사례/.test(h))add('사례',h,blocks(x,b,n));
  else if(/^이 방법이 안 통할 때/.test(h))add('한계',h,blocks(x,b,n));
  else if(/^집을 살 때/.test(h))add('쓰임',h,blocks(x,b,n));
  else if(/^직접 해 보기/.test(h))add('해 보기',h,blocks(x,b,n));
  else if(/^다시 한 번|^다른 (분야|페이지)와 연결/.test(h))end=(h[0]=='다'&&h[1]=='시'?blocks(x,b,n)+end:end+`<h2>${R?'함께 보면 좋은 강':h}</h2>`+blocks(x,b,n));
  else{console.log(`${x.id}: 처음 보는 절 "${h}"을 정리에 넣음`);end+=`<h2>${inl(h)}</h2>`+blocks(x,b,n)}}
 add('정리','',end);
 if(R){if(warn)sec[0][2]+=`<p class="warn">${inl(warn)}</p>`;terms(x,sec)}
 return{id:x.id,su:x.su,no:x.no,ti:x.ti,z:x.z,u:x.u,g:x.part,s:sec,q}};
fs.mkdirSync(at('img'),{recursive:true});
const L=src.map(lesson);
// 원본은 있는데 앱에 안 들어간 그림을 알린다. 원고의 그림 자리 모양이 바뀌면 조용히 빠지기 때문이다
for(const x of src)if(x.svg)for(const f of fs.readdirSync(x.svg))if(f.endsWith('.svg')&&!pics.has(f)&&!['-fix','-v2'].some(e=>pics.has(f.replace('.svg',e+'.svg'))))console.log(`${x.id}: 안 쓴 그림 ${f}`);
for(const f of fs.readdirSync(at('img')))if(!pics.has(f))fs.unlinkSync(at('img',f));
fs.writeFileSync(at('data.js'),'// build.js가 만든 파일이다. 직접 고치지 않는다.\nconst L='+JSON.stringify(L).replace(/<\/script/gi,'<\\/script')+';\nconst TM='+JSON.stringify(TM.map(t=>[t[0],+t[1],t[2]]))+';\n');

// 5. 판 번호. 화면, 자료, 그림 가운데 하나라도 바뀌면 달라져서 폰이 새것을 받는다
const h=crypto.createHash('sha1'),strip=t=>t.replace(/\?v=\w*/g,'?v=');h.update(strip(rd(at('index.html')))+rd(at('data.js')));for(const f of[...pics].sort())h.update(fs.readFileSync(at('img',f)));
const v=h.digest('hex').slice(0,8);
fs.writeFileSync(at('index.html'),rd(at('index.html')).replace(/\?v=\w*/g,'?v='+v));
fs.writeFileSync(at('sw.js'),rd(at('sw.js')).replace(/const N = ".*?"/,`const N = "${v}"`).replace(/const PICS = \[.*?\]/s,'const PICS = '+JSON.stringify([...pics].sort())));
console.log(`부동산 ${L.filter(x=>x.su=='r').length}편, 주식 ${L.filter(x=>x.su=='s').length}편, 그림 ${pics.size}장, 판 ${v}`);

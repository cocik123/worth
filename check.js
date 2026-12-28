// 자료 검사: node check.js
const fs=require('fs'),rd=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),[L,TM]=new Function(rd('data.js')+';return[L,TM]')();
let bad=0;const err=(w,m)=>{bad++;console.log(w,m)},ids=new Set(L.map(x=>x.id));if(ids.size!=L.length)err('전체','번호 중복');
for(const su of['r','s'])L.filter(x=>x.su==su&&x.no).forEach((x,i)=>{if(x.no!=i+1)err(x.id,'앞 강이 빠짐')});
for(const x of L){const h=x.s.map(s=>s[1]+s[2]).join('\n'),t=h.replace(/<pre>[\s\S]*?<\/pre>/g,'').replace(/<[^>]*>/g,'');
 if(!x.ti||!x.z||!x.g||!x.u)err(x.id,'빈칸');if(x.no&&x.q.length<3)err(x.id,'물음 '+x.q.length);
 if(!x.s[0][2].includes('box key'))err(x.id,'핵심 상자 없음');
 for(const s of x.s)if(s[2].replace(/<[^>]*>/g,'').trim().length<40)err(x.id,s[0]+' 갈피가 비었음');
 // 바뀌지 않고 남은 노션 문법
 for(const m of t.match(/&lt;\/?[a-z][^&]{0,20}|\*\*|\]\(|file-upload|notion-file|^\s*\|.*|^#+ .*/gm)||[])err(x.id,'남은 문법 '+m.slice(0,40));
 for(const[,f]of h.matchAll(/src="img\/(.*?)"/g))if(!fs.existsSync(__dirname+'/img/'+f)||!rd('sw.js').includes(`"${f}"`))err(x.id,'그림 '+f);
 for(const[,i]of h.matchAll(/data-les="(.*?)"/g))if(!ids.has(i))err(x.id,'없는 강 '+i);
 for(const[,i]of h.matchAll(/data-tm="(\d+)"/g))if(!TM[i]||!ids.has('r'+TM[i][1]))err(x.id,'없는 용어 '+i);
 for(const k of['details','div','table','figure','ul','ol','b','i','p'])if((h.match(new RegExp(`<${k}[ >]`,'g'))||[]).length!=(h.match(new RegExp(`</${k}>`,'g'))||[]).length)err(x.id,'짝이 안 맞는 '+k)}
{const n=rd('sw.js').match(/N = "(.*?)"/)[1];if(!n||!rd('index.html').includes('data.js?v='+n+'"'))err('sw.js','판 번호가 다름. node build.js를 돌린다')}
console.log(`${L.length}편, 갈피 ${L.reduce((a,x)=>a+x.s.length,0)}개, 물음 ${L.reduce((a,x)=>a+x.q.length,0)}개, 문제 ${bad}개`);process.exit(bad?1:0);

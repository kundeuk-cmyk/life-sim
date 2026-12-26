// node --expose-internals tests/questions.cjs (Node 24). 게임에는 파서 의존성이 없다.
const fs=require('node:fs'),path=require('node:path');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const root=path.resolve(__dirname,'..'),rows=[];
const ranks='사원 대리 과장 차장 리더 부장 상무 전무 부사장 사장 회장'.split(' ');
const jobs='경영전략 영업 인사 법무 재무·자금 대관 생산 기술연구 구매 홍보'.split(' ');
const bands={home0:'사원~대리',home1:'과장~차장',home2:'리더',home3:'임원 구형',ceo:'부사장·사장 구형',chair:'회장 구형',low:'작은 계열사',study:'해외유학',secretary:'비서실',overseas:'해외법인'};
for(const file of ['index.html','management.js']){
 const code=fs.readFileSync(path.join(root,file),'utf8');
 const scripts=file.endsWith('js')?[{code,offset:0}]:[...code.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>({code:m[1],offset:code.slice(0,m.index).split('\n').length-1}));
 for(const {code:src,offset} of scripts){
  const val=n=>n?.type==='Literal'?String(n.value):n?src.slice(n.start,n.end).replace(/\s+/g,' '):'';
  const get=(n,k)=>n.properties.find(p=>(p.key?.name||p.key?.value)===k)?.value;
  function visit(n,scope=[],owner=''){
   if(!n?.type)return;
   if(n.type==='FunctionDeclaration')scope=[n.id.name];
   if(n.type==='CallExpression'&&val(n.callee)==='Object.assign'&&val(n.arguments[0])==='REBUTTALS')scope=['REBUTTALS'];
   if(n.type==='VariableDeclarator')scope=[...scope,val(n.id)];
   if(n.type==='Property')scope=[...scope,val(n.key)];
   if(n.type==='CallExpression'&&val(n.callee).endsWith('.push'))scope=[...scope,val(n.callee).slice(0,-5)];
   if(n.type==='IfStatement')owner=val(n.test);
   const key=scope.join('/'),group=scope[0]||'공통',sub=scope.at(-1);
   let q='',choices='',lo,hi,job=scope.find(x=>jobs.includes(x))||'공통',band=bands[sub]||'',situation=owner;
   if(n.type==='ObjectExpression'){
    const text=get(n,'q'),c=get(n,'c');
    if(text&&c&&(!text.shorthand)&&!['q','ev.q','title+" · "+story'].includes(val(text))){
     q=val(text);choices=c.elements?.map(x=>val(x?.elements?.[0]||x)).join(' / ')||val(c);
     lo=get(n,'min')?.value;hi=get(n,'max')?.value;
    }
    if(group==='REBUTTALS'&&get(n,'scene')){
     q=val(get(n,'scene'));choices=val(get(n,'statements'));
     [lo,hi]=({credit:[0,3],audit:[1,10],exec:[3,8]})[sub]||[get(n,'rankMin')?.value,get(n,'rankMax')?.value];
     job=src.match(new RegExp('\\b'+sub+':\\[([^\\]]+)\\]'))?.[1]?.replaceAll('"','')||'공통';
    }
   }
   const a=n.elements;
   if(a&&a[0]?.type==='Literal'&&typeof a[0].value==='string'){
    if(group==='FIRST_WEEK'&&jobs.includes(sub)){q=val(a[0]);choices=a.slice(1).map(val).join(' / ');band='사원';situation='첫 출근'}
    if(group.startsWith('JOB_DILEMMAS')&&a[1]?.elements){q=val(a[0]);choices=a[1].elements.map(val).join(' / ');lo=a[2]?.value??2;hi=a[3]?.value??5}
    if(sub==='sectors'&&a.length===7){q=val(a[2]);choices=val(a[3])+' / '+val(a[4]);job=val(a[1]);band='상무~회장';situation='계열사 안건'}
   }
   if(a&&sub==='cases'&&a[0]?.type==='TemplateLiteral'&&a[1]?.elements){q=val(a[0]);choices=a[1].elements.map(val).join(' / ');band='부장';job='직무별 소재';situation='부·그룹 운영'}
   if(n.type==='CallExpression'&&val(n.callee)==='ask'){
    q=n.arguments.map(val).join(' · ');band='임원 경영';choices='해당 단계 add 참조';
   }
   if(a&&file==='management.js'&&scope.includes('mandates')&&a.length===5){q=val(a[0]);choices=val(a[1])+' / '+val(a[2])+' / 관련 조직과 예산 분담';band='상무~부사장';situation='직무 소관 안건'}
   if(a&&file==='management.js'&&a.length===7&&val(a[0])===''&&val(a[1])===''){q=val(a[2]);choices=val(a[3])+' / '+val(a[4]);band='임원';situation='인사 첫해 또는 후속 예산'}
   if(q&&!['rebuttalEvent','firstAssignment'].includes(group)&&!(group==='responsibilityEvent'&&n.type==='ObjectExpression')&&!(group==='genEvent'&&q==='text')){
    if(lo!=null||hi!=null)band=ranks[lo??0]+'~'+ranks[hi??10];
    if(!band)band=({delegateEvent:'대리',delegateEvalEvent:'리더 이상',salesChainEvent:'사원~과장',rankWorkEvent:'문항별',interactionEvent:'관계별',dynamicJobmove:'과장~부장',dynamicTransfer:'과장~부장'})[group]||'호출 조건 확인';
    if(group==='salesChainEvent')job='영업';
    if(group==='orgEvent')band=q.includes('보직 인사')?'부장':'사원~리더';
    if(group==='dynamicJobmove')band=q.includes('보직 제안')?'부장':'과장~리더';
    if(group==='rankWorkEvent')band=q.includes('임원')?'임원 구형':q.includes('과장·차장')?'과장~차장':'리더';
    if(group==='genderEvents')situation=sub;
    if(group==='enter'&&situation.includes('alliance'))band='사장';
    if(file==='management.js'&&group==='enter'&&/policy|firm|ceo|mission|deal|objection|fund|shockGroup|settle|successor/.test(situation))band='회장';
    if(group==='enter'){
     if(/board|shock"|report/.test(situation))band='상무~사장';
     if(/mandate/.test(situation))band='사장';
     if(situation==='!(S.rank===9)')band='상무~부사장';
     if(/lobby|vote|tie/.test(situation))band='사장·회장';
    }
    if(group==='REBUTTALS')situation='반박 · 단서와 직급 확인';
    if(group==='interactionEvent')situation=(owner||'인물 관계')+' / 재직·직속 여부';
    if(group==='familyEvent')situation='기혼·가족 조건';
    if(group==='childEvent')situation='출산 예정';
    if(group==='projectEndEvent')situation='진행 과제 마감';
    if(group==='SCENES'&&sub==='home2')band='리더';
    if(group==='SCENES'&&sub==='low')band='작은 계열사·직급 추가 확인';
    const t=q+' '+choices,checks=[];
    if(/사수|선배|옆 팀|옆 부서|팀장|보고|지시/.test(t))checks.push('보고선 확인 · 부장은 실장에게 보고, 타 조직과 협의');
    if(/인사|등급|평가권|후배|부하|위임|보상|연봉 인상/.test(t))checks.push('직속·재직 여부 확인 · 비관리자는 의견만 제출');
    if(/이동|이직|전직|잔류|개편|복귀|발령|유임/.test(t))checks.push('이동 전후 직무·직책과 실제 소속 변경 대조');
    if(/배우자|육아|자녀|출산|결혼|소개팅|연애/.test(t))checks.push('당사자 구분 · 혼인·교제·자녀·시점 확인');
    if(/회장|이사[회]|주총|임원|투자안|구조조정/.test(t))checks.push('제안·승인·최종 의결 권한 분리');
    if(/해외|유학|파견|비서실|귀국/.test(t))checks.push('제안·체류·복귀 및 남은 근속기간 구분');
    if(/프로젝트|계약|수주|납기|고객|거래처|공장|설비|실험|공정/.test(t))checks.push('직무 소관과 실제 진행 중인 과제·업종 확인');
    if(group==='SCENES')checks.push('행위자·대상·결과 치환 후 재검토');
    if((lo??5)<4&&hi>=5)checks.push('실무·리더·부장 권한별 분리 후보');
    if(lo>=6||band.includes('구형'))checks.push('임원 경영 전환으로 실제 진입 경로 확인');
    const priority=group==='FIRST_WEEK'?'신규':checks.length>=2?'우선 대조':checks.length?'조건 확인':'기본 검토';
    if(!job)job='공통';
    rows.push([file,n.loc.start.line+offset,key,job,band,situation||bands[sub]||'일반',priority,q,choices,checks.join(' / ')||'주체와 선택 결과 일치 확인']);
   }
   for(const [k,v] of Object.entries(n)){
    const test=n.type==='IfStatement'&&k==='alternate'?'!('+owner+')':owner;
    if(Array.isArray(v))v.forEach(x=>visit(x,scope,test));else if(v?.type)visit(v,scope,test);
   }
  }
  visit(acorn.parse(src,{ecmaVersion:'latest',locations:true}));
 }
}
const header=['파일','행','원본 경로','부서·직무','선언 직급 또는 경로','상황·분기','점검 구분','질문 원문·틀','선택지·반박 발언','변형 판단 기준'];
if(rows.filter(r=>r[2].startsWith("REBUTTALS/")).length!==20||rows.filter(r=>r[6]==='신규').length!==30)throw Error("반박 또는 입사 질문의 추출 범위를 확인하세요");
const field=x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
fs.writeFileSync(path.join(root,'docs','질문_전수목록.csv'),'\ufeff'+[header,...rows].map(r=>r.map(field).join(',')).join('\r\n'));
for(const col of [6,2]){const tally={};for(const r of rows){const k=r[col].split('/')[0];tally[k]=(tally[k]||0)+1}console.log(rows.length,tally)}


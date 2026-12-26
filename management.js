// 임원 경영. G는 S 안에서만 저장하며 미결 결정은 phase와 값으로 복원한다.
const BoardGame=(()=>{
 const sectors=[
 ["제작부","플랜트사업실","강재 가격이 뛰었다. 고정가 수주를 유지하면 납기는 지키지만 원가가 계약가를 넘을 수 있다.","강재 선매입","원가 연동 재협상","강재 급등","대형 수주"],
 ["실장공정그룹","부품생산실","핵심 고객이 전용 생산라인을 요구한다. 고객이 떠나면 설비를 돌릴 곳이 없다.","전용 라인 증설","범용 설비 개조","주문 취소","추가 발주"],
 ["고분자부","소재운영실","범용 수지 수익이 줄었다. 특수소재 인증에는 시간이 필요하다.","전면 전환","설비 일부 유지","인증 지연","조기 인증"],
 ["도시정비그룹","건축사업실","역세권 부지 입찰이다. 분양 수입과 공사비를 동시에 책임질 수 있을까?","자체 시행","공동 시행","분양 침체","조기 완판"],
 ["전환사업그룹","서비스운영실","대형 고객이 전용 기능과 원본 인도를 요구한다.","맞춤 구축","표준 제품 사용권 계약","요구사항 추가","타사 확산"],
 ["금속사업부","자원거래실","니켈 광산이 3년 공급 계약의 선급금을 요구한다.","장기 선급 계약","분할 매입","시세 급락","공급 부족"],
 ["직영사업부","점포운영실","인기 브랜드를 전국으로 확대할 기회다.","직영점 확대","가맹점 교육 우선","임대료 상승","방문객 급증"],
 ["객실사업부","호텔운영실","성수기 객실 대부분을 여행사가 선점하려 한다.","개별 고객 판매","단체 객실 선계약","항공편 축소","국제행사 유치"],
 ["상품공급그룹","유통운영실","신상품을 해외에서 미리 대량 주문하면 단가가 내려간다.","시즌 물량 선발주","국내 소량 재주문","유행 변화","조기 품절"],
 ["셀공정그룹","셀생산실","셀 100만 개를 투입해도 수율 75%면 양품은 75만 개다. 고객은 90만 개를 원하지만 주문 보장은 없다.","전용 라인 증설","기존 라인 수율 개선","주문 30% 감소","장기 구매 확약"],
 ["제휴사업그룹","사업운영실","지역 판권을 넘기면 수익은 줄지만 초기 현금을 확보한다.","직접 판매망 구축","지역 판권 계약","유통비 급등","계약 지역 확대"],
 ["허브운영부","네트워크운영실","배송 마감까지 여유가 없다. 자체 허브를 짓거나 협력사에 맡겨야 한다.","거점 직접 보유","협력 운송 계약","물량 감소","배송 수요 급증"]
 ];
 const paths={
 "경영전략":["사업전략그룹","전략기획실","경영전략본부"],"영업":["글로벌사업그룹","영업전략실","마케팅본부"],
 "인사":["인재확보그룹","인재경영실","HR본부"],"법무":["법무리스크그룹","투자심사실","재무투자본부"],
 "재무·자금":["자금그룹","재무관리실","재무투자본부"],"대관":["정책협력그룹","대외협력실","경영전략본부"],
 "기술연구":["기술자산그룹","선행기술실","연구원"],"구매":["공급망그룹","생산운영실","생산기술본부"],
 "홍보":["커뮤니케이션그룹","대외협력실","경영전략본부"]};
 const firms=()=>affiliates.map(n=>n.split("(")[0]);
 const sector=()=>sectors[Math.max(0,firms().findIndex(n=>S.affiliate.startsWith(n)))];
 function executiveIssues(){
  const fits=e=>e.min>=6&&S.rank>=e.min&&S.rank<=e.max&&contextOK(e);
  const own=S.rank===9?[]:(jobEvents[baseJob()]||[]).filter(fits);
  const shared=events.filter(e=>e.execIssue&&fits(e)&&(!e.jobs||S.rank<9));
  return own.concat(shared);
 }
 function seat(){
  const org=paths[S.job]||[...sector().slice(0,2),"생산기술본부"];
  const company=S.affiliate.split("(")[0];
  if(S.rank===10)return "한빛그룹 회장";
  if(S.rank===9)return company+" 사장";
  if(S.rank===5&&S.team&&/(그룹|부)$/.test(S.team.name))return company+" · "+S.team.name+"장";
  return company+" · "+(S.rank===8?org[2]:S.rank>=6?org[1]:org[0])+"장";
 }
 // 실·본부 안건은 소관 직무, 대표의 안건은 계열사 기준으로 고른다.
 const mandates={
  "경영전략":["신사업 검증에 쓸 예산을 정해야 한다. 고객의 구매 확약은 아직 없다.","전담 조직 신설","한 분기만 시범 운영","투자 보류","사업화 승인"],
  "영업":["대형 고객이 내년 물량을 약속하는 대신 단가 인하를 요구한다.","전량 계약","최소 물량만 계약","구매량 축소","연간 발주 확정"],
  "인사":["신규 사업에 맞춰 숙련 인력을 교육해야 한다. 사업 승인 전부터 준비할 것인가?","전원 선교육","핵심 직군 우선 교육","사업 연기","조기 배치 요청"],
  "법무":["해외 계약 검토 요청이 늘고 있다. 현지 법무 지원을 어떻게 확보할까?","현지 법무 전담반 설치","중요 계약만 별도 검토","계약 감소","계약 심사 급증"],
  "재무·자금":["설비 투자에 필요한 자금을 미리 확보하면 사업이 늦어질 때 이자가 쌓인다.","필요액 전액 선조달","착공분만 조달","착공 연기","투자 조기 집행"],
  "대관":["규제 개편안이 예고됐다. 시행 전에 대응 인력과 조사비를 배정해야 한다.","전국 사업장 사전 점검","우선 사업장만 조사","시행 유예","조기 시행"],
  "생산":["주문이 늘 가능성이 있다. 교대조를 더 편성하면 고정비도 늘어난다.","추가 교대조 편성","한 개 공정만 시범 증원","수주 감소","대량 발주"],
  "기술연구":["시제품 시험 일정이 겹쳤다. 수주 여부가 정해지기 전에 시험 설비를 확보해야 한다.","전용 시험 설비 확보","필수 시험 시간만 예약","과제 축소","검증 요청 급증"],
  "구매":["주요 공급사의 납기가 길어지고 있다. 재고 확보에 쓸 운전자금을 정해야 한다.","반년치 물량 선매입","안전 재고만 확보","수요 감소","긴급 주문 증가"],
  "홍보":["신제품 발표 일정이 미정인 상태에서 행사장을 확보해야 한다.","대규모 행사 선예약","소규모 발표만 준비","출시 지연","발표 일정 단축"]
 };
 const practiceKey="hanbit.practice.1";
 const voters=[["창업가",22],["장기기관",18],["성장 펀드",16],["배당 펀드",14],["임직원",12],["행동주의",10],["소액주주",8]];
 const bosses=[["서정호","기술 독립","기술"],["윤해진","현금 방어","현금"],["유태경","시장 선점","성장"]];
 const policies=["공격적 확장","현금 우선","기술 선도","인재 전환"];
 const targets=["원가 12% 절감","현금 회수 20억","신규 고객 3곳"];
 const cap=n=>Math.max(0,Math.min(100,Math.round(n)));
 const esc=v=>escHtml(String(v));
 function practice(rank){
  if(rank===-1){resumeSaved(practiceKey);return}
  if(loadGame(practiceKey)&&!confirm("기존 경영 체험을 새 체험으로 바꿀까요? 일반 커리어는 보존됩니다."))return;
  createGame(rank===6?2:0,rank);
 }
 function rememberedCandidate(){
  // 이름 대신 사건에 기록된 인물 ID로 찾는다. 기록이 없으면 추측하지 않는다.
  for(const e of [...(S.choiceLedger||[])].reverse()){
   const match=/^bond:(\d+):/.exec(e.tag||"");
   if(!match)continue;
   const c=charById(match[1]);
   if(!c?.met)continue;
   const left=e.choice==="응원하며 보내고 인연을 잇는다"&&c.status==="이직"&&c.helped>0;
   const stayed=["연봉 인상 카드로만 붙잡는다","연봉만 보고 남으라고 설득한다"].includes(e.choice)&&c.status==="재직"&&c.hurt>0;
   const coached=e.choice==="성장 경로를 함께 그려 붙잡는다"&&c.status==="재직"&&c.helped>0;
   if(!left&&!stayed&&!coached)continue;
   const line=left?"이직할 때 응원해 주셨죠. 다시 같이 일하고 싶습니다.":coached?"그때 함께 짠 성장 계획을 기억합니다.":"그땐 연봉 얘기만 하셨죠. 이번에는 집행 권한을 보장해 주십시오.";
   const field=/재무|전략|법무/.test(c.job)?1:/영업|홍보|대관/.test(c.job)?2:0;
   return {id:c.id,name:c.name,job:c.job,field,line,autonomy:stayed};
  }
  return null;
 }
 function init(){
  if(S.gov){
   S.team=null;S.teamMembers=[];
   const g=S.gov;
   if(g.memory===undefined)g.memory=null;
   if(g.ran===undefined)g.ran=S.rank===9&&(g.history||[]).some(x=>x.startsWith("선임 실패"));
   if(!g.portfolio){g.portfolio={};const p=g.performance;
    if(p?.firm!=null)g.portfolio[p.firm]={...p,term:g.term-Number(g.phase!=="successor"&&g.phase!=="lobby"&&g.phase!=="vote"&&g.phase!=="tie"),count:1};
   }
   return;
  }
  const people=metChars().filter(c=>c.status==="재직").sort((a,b)=>b.bond-a.bond);
  let names=[...new Set([...people.map(c=>c.name),"김민준","이서윤","박지훈"])].slice(0,3);
  const memory=rememberedCandidate();
  const loyal=[0,0,0];
  if(memory){
   names=[...new Set([...names,"김민준","이서윤","박지훈"])].filter(n=>n!==memory.name).slice(0,2);
   names.splice(memory.field,0,memory.name);
   loyal[memory.field]=memory.autonomy?-1:2;
  }
  S.gov={memory,portfolio:{},phase:S.rank===10?"policy":S.rank===9?"alliance":"board",year:1,term:1,half:0,score:65,trust:50,
   owner:Math.floor(Math.random()*3),market:Math.random()<.5,marks:[],last:"",names,cash:100,debt:0,history:[], mandate:1,loyal,xp:[0,0,0],rival:1};
  if(S.rank===10&&S.inRank){
   S.gov.last="기존 저장 이전 · 취임 이후 경력은 유지하고 새 3년 임기를 시작한다.";
   S.inRank=0;
  }
  if(S.project){S.timeline.push(ageNow()+"세 · 후임에게 인계한 과제 — "+S.project.name);S.project=null}
  if(S.assign){S.affiliate=S.assign.prevAffiliate;S.job=S.assign.prevJob;S.assign=null}
  S.title=seat();S.team=null;S.teamMembers=[];S.skipPlan=null;S.lastResultHTML="";
 }
 function months(n){
  for(let k=0;k<n;k++){
   monthlyHealth();
   monthlyMoney();S.turn++;S.inRank++;
   if(S.sickQ>0){S.sickQ--;S.체력=Math.min(100,S.체력+2.5)}
   hxMonthlyTick("executive");hxMaybeWarn("quiet");
   if(S.turn%12===0){
    recordYearGrade();resetYearStats();
    S.history.push({turn:S.turn,age:ageNow(),자산:netAssets(),rank:S.rank,성과:S.성과,평판:S.평판});
   }
  }
 }
 function log(t){S.timeline.push(ageNow()+"세 · "+t)}
 function home(){if(!saveGame()&&!confirm("저장할 수 없습니다. 저장하지 않고 나갈까요?"))return;clearInterval(timer);S=null;currentEvent=null;syncChrome();start(true)}
 function finish(reason){
  S.gov.final=reason;log(reason);ending(S.rank===10?"chairman":"execRetire")
 }
 function chair(){
  S.rank=10;S.inRank=0;S.title="한빛그룹 회장";S.rankSinceTurn=S.turn;log("한빛그룹 회장 취임");
  Object.assign(S.gov,{phase:"policy",term:1,half:0});
 }
 // 금액은 억원. 자체 개발의 후속 비용 18억은 결산 단계에서 별도 차감한다.
 // 평균 80점은 후보 자격이다. 점수가 높을수록 자리를 얻기 쉽지만 확정은 없다.
 function seatOdds(avg){return avg<80?0:Math.min(.5,.16+(avg-80)*.04)}
 // 사장의 회장 도전. 조건을 갖춘 주주도 대개 기존 후보를 지지한다. 확률은 게임용 가정이다.
 const leanOdds=[.08,.25],coldOdds=.03;
 function supportOdds(yes){return yes.map((ok,i)=>ok?leanOdds[i?1:0]:coldOdds)}
 function winOdds(r){
  if(!r.valid)return 0;
  const p=supportOdds(r.yes);let sum=0;
  for(let mask=0;mask<1<<voters.length;mask++){
   let chance=1,votes=0;
   voters.forEach((x,i)=>{const on=mask>>i&1;chance*=on?p[i]:1-p[i];if(on)votes+=x[1]});
   if(votes>=51)sum+=chance;
  }
  return sum;
 }
 const percent=x=>x<=0?"0%":x<.01?"1% 미만":"약 "+Math.round(x*100)+"%";
 function returns(boom,policy){
  return boom?[96,41,48,0]:[42,26,policy===2?49:26,0];
 }
 function enter(){
  clearInterval(timer);closeDetail();init();S.screen="executive";currentEvent=null;
  const g=S.gov;
  if(S.rank===10)S.affiliate="한빛그룹";
  if(!S.hxPending&&!g.interrupt&&S.rank<10&&ageNow()>=60)return finish("임기 종료 · 후임에게 경영권 이양");
  syncChrome();
  const actions=[];
  let title="",story="",body="",tag="";
  const ask=(t,q)=>{title=t;story=q};
  const add=(label,hint,fn)=>actions.push({label,hint,fn});
  const move=(phase,n=0)=>{months(n);g.phase=phase;if(S.rank===10&&n)g.half=Math.min(5,g.half+n/6)};
  const chief=bosses[g.owner],industry=sector(),boss=chief[0]+" 회장";
  const person=g.names[g.lead],company=firms()[g.firm];
  const ledger=(pairs)=>'<div class="ggrid">'+pairs.map(([a,b])=>'<div><small>'+esc(a)+'</small><strong>'+esc(b)+'</strong></div>').join("")+'</div>';
  const terms=S.rank===10;
  // 끼어든 사건은 경영 단계와 별도로 저장한다. 복귀 때 이전 결정을 재집행하지 않는다.
  // 투자 방식 선택과 결제 사이에는 시간이 흐르지 않는다. 진단은 지출 전 승인 단계에 받는다.
  if(!g.interrupt&&S.hxPending&&g.phase!=="deal"){
   g.interrupt=S.hxPending==="illness"?hxIllnessEvent():hxVerdictEvent();S.hxPending=null;
  }
  if(!g.interrupt&&!S.hxPending&&S.married&&S.turn>0&&g.familyCycle!==Math.floor(S.turn/36)){
   g.familyCycle=Math.floor(S.turn/36);g.interrupt=familyEvent();
  }
  if(!g.interrupt&&S.rank<10&&g.phase==="review"&&g.eventTurn!==S.turn){
   // 사장은 전사 책임을 지므로 이전 실무 직무로 현안을 고정하지 않는다.
   const pool=executiveIssues();
   if(pool.length){
    g.eventTurn=S.turn;
    const seen=g.issueHistory||[];
    const next=pool.find(e=>!seen.includes(e.q))||pool.slice().sort((a,b)=>seen.lastIndexOf(a.q)-seen.lastIndexOf(b.q))[0];
    g.issueHistory=[...seen,next.q].slice(-32);
    g.interrupt={...next,executive:true};
    g.eventIndex=(g.eventIndex||0)+1;
   }
  }
  const phase=g.interrupt?"pause":g.phase;
  if(g.interrupt){
   const ev=g.interrupt;
   ask(ev.executive?"임원 현안":ev.isHxIllness||ev.isHxVerdict?"건강 확인":"가족과의 시간",ev.q);
   ev.c.forEach(([label,fx,line,people,action])=>add(label,ev.isHxIllness||ev.isHxVerdict?"치료 결과에 따라 복귀 또는 퇴직":"결정 후 경영 일정으로 복귀",()=>{
    g.interrupt=null;apply(fx,1);if(ev.executive)applyPeople(people);
    const [kind,arg]=(action||"").split(":");
    if(kind==="hxill"||kind==="hxverdict"){
     const end=hxResolveIllnessChoice(kind,arg);
     if(end)return ending(end);
    }
    const message=line+(S.hxExtra||"");S.hxExtra="";log(message);return message;
   }));
  }
  const recent=[g.last,S.hxNotice].filter(Boolean).join(" ");
  const prior=g.portfolio[g.firm];
  // 해당 회사의 최근 임기에 같은 사업에서 이미 거둔 성과는 다음 예산의 출발점이다.
  const repeatedGoal=i=>prior?.company===company&&prior.goal===targets[i]&&prior.ok;
  const overlap=i=>i!==3&&prior?.firm===g.firm&&prior.dealIndex===i?18:0;
  const asset=["검사장비","자동화 설비","산업 소프트웨어"][((g.term||1)-1)%3];
  if(!terms&&!g.interrupt){
   const hr=S.job==="인사"&&S.rank===6;
   const remit=mandates[S.job];
   const scope=S.rank===7?"두 실의 공동 운영 기준을 정한다. ":S.rank===8?"다른 본부와 인력 및 예산을 조정한다. ":"";
   const context=g.currentAgenda|| (hr&&g.year===1?["","","숙련공 80명 중 연내 60명을 재배치해야 한다. 확정 자리는 40개, 나머지 20개는 신규 수주에 달렸다.","12억으로 60명 선교육","8억으로 40명부터 교육","신규 수주 취소","수주 확정"]:
     S.rank===9||!remit?industry:["","",scope+remit[0],...remit.slice(1)]);
   if(phase==="board"&&!g.currentAgenda){
    if(g.year>1&&g.promise&&g.year%2===0){
     const subject=S.rank===9?"전사 사업":(RESPONSIBILITY[baseJob()]?.[1]||"소관 사업");
     g.currentAgenda=["","",scope+"지난해 ‘"+g.promise+"’ 방침의 평가가 "+g.score+"점이었다. 올해 "+subject+" 예산을 다시 배분한다. "+(g.score>=80?"다른 조직도 같은 지원을 요청했다.":"실적 부진으로 추가 예산의 근거가 필요하다."),
      "추가 예산 일괄 배정","성과 확인 후 단계별 배정","예산 동결","추가 배정 승인"];
    }else g.currentAgenda=context;
   }
   const role=S.rank===6?"실 예산 집행":S.rank===7?"다른 실로 확산":S.rank===8?"본부 간 자원 재배분":"회사 전체의 손익";
   tag=g.year+"년차 · "+role;
   if(phase==="alliance"){
    ask("회장과의 독대",boss+"의 임기는 1년 남았다. “내 연임을 도와주겠나? 다음 투자에서 자네 손을 들어주지.” "+chief[1]+"을 중시하는 회장이다.");
    [["연임을 공개 지지한다","출마를 접고 차기 투자권을 요구한다."],["후계자 지명을 협상한다","회장의 우선 사업을 지키는 조건으로 추천을 요청한다."],["직접 출마하겠다고 밝힌다","회장과 거리를 두고 이사·주주와 연대한다."],["중립을 지킨다","대표로 남아 독자 경영을 이어가거나 다음 경선을 준비한다."]].forEach(([a,b],i)=>(g.ran&&(i===1||i===2))||add(a,b,()=>{
     g.path=i;g.trust=cap(g.trust+[16,6,-14,0][i]);move("board");return "대면 신뢰 "+g.trust+"점. 이 약속은 주총 때 다시 확인한다."}));
   }else if(phase==="board"){
    const agenda=g.currentAgenda;
    ask("이사회 · "+role,agenda[2]+" 의장이 묻는다. “우리가 책임질 수 있는 범위가 어디까지입니까?”");
    const scale=["실 단독","두 실 공동","본부 예산 조정","전사 투자"][S.rank-6];
    [agenda[3],agenda[4],S.rank===9?"협력사와 위험 분담":"관련 조직과 예산 분담"].forEach((l,i)=>add(scale+" · "+l,hr&&g.year===1?["수주 실패 시 20명 대기 비용 발생","추가 수주 직후 가동 지연 위험","파견 수용과 신규 채용 축소를 교환"][i]:["조기 집행 시 대응이 빠르다. 지연되면 고정비가 남는다.","예산 상한을 지킨다. 조기 집행 시 대응 여력이 작다.","결정권을 나누고 추가 지출을 제한한다."][i],()=>{
     g.bet=i;g.promise=l;g.fit=[2,1,0][i]===g.owner;
     move("shock",3);return "약속 • "+l+" · "+(g.fit?"회장의 방침과 일치":"회장은 다른 대안을 선호한다.")}));
   }else if(phase==="shock"){
    ask("집행 점검 · "+(g.market?"추가 집행 가능성":"일정 축소 가능성"),"이사회에 약속한 안은 ‘"+g.promise+"’. "+" 아직 확정 전이다. 최근 징후가 맞을 가능성은 약 3분의 2다.");
    ["원안 유지","남은 예산 동결","다른 부문에 인력 재배치"].forEach((l,i)=>add(l,["약속 우선 · 수요가 줄면 손실 감수","현금 우선 · 기회비용 발생","전환 비용 발생 · 숙련 인력 유지"][i],()=>{
     g.act=i;g.actual=Math.random()<.66?g.market:!g.market;
     g.business=(g.actual?[[35,14,25],[23,12,19],[26,16,21]]:[[8,22,19],[16,26,20],[13,23,22]])[g.bet][i];
     move("report",6);return "사업 성과 "+g.business+"/35 · "+l}));
   }else if(phase==="report"){
    ask("회장 대면보고 · "+boss,"“"+g.promise+" 약속, 지금도 책임질 수 있나?” "+context[(g.actual??g.market)?6:5]+" 이후 사업 성과는 "+g.business+"/35다. 회장은 "+chief[1]+"을 중시한다.");
    ["당초 약속과 차이를 공개한다","90일 안에 보완을 약속한다","실적 위주로 보고한다"].forEach((l,i)=>add(l,["집행 변경 사유 설명 · 사업 20점 미만이면 책임 감점 6점","다음 해 성과 25점 미만이면 평가 8점 차감","높은 실적이면 유리 · 부진하면 신뢰 급락"][i],()=>{
     const orgScore=Math.min(10,Math.round(S.평판/10));
     const due=g.due&&g.business<25?8:0;g.due=i===1;
     const board=[14,19,17][g.bet],face=[g.business<20?12:18,16,g.business>=28?20:6][i],follow=g.act===0||i===0?15:9;
     g.score=cap(g.business+board+face+follow+orgScore-due);
     g.trust=cap(g.trust+(g.fit?6:-3)+[5,0,g.business>=28?2:-12][i]-due);
     g.marks.push(g.score);S.성과=g.score;S.평판=cap(S.평판+(g.score>=80?3:-3));
     g.currentAgenda=null;move("review",3);log(ranks[S.rank]+" · "+g.promise+" · "+g.score+"점");
     return "사업 "+g.business+" + 이사회 "+board+" + 대면 "+face+" + 이행 "+follow+" + 조직 "+orgScore+" − 전기 미달 "+due+" = "+g.score+"점"}));
   }else if(phase==="review"){
    const avg=Math.round(g.marks.slice(-2).reduce((a,b)=>a+b,0)/Math.min(g.marks.length,2));
    const newYear=()=>{g.year++;g.market=Math.random()<.5;move(S.rank===9&&g.mandate<=1?"alliance":"board")};
    if(S.rank===9){
     if(g.mandate>1){
     ask("연간 이사회 · 대표 재신임","현 회장 잔여 임기 "+(g.mandate-1)+"년 · 올해 "+g.score+"점. 다음 주총까지 실적과 신뢰를 쌓는다.");
     add("대표 유임 · 다음 사업연도","이번 평가 기록을 유지한다.",()=>{g.mandate--;newYear();return "대표 유임 · "+boss+" 체제"});
     add("후임에게 대표직을 넘기고 퇴임","커리어 종료",()=>finish("회사를 남긴 사장"));
    }else{
     const back=g.path===0,won=g.trust>=55&&g.score>=75;
     ask("사장단 · 승계의 시간",back?"현 회장 연임 "+(won?"성공. 약속한 투자권을 받았다.":"실패. 새 회장이 사업을 재검토한다."):"회장 신뢰 "+g.trust+" · 경영 평가 "+g.score+(g.ran?" · 회장 도전은 이미 끝났다. 남은 임기는 대표로 일한다.":" · 회장 도전은 한 번뿐이다. 지금 나설지 직접 정한다."));
     if(!back&&g.path!==3&&!g.ran)add("후보 등록 및 주주 설득","회장 도전은 평생 한 번이다. 표결 전에는 철회할 수 있다.",()=>{g.lead=0;g.firm=0;g.policy=g.bet;g.audit=false;g.gain=g.score-75;g.heir=false;g.missionOK=g.score>=80;move("lobby");return "사장 경영 기록을 들고 경선에 나섰다."});
     add("사장으로 한 해 더 경영","임기 목표를 다시 정한다. 불출마는 탈락으로 세지 않는다.",()=>{
      if(back&&won)g.cash+=8;
      if(!back||!won){g.owner=(g.owner+1)%3;g.trust=50}g.mandate=3;newYear();return (back&&won?"현 회장 연임 · 공동 투자권 8억 확보":"새 회장 취임")+" · 그룹 투자 여력 "+g.cash+"억"});
     add("후임에게 대표직을 넘기고 퇴임","커리어 종료",()=>finish("회사를 남긴 사장"));
     }
    }else{
     const ready=g.marks.length%2===0,eligible=ready&&avg>=80;
     if(eligible&&g.seat?.turn!==S.turn)g.seat={turn:S.turn,won:Math.random()<seatOdds(avg)};
     const pass=eligible&&g.seat.won,next=ranks[S.rank+1];
     ask("연간 평가 · "+g.score+"점",ready?"최근 두 해 평균 "+avg+"점 · 후보 기준 80점. "+(pass?next+" 자리를 얻었다.":(eligible?"후보에는 올랐지만 "+next+" 자리는 다른 사람에게 돌아갔다. ":"")+(g.marks.length>=4?"임기가 끝났다.":"2년 뒤 마지막 심사다.")):"다음 평가와 평균 80점 이상이면 "+next+" 후보가 된다. 평균이 높을수록 자리를 얻기 쉽다.");
     if(ready&&!pass&&g.marks.length>=4){
      add("고문 발령을 받아들인다","퇴직금 정산 후 고문으로 2년 근무",()=>acceptAdvisor());
      add("임기를 마치고 퇴임","커리어 종료",()=>finish("임원 임기 종료"));
     }
     else add(pass?ranks[S.rank+1]+" 취임":"다음 해로",g.due?"미결 약속이 다음 해로 넘어간다.":"신규 안건을 받는다.",()=>{
      if(pass){g.year=0;S.rank++;S.title=seat();S.rankSinceTurn=S.turn;S.inRank=0;g.marks=[];log(ranks[S.rank]+" 승진")}
      if(ready&&!pass)S.totalMiss++;
      newYear();return seat()+" · "+(pass?"새 권한으로 첫 예산을 편성한다.":"다음 이사회가 열렸다.")});
    }
   }
  }
  if(terms){
   tag=g.term+"기 · "+Math.min(3,1+Math.floor(g.half/2))+"년차 "+(g.half%2?"하반기":"상반기");
   if(phase==="policy"){
    ask("그룹 운영 방침","3년 임기다. 재선 횟수에는 제한이 없다. 계열사 미션 12억, 배당 12억, 최소 현금 20억을 지키며 투자하라.");
    policies.forEach((l,i)=>add(l,["신규 고객에 집중 · 이익 변동 확대","원가와 현금 우선 · 투자 여력 +8억","인수 기술 활용 · 통합 이익 +6억","재교육과 고용 유지 · 인수 통합 위험 감소"][i],()=>{
     g.policy=i;g.cash+=i===1?8:0;g.dividend=true;g.audit=false;g.heir=false;g.capex=0;
     g.market=Math.random()<.5;g.gain=0;g.missionOK=false;g.election=null;
     log(g.term+"기 "+l);move("firm");return "취임 방침 · "+l}));
   }
   if(phase==="firm"){
    ask("사장단 인사 · 중점 계열사","이번 임기에 직접 챙길 계열사를 고른다. 나머지는 기존 사장이 경영한다.");
    body='<details open><summary>계열사 12곳 · 안건 보기</summary><p>해당 회사의 과제와 인사 기록이 다음 임기에도 남습니다.</p></details>';
    firms().forEach((l,i)=>add(l+(g.ceos?.[i]!=null?" · "+g.names[g.ceos[i]]:""),sectors[i][2]+(g.portfolio[i]?" 이전 미션과 투자 방식을 반복하면 효과가 줄어든다.":""),()=>{g.firm=i;move("ceo");return l+" · "+sectors[i][1]}));
   }
   if(phase==="ceo"){
    ask(company+" 사장 선임","성과를 내면 후보 본인의 평판도 오른다. 유능한 사장이 다음 선거에서 경쟁자가 될 수 있다.");
    if(g.memory){
     const m=g.memory;
     body="<p>"+esc(m.name+" · "+m.job+" 출신 “"+m.line+"” "+(m.autonomy?"전권을 주지 않으면 실행력 −2":"기존 신뢰 +2로 시작"))+"</p>";
    }
    g.names.forEach((n,i)=>add(n+" · "+["생산","재무","영업"][i],["원가 절감과 재교육","현금 회수와 통합비 절감","고객 확보와 시장 개척"][i]+" · 실적 "+g.xp[i]+" · 신뢰 "+g.loyal[i],()=>{
     g.lead=i;g.ceos??={};
     for(const key in g.ceos)if(g.ceos[key]===i)delete g.ceos[key];
     g.ceos[g.firm]=i;log(company+" 사장 선임 · "+n);move("mission");return n+" 사장 선임. 겸직 없이 이전 자리는 대행 체제로 전환한다."}));
   }
   if(phase==="mission"){
    ask(person+"에게 내릴 미션",sectors[g.firm][2]+" 18개월 뒤 사장 평가와 주주 지지에 반영된다.");
    if(g.firm===9)body="<p>배터리 셀 납품 계약 · 원가 개선은 수율 90%, 현금 회수는 기존 수율 75%, 증설은 투입량 120만 개를 목표로 한다. 호황에 납품 부족 시 위약금 8억, 불황에 증설 시 유휴비 8억.</p>";
    targets.forEach((t,i)=>add(t+" · "+[sectors[g.firm][4],"재고·지출 축소",sectors[g.firm][3]][i],person+"의 전문 분야와 "+(i===g.lead?"일치":"다름")+" · 배정 예산 12억"+(repeatedGoal(i)?" · 이전 목표 달성으로 추가 개선 여력 부족, 필요 실행력 +3":""),()=>{
     g.target=i;g.cash-=12;move("deal",6);log(company+" "+person+" · "+t);
     return "미션 확정 · "+t+" / 예산 12억 집행"}));
   }
   if(phase==="deal"){
    const room=g.cash-32;
    ask("그룹 이사회 · "+asset+" 기업 인수","인수가 48억 + 통합비 12억. 현금 하한과 배당을 빼면 "+room+"억을 쓸 수 있다. "+(g.boardBlocked?"이사회가 반대한다. 대규모 거래는 독립 검토를 수용해야 한다.":"호황에는 인수 독점권, 불황에는 기술 선도 방침의 자체 개발이 유리하다."));
    const deals=[["전면 인수",60,"독점권 확보 · 수요가 꺾이면 통합 부담"],["공동 투자",28,"공급권 확보 · 이익 분배"],["자체 개발",18,"특허 확보 · 12개월 뒤 개발비 18억 추가"],["철회",0,"현금 보존 · 호황이면 기회손실로 평가 −12점"]];
    deals.forEach(([l,c,h],i)=>add(l+" · "+c+"억",h+(overlap(i)?" · 같은 계열사에 같은 방식으로 중복 투자, 회수액 −18억":""),()=>{
     g.deal=i;g.price=c;g.capex=c;g.dealName=l;
     move(g.boardBlocked&&i<2?"objection":"fund");return l+" 협상안 · 아직 현금이 나가지 않았다."}));
   }
   if(phase==="objection"){
    ask("이사회 반대 · 재심","독립 검토와 분기별 손익 공개를 계약 조건에 넣어야 가결된다.");
    add("외부 실사와 손익 공개","실사비 3억 추가 · 이사회 재심 통과",()=>{g.audit=true;g.price+=3;move("fund");return "검증 조건으로 가결됐다."});
    add("인수 보류","다른 방식으로 재검토",()=>{move("deal");return "이사회의 반대 의견을 유지했다."});
   }
   if(phase==="fund"){
    const gap=Math.max(0,g.price+32-g.cash);
    ask("결제 승인 · "+g.dealName,"현금 "+g.cash+"억 − 계약 "+g.price+"억 − 하한 20억 − 배당 12억. 부족액 "+gap+"억.");
    function pay(source){
     if(source===1){g.debt+=gap+Math.ceil(gap*.1);g.cash+=gap}
     if(source===2)g.dividend=false;
     g.cash-=g.price+(g.dividend?12:0);move("shockGroup",6);
     return g.dealName+" 체결 · 배당 "+(g.dividend?"지급":"보류")+" · 상환 예정 "+g.debt+"억";
    }
    if(!gap)add("보유 현금으로 집행","배당과 현금 하한 유지",()=>pay(0));
    else{
     if(gap<=30&&!g.boardBlocked)add("차입 "+gap+"억","원금과 이자 10%를 결산에서 상환 (억 단위 올림)",()=>pay(1));
     if(gap<=12)add("이번 배당 보류","배당 주주 반대",()=>pay(2));
    }
    if(gap&&g.deal===3)add("긴축 경영","불가피한 운영 손실을 공시하고 신규 자금 유치",()=>{g.cash=20;g.score=40;g.emergency=true;g.dividend=false;move("shockGroup",6);return "긴급 자금 유치 · 경영 평가 하락"});
    else add("계약 재검토","지출 전 단계로 돌아간다.",()=>{move("deal");return "집행을 보류했다."});
   }
   if(phase==="shockGroup"){
    ask("사장단 청문 · "+company,(g.market?sectors[g.firm][6]:sectors[g.firm][5])+". "+person+" 사장이 집행 권한 확대를 요청한다. 임무는 "+targets[g.target]+"이다.");
    if(g.memory?.autonomy&&g.lead===g.memory.field)body="<p>선임 조건 · 전권을 주지 않으면 실행력 −2</p>";
    ["현 사장에게 전권 위임","본사가 직접 개입","사업 축소 및 현금 회수"].forEach((l,i)=>add(l,["사장 신뢰 +2 · 독자 실적 확대","집행 위험 감소 · 사장과 갈등","추가 지출 중단 · 성장 기회 축소"][i],()=>{
     g.control=i;g.loyal[g.lead]+=[2,-1,-2][i];move("settle",6);return l+" · 다음 반기에 성과를 검증한다."}));
   }
   if(phase==="settle"){
    const fit=g.lead===g.target,need=(g.target===2&&!g.market?4:3)+(repeatedGoal(g.target)?3:0);
    const skill=(g.memory?.autonomy&&g.lead===g.memory.field&&g.control!==0?-2:0)+(fit?2:0)+(g.loyal[g.lead]>=2?1:0)+(g.market?1:0)+(g.control===0?1:g.control===1?2:g.target===1?2:0)+(g.policy===[3,1,0][g.target]?1:0);
    const ok=skill>=need;
    const actual=[Math.max(0,12+3*(skill-need))+"% 절감",Math.max(0,20+4*(skill-need))+"억 회수",Math.max(0,3+skill-need)+"곳 확보"][g.target];
    const proceeds=returns(g.market,g.policy)[g.deal]-overlap(g.deal);
    const extra=g.deal===2?18:0;
    const delta=proceeds-g.price-extra;
    let delivery="",cost=0;
    if(g.firm===9){
     const input=g.target===2?120:100;
     const yieldPct=g.target===0&&ok?90:75;
     const good=input*yieldPct/100,order=g.market?90:63;
     cost=good<order||(!g.market&&g.target===2)?8:0;
     delivery="셀 "+input+"만 개 × 수율 "+yieldPct+"% = 양품 "+good+"만 개. 주문 "+order+"만 개. "+(good<order?"납품 부족으로 위약금 8억.":cost?"주문 감소로 유휴비 8억.":"추가 비용 없이 납품했다.");
     body="<p>"+delivery+"</p>";
    }
    ask("18개월 미션 결산 · "+(ok?"달성":"미달"),person+" · "+targets[g.target]+" → "+actual+" / 실행력 "+skill+"점, 필요 "+need+"점. "+g.dealName+" 회수 "+proceeds+"억 − 총투자 "+(g.price+extra)+"억 = "+delta+"억. 미션 사업 순유입 "+((ok?32:12)-cost)+"억.");
    ["사장에게 공과 책임을 돌린다","그룹 공동 성과로 발표한다"].forEach((l,i)=>add(l,i?"본사 통제 유지 · 사장 신뢰 하락":"사장의 평판과 후계 경쟁력에 직접 반영",()=>{
     g.gain=delta;g.missionOK=ok;g.cash+=proceeds-extra+(ok?32:12)-g.debt-cost;g.debt=0;
     g.xp[g.lead]+=ok?(i?1:3):-1;g.loyal[g.lead]+=i?-1:1;
     g.score=cap(60+delta-cost-(g.market&&g.deal===3?12:0)+(ok?18:-5)+(g.cash>=50?8:-8)-(g.emergency?15:0));g.emergency=false;
     g.performance={term:g.term,count:(prior?.count||0)+1,delivery,company,firm:g.firm,dealIndex:g.deal,ok,name:person,goal:targets[g.target],actual,delta,deal:g.dealName};
     g.portfolio[g.firm]=g.performance;
     if(g.cash<32){const rescue=Math.max(20,32-g.cash);g.cash+=rescue;g.score=cap(g.score-15);g.dividend=false;log("긴급 증자 "+rescue+"억 · 배당 신뢰 하락")}
     S.성과=g.score;log(company+" "+targets[g.target]+" "+(ok?"달성":"미달")+" · "+g.dealName+" "+delta+"억");
     move("successor",6);return "경영 평가 "+g.score+"점 · 차입금 상환 완료"}));
   }
   if(phase==="successor"){
    ask("후계 구도 · 1년 남음","후계 후보가 독립적으로 지지를 모으기 시작한다. 지명은 차기 회장직을 보장하지 않는다.");
    g.names.forEach((n,i)=>add(n+" 지명","실적 "+g.xp[i]+" · 신뢰 "+g.loyal[i]+" · 독립 경영권 부여",()=>{
     g.heir=true;g.rival=i;g.xp[i]++;move("lobby",6);return n+" 지명 · 승계 계획 공개"}));
    add("지명 유보","가장 강한 사장이 경쟁자로 나선다. 장기 집권할수록 이사회 부담 증가",()=>{
     g.heir=false;g.rival=g.xp.indexOf(Math.max(...g.xp));move("lobby",6);return "공개 경쟁 · "+g.names[g.rival]+" 출마"});
   }
  }
  function forecast(i){
   const challenger=terms?Math.max(0,g.xp[g.rival]-Math.max(0,g.loyal[g.rival])):0;
   const pressure=terms?Math.floor(challenger/2)+Math.floor((g.term-1)/2)+Number(g.term>=3&&!g.heir):0;
   const seats=Math.max(0,Math.min(9,2+Number(g.score>=70)+Number(g.score>=85)+Number(g.heir||!terms&&g.trust>=65)+Number(i===0)+Number(g.audit)-Number(terms&&!g.heir&&g.term>=2)-pressure));
   const yes=[terms?g.heir&&g.score>=65&&pressure<4:g.trust>=60&&g.path===1,
     g.score>=(terms?70+2*(g.term-1):85)&&g.cash>=45,(g.gain>0||g.policy===0&&g.score>=65)&&pressure<4,
     g.dividend!==false&&g.cash>=55&&g.term<4||g.dividend!==false&&g.cash>=90,(g.missionOK||g.policy===3)&&pressure<3,
     g.audit||i===0||i===2||!terms&&g.path===2,i===1||g.score>=85&&pressure<1||i===2];
   const votes=voters.reduce((v,x,j)=>v+(yes[j]?x[1]:0),0);
   const joint=(yes[1]?18:0)+(yes[5]?10:0)+(yes[6]?8:0)+(yes[2]?16:0);
   return {yes,votes,seats,joint,valid:seats>=5||joint>=15};
  }
  if(phase==="lobby"){
   ask("주총 전 마지막 협상","상대 후보 · "+(terms?g.names[g.rival]:boss)+" / 경영 평가 "+g.score+"점. 이사회 추천은 5석, 비추천 출마는 공동 발의 15표, 당선은 51표가 필요하다."+(terms?"":" 회장 자리는 대개 창업가 쪽 후보가 잇는다. 도전은 이번 한 번뿐이다."));
   const talks=["독립 감사 수용","소액주주 설명회"];
   if(S.정치>=70&&g.cash>=65)talks.push("공동 공약 · 정보 공개와 고용 기금 10억");
   body="<p>정치 "+Math.round(S.정치)+" · 70 이상과 현금 65억 이상이면 공동 공약을 협상한다. 경쟁 후보의 독립 실적이 높으면 이사와 주주가 돌아선다.</p>";
   talks.forEach((l,i)=>{
    const r=forecast(i);
    add(l,"예상 추천 "+r.seats+"/9 · 공동 발의 "+r.joint+"% · "+(terms?"지지 "+r.votes+"%":"당선 가능성 "+percent(winOdds(r))),()=>{
     g.beforeAudit=g.audit;if(i===2)g.cash-=10;g.election=r;g.audit=g.audit||i!==1;g.lobby=i;move("vote");return l+" · 주총 안건 확정 전"});
   });
   add(terms?"후계자에게 넘기고 출마하지 않는다":"경선 불참 · 계열사 대표 유임",terms?"후임의 첫해를 확인하고 퇴임":"표결 전 철회는 도전으로 세지 않는다.",()=>{
    if(terms){
     months(6);
     const pick=g.heir&&g.xp[g.rival]>=1?g.rival:g.xp.indexOf(Math.max(...g.xp));
     g.handoff=g.names[pick];g.heirRecord={experience:g.xp[pick],lead:g.lead===pick};return finish(g.handoff+"에게 경영권 이양")
    }
    g.year++;g.market=Math.random()<.5;g.mandate=3;g.owner=(g.owner+1)%3;g.trust=50;move("board");return "이번 선거에는 나서지 않았다. 신임 회장의 임기는 3년이다."});
  }
  if(phase==="vote"){
   const r=g.election;
   ask("주주총회 · "+(terms?g.term+1+"기 도전":"회장 선임"),"이사회 "+r.seats+" 대 "+(9-r.seats)+" · "+(r.seats>=5?"추천":r.valid?"주주 공동 발의로 출마 가능":"추천과 공동 발의 모두 부족")+(terms?" / 의결권 "+r.votes+" 대 "+(100-r.votes):" / 당선 가능성 "+percent(winOdds(r))+". 표결하면 다시 도전할 수 없다."));
   const reasons=[terms?"후계 지명·평가 65":"합의 승계·신뢰 60","현금 45억·평가 "+(terms?70+2*(g.term-1):85),"투자 수익·성장","배당·현금 "+(g.term<4?55:90)+"억","미션·고용","독립 검증","설명회·우수 평가"];
   body=voters.map(([name,v],i)=>'<div class="grow"><span>'+name+' '+v+'% · '+reasons[i]+'</span><b>'+(terms?(r.yes[i]?"지지":"반대"):r.yes[i]?"설득 중":"반대 우세")+'</b></div>').join("");
   add("협상 단계로 돌아가기","표결하기 전 공약과 지지 조건을 다시 확인한다.",()=>{
    if(g.lobby===2)g.cash+=10;
    g.audit=g.beforeAudit;move("lobby");return "직전 협상을 다시 검토한다."});
   add(r.valid?"표결 확정":"출마 무산 확인",terms?"51표 이상 선임 · 50표는 재심":"51표 이상 선임 · 낙선해도 사장 임기는 이어진다",()=>{
    if(!terms){
     g.ran=true;
     const yes=supportOdds(r.yes).map(p=>Math.random()<p);
     g.election={...r,yes,votes:voters.reduce((v,x,j)=>v+(yes[j]?x[1]:0),0)};
     return resolve(r.valid&&g.election.votes>=51);
    }
    months(6);
    if(r.valid&&r.votes===50){move("tie");return "50 대 50 · 대행 체제에서 한 번 더 심의한다."}
    return resolve(r.valid&&r.votes>=51)});
  }
  if(phase==="tie"){
   ask("교착 · 임시 주총","대행 기간 6개월 동안 사외이사가 이끄는 검증단이 사업 기록을 확인한다.");
   add("검증 결과 수용","경영 평가 75점 이상이면 소액주주 또는 반대 주주가 지지 전환",()=>{months(6);const r=g.election;
    let k=r.yes.lastIndexOf(false);if(g.score>=75&&k>=0){r.yes[k]=true;r.votes+=voters[k][1]}return resolve(r.votes>50)});
  }
  function resolve(won){
   const r=g.election;
   const label=(won?"당선":"선임 실패")+" · 이사회 "+r.seats+"/9 · 주총 "+(r.valid?r.votes+"%":"미등록");
   log(label);g.history.push(label);g.certified={...r,label};
   if(won){
    g.boardBlocked=r.seats<5;
    if(terms){g.term++;g.half=0;g.phase="policy";g.trust=50;g.lastTerm=g.score}
    else chair();
    return label+(g.boardBlocked?" · 이사회 반대로 대형 투자 재심 필요":" · 다음 임기 시작");
   }
   if(terms)return finish("연임 실패 · "+g.names[g.rival]+" 신임 회장");
   g.trust=35;g.year++;g.mandate=3;g.market=Math.random()<.5;move("board");return label+" · 사장직은 유지한다. 회장 도전은 끝났다.";
  }
  if(!actions.length)throw Error("경영 단계 오류 "+phase);
  const metrics=terms?[["가용 현금",g.cash+"억"],["상환 예정",g.debt+"억"],["평가",g.score+"점"]]:[["회장 신뢰",g.trust],["평가",g.score+"점"],["순자산",fmtShortAsset(netAssets())]];
  const stamp=S.turn+"-"+g.phase;
  $("app").innerHTML=`<section class="gov"><header><small>${S.practice?"경영 체험 · ":""}${ageNow()}세 · ${ranks[S.rank]}</small>
  <h2>${esc(seat())}</h2><small>${esc(tag)}</small>${ledger(metrics)}</header>
  ${recent?'<div class="gnotice">'+esc(recent)+'</div>':""}
  <article><small>${terms?"GROUP  /  "+(g.half+1):esc(boss)+" · "+chief[1]}</small><h1>${esc(title)}</h1><p>${esc(story)}</p>${body}
  ${actions.map((a,i)=>'<button data-g="'+i+'"><b>'+esc(a.label)+'</b><span>'+esc(a.hint)+'</span></button>').join("")}</article>
  <details><summary>경영 기록 · 생활</summary>개인 순자산 ${fmtMoney(netAssets())} · 체력 ${Math.round(S.체력)}<p>${S.timeline.slice(-8).map(esc).join("<br>")}</p></details>
  <button onclick="BoardGame.home()">저장하고 첫 화면으로</button></section>`;
  let locked=false;
  document.querySelectorAll("[data-g]").forEach(btn=>btn.onclick=()=>{
   if(locked||S.turn+"-"+g.phase!==stamp)return;
   locked=true;
   const a=actions[+btn.dataset.g];
   const voteTags={board:[{도전:1},{도전:-1},{조직:1}],shock:[{도전:1},{도전:-1},{조직:1}],
    alliance:[{조직:1},{조직:1},{도전:1,조직:-1},{도전:-1}],report:[{원칙:1},{도전:1},{원칙:-1}],
    policy:[{도전:1},{도전:-1},{도전:1},{조직:1}],deal:[{도전:1},{조직:1},{조직:-1},{도전:-1}],
    shockGroup:[{조직:1},{조직:-1},{도전:-1}],settle:[{원칙:1},{원칙:-1}]};
   const v=voteTags[phase]?.[+btn.dataset.g];
   if(v){const raw=beforeDecision();const entry=recordDirectChoice({q:title+" · "+story,choice:a.label,alts:actions.map(x=>x.label),tag:"gov:"+phase,tend:v,votes:v,eventKey:"gov:"+phase+":"+S.rank,swing:12});keepDecision(entry,raw);}
   S.hxNotice=null;g.last=a.fn()||"";
   if(!S.ended)enter();
  });
  if(!saveGame())$("app").insertAdjacentHTML("afterbegin",'<div role="alert" class="gnotice">저장 공간이 부족하거나 사용이 차단됐습니다. 지금 나가면 기록이 사라질 수 있습니다.</div>');window.scrollTo(0,0);
 }
 return {returns,practice,practiceKey,enter,home,seat};
})();

"""문항별 회귀. python -X utf8 tests/context.py [단일 HTML 경로]"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

src = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/"index.html"
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(src.resolve().as_uri())
    result=page.evaluate(r"""()=>{
      let seed=27, count=0, sampled=0;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      const assert=(ok,msg)=>{if(!ok)throw Error(S.job+"/"+S.rank+" "+msg)};
      const check=e=>{
        const t=eventText(e);
        assert(e.q&&e.c.length>=2&&!/undefined|NaN|\{[ATWS]\}|출시[이을]/.test(t),t);
        for(const c of e.c)assert(c[0]&&c[1]&&c[2],e.q);
        count++;
      };
      const profiles={home0:0,home1:2,home2:4,secretary:3,overseas:3,study:2,low:4};
      const tested=new Set(), results=new Set(), all=new Set();
      for(let j=0;j<jobs.length;j++){
        createGame(j);clearInterval(timer);
        const job=S.job;
        for(const [i,row] of FIRST_WEEK[job].entries()){
          const lines=FIRST_RESULTS[job][i];
          assert(lines.length===row.length-1,row[0]);
          lines.forEach(l=>results.add(l));
        }
        for(const [q,labels] of [...JOB_DILEMMAS[job],...JOB_DILEMMAS2[job]]){
          const e=jobEvents[job].find(x=>x.q===q);
          assert(e&&labels.every((l,i)=>e.c[i][0]===l),q);check(e);
          e.c.forEach(c=>results.add(c[2]));
        }
        for(const [key,rank] of Object.entries(profiles)){
          S.rank=rank;S.turn=6;S.assign=["study","secretary","overseas"].includes(key)?{type:key,prevJob:job}:null;
          S.lowTier=key==="low";S.project={name:PROJECT_NAMES[job][0],job};
          const pool=SCENES[key];
          for(const row of pool){
            all.add(row);
            if(row.jobs&&!row.jobs.split(" ").includes(job))continue;
            SCENES[key]=[row];S.usedSceneKeys={};
            const e=genEvent();check(e);
            if(e.combo){tested.add(row);sampled++}
            assert(!row.q.includes("{A}")||row.actor,row.q);
            if(key==="study")assert(!/팀장|상사|거래처|승진/.test(eventText(e)),e.q);
            if(row.firstYear){S.turn=18;assert(!contextOK({...row,generated:true}),row.q);S.turn=6}
            if(row.needsProject){const pr=S.project;S.project=null;assert(!contextOK(row),row.q);S.project=pr}
          }
          SCENES[key]=pool;
        }
        S.assign=null;S.lowTier=false;S.project=null;
        for(let r=0;r<=5;r++){
          S.rank=r;S.turn=12+36*r;syncUnit();
          for(const e of [...events,...jobEvents[job],...genderEvents.여성,...genderEvents.남성,...auditVariants,...negotiateVariants,...investVariants,...unmarriedRumorEvents]){
            if(!contextOK(e))continue;check(e);
            if(r===5)assert(!/옆 팀|팀장|영업팀으로|사수|팀원|부장 승진/.test(eventText(e)),eventText(e));
            if(r<4)assert(!/등급을 배분|부하가|관리자로서|내 지휘 아래/.test(eventText(e)),eventText(e));
            assert(!/배우자가|내 아이가|육아휴직 사용 계획|가장이면/.test(eventText(e)),eventText(e));
          }
        }
        const cases=new Set();
        for(let n=0;n<9;n++){const e=responsibilityEvent();check(e);cases.add(e.q)}
        assert(cases.size===9,"부장 안건 반복");
        const eligible=events.concat(jobEvents[job]);
        for(const e of eligible.filter(x=>x.jobs&&!x.jobs.split(" ").includes(job))){
          S.rank=e.min??2;assert(!contextOK(e),"다른 직무 "+e.q);
        }
        S.rank=5;S.housingType="자가";
        assert(!contextOK(events.find(e=>e.q.includes("내 집 마련 전까지"))),"자가 보유");
        const loanEvent=investVariants.find(e=>e.c.some(c=>c[4]==="repayLoan"));
        S.loan=0;assert(sanitizeEvent(loanEvent).c.length===2,"무대출");
        S.loan=100;S.자산=300;assert(sanitizeEvent(loanEvent).c.length===3,"대출 상환 복원");
        S.married=true;
        for(const e of unmarriedRumorEvents)assert(!contextOK(e),"기혼 소문 "+e.q);
        S.married=false;
        const col=charById(S.teamMembers[0]);
        col.rankOff=-1;S.delegateRecord={id:col.id,name:col.name,mode:"split"};
        assert(delegateEvalEvent().q.includes("핵심 업무만"),"분담 기록");
        col.rankOff=0;assert(delegateEvalEvent().q.includes("협업 평가"),"동급자");
        col.rankOff=-1;S.teamMembers=[];assert(delegateEvalEvent().q.includes("협업 평가"),"타 부서");
        col.status="이직";assert(delegateEvalEvent().q.includes("조직 밖"),"퇴직자");
        S.exitStage=2;assert(genEvent().q.includes("자문역"),"자문역");S.exitStage=0;
        S.child=true;S.firstChildTurn=S.turn;assert(!schoolAgeChild(),"신생아");S.turn+=72;assert(schoolAgeChild(),"취학");
        for(const name of PROJECT_NAMES[job]){
          S.project={name,job,total:4,start:S.turn-4,biz:{qty:1,yieldRate:0,totalCost:1}};
          const e=projectEndEvent();check(e);
          assert(e.q.includes("납품 실패")===(job==="생산"&&!name.includes("안전")),e.q);
        }
      }
      assert(results.size===270,"선택 결과 중복 "+results.size);
      return {count,sampled,all:all.size,tested:tested.size,missed:[...all].filter(e=>!tested.has(e)).map(e=>e.q),results:results.size};
    }""")
    browser.close()
    print(result)
    assert not errors,errors
    assert not result["missed"]

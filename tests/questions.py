"""Chrome에서 직무별 첫 사건, 부장 보직, 보고선, 임시 소속과 이력 확인."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    page=browser.new_page(viewport={"width":390,"height":844})
    issues=[]
    page.on("pageerror",lambda e:issues.append(str(e)))
    src=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/"index.html"
    page.goto(src.resolve().as_uri())
    assert page.locator(".trial").count()==0
    assert "임원 경영 체험" not in page.locator("body").inner_text()
    for job in range(10):
        prev=None
        cycle=set()
        for k in range(4):
            page.locator(f'[onclick="createGame({job})"]').click()
            q=page.locator(".evcard").inner_text()
            assert q!=prev and "입사 첫 주" in q
            if k<3: cycle.add(q)
            if k==2: assert len(cycle)==3
            prev=q
            if job==1 and k==0:page.screenshot(path="playtest/firstjob.png")
            page.reload()
    results=page.evaluate("""()=>{
      const fail=(msg)=>{throw Error(msg)};
      const first=new Set(),sample=[],flags=[];
      const savedRandom=Math.random;
      let seed=311;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      for(let j=0;j<jobs.length;j++){
       createGame(j);clearInterval(timer);
       for(const [i,row] of FIRST_WEEK[S.job].entries()){
        if(row.length!==4||new Set(row).size!==4)fail(row);
        first.add(row[0]);
       }
       for(let rank=0;rank<=5;rank++){
        S.rank=rank;S.turn=rank*36+8;S.usedSceneKeys={};syncUnit();
        for(let n=0;n<40;n++){
         const ev=mainPoolEvent(),txt=eventText(ev);
         if(!ev.c.length||/\\{[ATWS]\\}|undefined/.test(txt))fail(txt);
         if(rank===5&&/팀장|옆 팀|옆 부서 팀장|팀으로|부장 승진|팀 회식 장소|사수|상사에게|상사가|부서 이동 제안/.test(txt))fail(txt);
         if(rank===0&&/위임|평가 등급을 배분|부하|후배/.test(txt))fail(txt);
         if(!S.married&&/배우자가|내 아이가/.test(txt))fail(txt);
         if(rank===5&&n<2)sample.push(ev.q);
        }
       }
       if(!S.team.name.match(/(부|그룹)$/)||!BoardGame.seat().includes(S.team.name))fail(S.team.name);
       const move=orgEvent(),before=S.team.name;
       const [,mode,unit,trait]=move.c[0][4].split(":");
       if(/팀/.test(eventText(move))||unit===before)fail(eventText(move));
       doOrgMove(mode,unit,trait);
       if(S.team.name!==unit||!BoardGame.seat().includes(unit+"장"))fail(unit);
       const offer=dynamicJobmove();
       if(!offer.c[0][0].includes("장 보직")||offer.c[0][4]==="jobmove:"+S.job)fail(eventText(offer));
       S.assign={type:'study'};S.job='해외유학(MBA)';
       for(let n=0;n<10;n++)if(!contextOK(genEvent()))fail("유학");
      }
      if(first.size!==30||REBUTTALS.credit.rankMax>=5||REBUTTALS.teamCredit.rankMax>=5)fail("직급 또는 중복");
      Math.random=savedRandom;
      createGame(1);clearInterval(timer);S.rank=5;S.turn=210;S.nextOrgTurn=1;syncUnit();
      currentEvent=orgEvent();$("app").innerHTML=head()+eventScreenHTML(currentEvent);
      return [first.size,sample.slice(0,3)];
    }""")
    page.screenshot(path="playtest/role5.png",full_page=True)
    page.locator(".evcard .choice").first.click()
    assert page.evaluate("BoardGame.seat().includes(S.team.name+'장')")
    assert not issues,issues
    print("PASS",results)
    browser.close()

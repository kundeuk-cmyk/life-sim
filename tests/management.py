# Run with Python Playwright and Chrome. Optional argument: standalone HTML path.
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,re
pw=sync_playwright().start()
b=pw.chromium.launch(channel="chrome")
p=b.new_context(viewport={'width':390,'height':844}).new_page()
p.set_default_timeout(2100)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('dialog',lambda d:d.accept())
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'index.html'
p.add_init_script("let seed=2026;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296")
p.goto(source.resolve().as_uri())
assert p.evaluate("Array.from(document.images).every(img=>img.naturalWidth>0)")
def go(s):
 if s=='trial':
  assert p.locator('.trial').count()==0
  return
 if s in ('인사 상무','사장','회장'):
  # 공개 메뉴 제거 후 직급별 테스트의 시작 상태만 준비한다.
  p.evaluate('rank=>BoardGame.practice(rank)',{'인사 상무':6,'사장':9,'회장':10}[s])
  return
 if s.startswith('>'):p.locator(s[1:]).first.click();return
 if s.isdigit(): p.locator('[data-g="'+s+'"]').click()
 else:p.get_by_role("button",name=re.compile('^'+s)).first.click()
from collections import Counter
clicked=Counter()
def run(path):
 for key in path.split('/'):
  go(key)
  if key not in ("trial","인사 상무","사장","회장"):clicked[key]+=1
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),key
def state():
 return p.evaluate('S?.gov?.phase')
def expect(t):
 assert t in p.locator('body').inner_text(),(t,p.locator('body').inner_text()[:200])
def reset(label):
 p.reload()
 run('trial/'+label)
def recap(tag):
 print(tag,sum(clicked.values()),p.evaluate('[S?.rank,S?.gov?.phase,S?.gov?.term,S?.gov?.score,S?.gov?.election?.votes,S?.gov?.final]'),flush=True)
try:
 run("영업/>.evcard .choice")
 old=p.evaluate("localStorage.getItem(SAVE_KEY)")
 assert p.locator('.resultbanner').first.evaluate("b=>getComputedStyle(b).backgroundColor")!='rgba(0, 0, 0, 0)'
 p.clock.install();run('상세')
 t=p.evaluate('S.turn');p.clock.fast_forward(50000);assert t==p.evaluate('S.turn')
 p.reload();run('이어하기');assert p.evaluate('S.turn')==t
 old=p.evaluate('localStorage.getItem(SAVE_KEY)')
 reset('인사 상무')
 p.evaluate('S.gov.market=false;Math.random=()=>0.25')
 run('1/1/0');expect('임원 현안');run('0');expect('연간 평가')
 # 80점은 후보 기준이고 자리는 경쟁이다. 승진 경로는 자리를 얻는 난수로 고정한다.
 p.evaluate('Math.random=()=>0.1')
 run('0/1/0/0/0/0')
 assert p.evaluate('S.rank===7')
 recap('직급심사')
 run('저장하고/trial/기존 임원 기록 이어하기')
 recap('복원')
 assert old==p.evaluate('localStorage.getItem(SAVE_KEY)')
 reset("사장");run('0/1/2/0/0')
 assert '후보 등록' not in p.locator('body').inner_text()
 won='연임 성공' in p.locator('body').inner_text()
 chief=p.evaluate('S.gov.owner')
 run('0')
 assert (p.evaluate('S.gov.owner')==chief)==won
 recap('지지')
 reset("사장");run('2/1/2/0/0/후보 등록/소액주주')
 expect('주주총회');run('표결 확정');recap('경선')
 assert p.evaluate('S.gov.ran===true')
 # 후보 기준을 넘어도 자리가 없으면 탈락하고, 다시 열어도 결과가 바뀌지 않는다.
 reset('인사 상무')
 p.evaluate("S.gov.marks=[88,88];S.gov.score=88;S.gov.phase='review';S.gov.eventTurn=S.turn;Math.random=()=>0.99;BoardGame.enter();saveGame()")
 expect('자리는 다른 사람에게');expect('2년 뒤 마지막 심사')
 run('저장하고/trial/기존 임원 기록 이어하기')
 p.evaluate('Math.random=()=>0;BoardGame.enter()')
 expect('자리는 다른 사람에게')
 # 회장 도전은 한 번뿐이다. 철회는 세지 않고, 낙선하면 다음 임기에 다시 등록할 수 없다.
 for luck,rank in ((.99,9),(0,10)):
  reset('사장')
  p.evaluate("Object.assign(S.gov,{phase:'review',score:90,trust:70,path:1,mandate:1,eventTurn:S.turn});BoardGame.enter()")
  run('후보 등록');expect('당선 가능성');run('경선 불참')
  assert not p.evaluate('!!S.gov.ran')
  p.evaluate("Object.assign(S.gov,{phase:'review',score:90,trust:70,path:1,mandate:1,eventTurn:S.turn});BoardGame.enter()")
  run('후보 등록/독립 감사');expect('다시 도전할 수 없다')
  p.evaluate('v=>{Math.random=()=>v}',luck)
  run('표결 확정')
  assert p.evaluate('S.rank')==rank
  if rank==9:
   expect('회장 도전은 끝났다')
   p.evaluate("Object.assign(S.gov,{phase:'alliance',mandate:1});BoardGame.enter()")
   assert p.get_by_role('button',name=re.compile('^(후계자 지명|직접 출마)')).count()==0
   run('중립을 지킨다');assert p.evaluate('S.gov.path===3')
   p.evaluate("Object.assign(S.gov,{phase:'review',score:90,path:1,mandate:1,eventTurn:S.turn});BoardGame.enter()")
   assert '후보 등록' not in p.locator('body').inner_text()
   # 낙선 기록만 있는 이전 저장도 재출마할 수 없다.
   p.evaluate('delete S.gov.ran;BoardGame.enter()')
   assert p.evaluate('S.gov.ran') is True
 recap('회장 도전 1회')
 reset("회장")
 # A2: 불황 인수에서는 공동 발의가 무산될 수 있어 표결 복원은 호황에서 검증한다.
 p.evaluate("Math.random=()=>0.25")
 run('2/9/0/0/0')
 expect('부족액 4억');run('계약 재검토/0/차입/0/0/1/독립 감사')
 before=p.evaluate('JSON.stringify(S.gov.election)')
 run('저장하고/trial/기존 임원 기록 이어하기')
 assert before==p.evaluate('JSON.stringify(S.gov.election)')
 run('협상 단계로/독립 감사/표결 확정')
 recap('전면 인수')
 for wide in [360,390,1440]:
  p.set_viewport_size({'width':wide,'height':850})
  reset('회장')
  run('1/0/1/1/1/보유 현금/0/0/0/독립 감사/표결 확정')
  recap('재선 '+str(wide))
  assert p.evaluate('S.gov.term===2 && ageNow()===62')
  run('2/9/0/0/2/보유 현금/0/0/1/후계자에게')
  expect('인계 1년 후');recap('이양')
  assert old==p.evaluate('localStorage.getItem(SAVE_KEY)')
 reset('회장');run('2/0/1/2/3/0/2/0/3/1/1')
 recap('지명 유보')
 reset('회장')
 hp=p.evaluate('S.체력')
 run('1/0/1/1')
 assert p.evaluate('S.체력')<hp
 p.evaluate("S.hxPending='illness'")
 run('1')
 expect('큰 병')
 run('저장하고/trial/기존 임원 기록 이어하기')
 expect('큰 병')
 run('통원 치료')
 expect('결제 승인')
 assert p.evaluate("S.gov.phase==='fund' && S.gov.deal===1 && S.turn===6")
 reset('인사 상무')
 for year in range(4):
  p.evaluate('S.gov.market=false;Math.random=()=>0.1')
  run('0/0/2')
  expect('임원 현안')
  run('1')
  if year<3:run('0')
 run('고문 발령')
 assert p.evaluate("S.ended==='advisor' && S.advisorInfo.years===2")
 expect('고문으로 마무리')
 # Same adverse demand, same financing. Only the second subsidiary changes.
 results=[]
 for firm in [0,1]:
  reset('회장')
  p.evaluate('Math.random=()=>0.75')
  run('1/0/1/1/1/보유 현금/0/0/3/1')
  assert p.evaluate("S.gov.election.seats<5 && S.gov.election.votes===52")
  run('표결 확정')
  assert p.evaluate("S.gov.boardBlocked && S.gov.term===2")
  run(f'1/{firm}/1/1/1')
  expect('이사회 반대 · 재심')
  run('0/보유 현금/0/0')
  results.append(p.evaluate('[S.gov.gain,S.gov.score,S.gov.cash,S.gov.missionOK]'))
 print('반복 vs 분산',results)
 assert results[1][0]-results[0][0]==18
 reset('회장')
 p.evaluate('Math.random=()=>0.25')
 run('1/9/1/1/1/보유 현금/0')
 expect('위약금 8억')
 run('0/1/후계자에게')
 expect('양품 75만 개')
 expect('3년')
 expect('현장을 믿은 위임형 회장')
 for health in (False,True):
  p.reload()
  p.evaluate('localStorage.removeItem(SAVE_KEY)')
  p.reload()
  run('영업')
  if health:run('>button[onclick*=setStance][onclick*=health]')
  for i in range(450):
   state=p.evaluate('[S.screen,S.turn,S.rank,ageNow(),S.ended]')
   if state[4] or state[2]>=6:break
   options=p.locator('button:visible:enabled[onclick]')
   ids=options.evaluate_all("a=>a.map(b=>b.getAttribute('onclick'))")
   usable=[j for j,v in enumerate(ids) if not re.match('setSpeed|setStance|doLife|openDetail|toggleSound|openDex',v)]
   idx=next((j for j in usable if 'battleGiveUp' in ids[j]),usable[0])
   options.nth(idx).click()
   assert not errors,errors
  print('일반 커리어',health,i,state)
  assert state[4] or state[2]>=6
 # 동일 인물의 이직 사건만 고정한다. 두 선택과 복귀는 실제 버튼으로 처리한다.
 p.reload();run('영업')
 p.evaluate('''clearInterval(timer);S.bondStats.interactions=3;currentEvent=interactionEvent();
 $("app").innerHTML=head()+eventScreenHTML(currentEvent);saveGame()''')
 fingerprint="JSON.stringify([ageNow(),S.rank,S.characters,currentEvent.q])"
 initial=p.evaluate(fingerprint)
 def candidate():
  # 이직 사건 후 저장을 복제해 회장 취임 시점으로 이동한다. 실제 승진 확률 시험과 분리.
  p.evaluate('''window.savedState=JSON.stringify(S);S.practice=10;S.rank=10;S.inRank=0;BoardGame.enter()''')
  run('1/9')
  info=p.evaluate('[S.gov.memory,S.gov.loyal[S.gov.memory.field]]')
  p.evaluate('S=JSON.parse(window.savedState)')
  return info
 run('응원하며')
 a=candidate()
 expect('이직할 때 응원')
 p.evaluate("ending('leave')")
 expect('이때로 돌아가기')
 prior=p.evaluate('localStorage.getItem(BoardGame.practiceKey)')
 # 분기 저장이 이미 진행 중인 일반 커리어를 덮지 않는지 확인한다.
 p.evaluate("localStorage.setItem(SAVE_KEY,localStorage.getItem(BoardGame.practiceKey))")
 otherSave=p.evaluate('localStorage.getItem(SAVE_KEY)')
 run('이때로 돌아가기')
 assert initial==p.evaluate(fingerprint)
 p.reload();run('갈림길 이어하기')
 assert initial==p.evaluate(fingerprint)
 run('연봉만 보고')
 other=candidate()
 expect('집행 권한을 보장')
 assert a[0]['id']==other[0]['id'] and a[1]==2 and other[1]==-1
 assert not a[0]['autonomy'] and other[0]['autonomy']
 p.evaluate("ending('retire')")
 expect('두 번의 마지막 출근')
 p.reload();expect('다시 산 결말 1개 보기')
 p.locator('.lives summary').click();expect('처음 삶');expect('다시 산 삶')
 assert prior==p.evaluate('localStorage.getItem(BoardGame.practiceKey)')
 assert otherSave==p.evaluate('localStorage.getItem(SAVE_KEY)')
 expect('응원하며 보내고');expect('연봉만 보고')
 # 탭을 닫아도 남고, 같은 갈림길을 다른 선택으로 다시 살 수 있다.
 q=p.context.new_page();q.on('dialog',lambda d:d.accept());q.goto(source.resolve().as_uri())
 assert '지난 인생의 갈림길' in q.locator('.lives').inner_text()
 first=q.evaluate('storedRead(LIFE_KEY).first')
 third=q.evaluate("storedRead(LIFE_KEY).nodes[0].alts.find(x=>!x.startsWith('연봉만'))")
 q.locator('.lives button').first.click()
 assert '이미 살아본 선택' in q.locator('body').inner_text()
 assert initial==q.evaluate(fingerprint)
 q.locator('.choice',has_text=third).first.click()
 q.evaluate("ending('health')")
 assert q.evaluate("!!loadDex().health"),'다시 산 결말도 도감에 등록한다'
 life=q.evaluate('storedRead(LIFE_KEY)')
 assert [x['choice'] for x in life['runs']][-1]==third and len(life['runs'])==2,life['runs']
 assert life['first']==first and '모두 살아 봤다' in q.locator('.lives').inner_text()
 assert q.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 # 같은 선택을 되풀이하면 새 결말로 바꾸고 줄을 늘리지 않는다.
 q.locator('.lives button').first.click();q.locator('.choice',has_text=third).first.click();q.evaluate("ending('leave')")
 runs=q.evaluate('storedRead(LIFE_KEY).runs');assert len(runs)==2 and '건강' not in runs[-1]['card'][0]
 q.close()
 p.evaluate("localStorage.removeItem(SAVE_KEY)")
 p.reload();run('영업')
 p.evaluate('''Storage.prototype.setItem=new Proxy(Storage.prototype.setItem,{apply(fn,self,args){
  if(self===sessionStorage||String(args[0]).startsWith("hanbit.turn")||args[0]===LIFE_KEY)throw new DOMException("test","QuotaExceededError");
  return Reflect.apply(fn,self,args)
 }});void 0''')
 run('>.evcard .choice')
 assert p.evaluate("loadGame().S.turn===S.turn && S.turn>0")
 # 공간이 모자라면 갈림길 기록부터 비우고 본 저장을 남긴다.
 p.reload();p.evaluate("localStorage.removeItem(SAVE_KEY)");p.reload();run('영업/>.evcard .choice')
 p.evaluate('''window.realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
  if(k===SAVE_KEY&&(localStorage.getItem(LIFE_KEY)||localStorage.getItem('hanbit.turn.career0')))throw new DOMException("test","QuotaExceededError");
  return realSet.call(this,k,v)};void 0''')
 assert p.evaluate("localStorage.getItem('hanbit.turn.career0')!==null&&localStorage.getItem(LIFE_KEY)!==null")
 p.evaluate('S.turn++;window.saved=saveGame()')
 assert p.evaluate("saved&&loadGame().S.turn===S.turn&&!localStorage.getItem(LIFE_KEY)")
 p.evaluate('clearInterval(timer);S.rank=5;S.성과=1;S.평판=1;S.execFails=0;promotion(false)')
 expect('주요 원인')
 # 탈락 화면은 실제 심사 계산을 보여주고, 결말 진단은 같은 기록을 쓴다.
 v=p.evaluate('S.reviews[S.reviews.length-1]')
 assert abs(sum(v['parts'].values())+v['roll']+v['adj']-v['sc'])<3 and v['sc']<v['need']
 expect('심사 점수 %.1f점'%(int(v['sc']*10+.5)/10));expect('가장 부족했던 것은')
 p.evaluate("S.hpMonths=100;S.hpLow=40;S.practice=0;ending('leave')")
 for t in ('커리어 진단','왜 여기서 끝났나','마지막으로 막힌 심사','체력 25 미만으로 버틴 기간 40개월','내가 고를 수 없던 것','다음 생 처방'):expect(t)
 # 심사 기록이 없는 이전 저장도 진단이 깨지지 않는다.
 p.evaluate("delete S.reviews;delete S.hpMonths;delete S.hpLow;delete S.memoir;S.choiceLedger.forEach(e=>delete e.d);ending('leave')")
 expect('왜 여기서 끝났나');assert not re.search('undefined|NaN',p.locator('.dx').inner_text())
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert p.evaluate('''()=>{
  const prev=S;
  try {
   S={...prev,gender:'여성',married:true,child:false,kids:0,가정안정도:60};
   if(marriagePromoAdj(6)!==-.7)return false;
   S.kids=1;S.가정안정도=44;
   if(marriagePromoAdj(6)!==-3)return false;
   S.gender='남성';
   if(marriagePromoAdj(6)!==-1.1)return false;
   S.가정안정도=45;
   return marriagePromoAdj(6)===.9;
  } finally {S=prev}
 }''')
 print('OK',sum(clicked.values()),flush=True)
finally:
 if errors: print('ERRORS',errors)
 b.close()

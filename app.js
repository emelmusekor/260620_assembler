// 화면: 부품에 값 표시, 선 긋기, 값이 선을 따라 옮겨 가는 움직임
const $=id=>document.getElementById(id);
const MEAN={NOP:'쉬기',LDA:'A에 넣기',LDB:'B에 넣기',ADD:'더하기',SUB:'빼기',AND:'AND',OR:'OR',MUL:'곱하기',DIV:'나누기',OUT:'내보내기',HLT:'멈추기'};
const CALC_KO={MOD:'나머지',INC:'1 늘리기',DEC:'1 줄이기',SHL:'왼쪽 밀기',SHR:'오른쪽 밀기',XOR:'XOR',NOT:'뒤집기',EQ:'같은지',GT:'A>B인지',LT:'A<B인지',MAX:'큰 값',MIN:'작은 값',CARRY:'올림 확인',BORROW:'빌림 확인',POPC:'1의 개수',DICE:'주사위',ROUND:'반올림',ADD:'더하기'};
const CODE=Object.fromEntries(Object.entries(ins).map(([k,v])=>[v,+k]));
let task=tasks[0],mem=[],cpu,sw={a:3,b:5},custom=false,customMem=[],running=false,timer=0,speed=800,anim=null,loaded={};
const meaning=name=>name==='CALC'?(CALC_KO[task.op]||task.op):MEAN[name];
const both=v=>`${B(v)}(${v&15})`;
// 괄호 속 수를 읽은 소리에 맞춘 조사: 0·3·6은 받침(ㄹ 아님), 1·7·8은 ㄹ 받침, 10~15는 끝자리를 따름
const j=(v,yes,no)=>`${both(v)}${[0,1,3,6,7,8].includes((v&15)%10)?yes:no}`;
const ro=v=>`${both(v)}${[0,3,6].includes((v&15)%10)?'으로':'로'}`;
const bulbs=v=>[3,2,1,0].map(i=>{const on=v>>i&1;return`<span class="bulb${on?' on':''}"><b>${on}</b><small>${1<<i}</small></span>`}).join('')+`<em>${v&15}</em>`;
const end=()=>custom?8:16;
function say(t){$('say').textContent=t}
function log(t){const li=document.createElement('li');li.textContent=t;$('log').prepend(li);while($('log').children.length>40)$('log').lastChild.remove()}

function buildSwitches(k){$('sw'+k).innerHTML=[3,2,1,0].map(i=>`<button class="tog" data-k="${k}" data-i="${i}"><i></i><b></b><small>${1<<i}</small></button>`).join('')}
function drawSwitches(){for(const k of ['a','b']){for(const t of $('sw'+k).children){const on=sw[k]>>t.dataset.i&1;t.setAttribute('aria-pressed',!!on);t.querySelector('b').textContent=on;t.setAttribute('aria-label',`입력 ${k.toUpperCase()}의 ${1<<t.dataset.i} 자리, 지금 ${on}`)}$('dec'+k).textContent=`= ${sw[k]}`}}

function drawMem(){const names=['NOP','LDA','LDB','ADD','SUB','AND','OR','MUL','DIV','CALC','OUT','HLT'];
 $('mem').innerHTML=Array.from({length:custom?8:5},(_,i)=>{const n=ins[mem[i]||0];const body=custom?`<select data-addr="${i}" aria-label="${i}번 줄 명령">${names.map(x=>`<option value="${x}"${x===n?' selected':''}>${x} ${meaning(x)}</option>`).join('')}</select>`:`<b>${n}</b><span>${meaning(n)}</span>`;
  return`<li><i>${i}</i>${body}<code>${B(mem[i]||0)}</code></li>`}).join('');markLine()}
function markLine(){[...$('mem').children].forEach((li,i)=>li.classList.toggle('now',i===cpu.pc&&!(cpu.halt&&custom&&i===0)))}

function drawPart(k){if(k==='pc'){$('v_pc').innerHTML=bulbs(cpu.pc);markLine()}else if(k==='ir'){$('v_ir').innerHTML=bulbs(cpu.ir);const n=ins[cpu.ir];$('irname').textContent=cpu.ir?`${n}  ${meaning(n)}`:'아직 비어 있음'}else if(k==='alu')drawAlu();else{$('v_'+k).innerHTML=bulbs(cpu[k]);if(k==='out')drawCheck()}}
function drawAll(){for(const k of ['pc','ir','a','b','acc','out','alu'])drawPart(k);drawSwitches();drawCtrl()}
function drawCheck(){const done=cpu.outDone;if(custom){$('check').textContent=done?`출력 ${cpu.out}`:'OUT 명령을 만나면 켜져요';$('check').className='';return}
 const r=calc(task.op,sw.a,fixB(task.op,sw.b));$('check').textContent=done?`예상 ${r.val}, 출력 ${cpu.out}${cpu.out===r.val?'  일치':''}`:`예상 결과 ${r.val} (${B(r.val)})`;$('check').className=done&&cpu.out===r.val?'ok':''}
function aluOp(){const n=ins[cpu.ir];if(cpu.aluDone||cpu.phase){if(isAlu(n))return n==='CALC'?task.op:n}if(!custom)return task.op;const m=mem.map(x=>ins[x]).find(isAlu);return m?(m==='CALC'?task.op:m):task.op}
function drawAlu(){const op=aluOp(),a=cpu.a,b=cpu.b,done=cpu.aluDone,y=cpu.alu;const bits=v=>[3,2,1,0].map(i=>v>>i&1);const rows=[['',8,4,2,1]];
 const inRow=f=>{let c=0,o=[];for(let i=0;i<4;i++){o.unshift(done?c:'');c=f(a>>i&1,b>>i&1,c)}return o};
 if(op==='ADD')rows.push(['올림',...inRow((x,y,c)=>x+y+c>1?1:0)]);if(op==='SUB')rows.push(['빌림',...inRow((x,y,c)=>x-y-c<0?1:0)]);
 rows.push(['A',...bits(a)]);if(!UNARY.includes(op))rows.push(['B',...bits(b)]);
 rows.push(['결과',...(done?bits(y):['·','·','·','·'])]);
 $('alu').innerHTML=`<caption>${op}  ${CALC_KO[op]||MEAN[op]||''}</caption>`+rows.map((r,j)=>`<tr class="${j===0?'w':r[0]==='결과'?'y':r[0]==='올림'||r[0]==='빌림'?'c':''}"><th>${r[0]}</th>${r.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('');
 $('alunote').textContent=done?`${a}, ${UNARY.includes(op)?'':b+' → '}${y}${cpu.note?'  '+cpu.note:''}`:'실행 단계에서 계산해요'}
function drawCtrl(){[...$('phases').children].forEach((li,i)=>li.classList.toggle('now',cpu.last===i));
 $('signal').textContent=cpu.halt?'정지':cpu.last==null?'신호 대기':['MEM_READ, LOAD_IR','DECODE',cpu.sig||'ALU/LOAD','WRITE, PC+1'][cpu.last]}
function lamps(...ids){document.querySelectorAll('.part').forEach(p=>p.classList.toggle('load',ids.includes(p.id)))}

// 선 긋기와 값 옮기기
const WIRES=[['pc','ram'],['ram','ir'],['ir','ctrl'],['swa','a'],['swb','b'],['a','alu'],['b','alu'],['alu','acc'],['acc','out'],['ctrl','a','c'],['ctrl','b','c'],['ctrl','alu','c']];
const wide=()=>matchMedia('(min-width:940px)').matches;
function box(id){const br=$('board').getBoundingClientRect();const el=id==='ram'?($('mem').querySelector('.now')||$('p_ram')):$('p_'+id);const r=el.getBoundingClientRect();return{l:r.left-br.left,r:r.right-br.left,t:r.top-br.top,b:r.bottom-br.top,x:(r.left+r.right)/2-br.left,y:(r.top+r.bottom)/2-br.top}}
function route(f,t){const p=box(f),q=box(t);if(!wide())return`M${p.x} ${p.y}L${q.x} ${q.y}`;
 if(f==='ctrl'&&t==='alu'){const gx=box('a').l-12,gy=(box('a').b+box('swb').t)/2,ax=q.l-22;return`M${p.r} ${p.t+24}H${gx}V${gy}H${ax}V${q.b-24}H${q.l}`}
 if(f==='ctrl')return`M${p.r} ${p.y}H${(p.r+q.l)/2+5}V${q.y+18}H${q.l}`;
 if(Math.abs(p.x-q.x)<60)return`M${p.x} ${f==='ram'?p.t:p.b}V${q.t}`;
 const y1=p.y,y2=f==='ram'?q.y:f==='b'?q.b-55:q.t+70,mx=(p.r+q.l)/2-(f==='ram'?5:0);
 return`M${p.r} ${y1}H${mx}V${f==='ram'?y2:y2}H${q.l}`}
function drawWires(){const s=$('wires'),b=$('board');s.setAttribute('viewBox',`0 0 ${b.clientWidth} ${b.clientHeight}`);
 s.innerHTML=wide()?WIRES.map(([f,t,c])=>`<path id="w_${f}_${t}" class="${c?'ctl':''}" d="${route(f,t)}"/>`).join(''):''}
function finish(){if(anim){const a=anim;anim=null;cancelAnimationFrame(a.raf);clearTimeout(a.to);a.done()}}
function move(list,done){finish();$('tokens').innerHTML='';const NS='http://www.w3.org/2000/svg';
 document.querySelectorAll('#wires path').forEach(p=>p.classList.remove('on'));
 const runs=list.map(([f,t,text,ctl])=>{const w=$(`w_${f}_${t}`);if(w){w.setAttribute('d',route(f,t));w.classList.add('on');w.parentNode.appendChild(w)}
  const path=document.createElementNS(NS,'path');path.setAttribute('d',route(f,t));const el=document.createElement('span');el.textContent=text;if(ctl)el.className='ctl';$('tokens').appendChild(el);return{path,el,len:path.getTotalLength()}});
 const dur=speed<400?280:speed>1000?1100:650,t0=performance.now();
 const put=k=>runs.forEach(r=>{const p=r.path.getPointAtLength(r.len*k);r.el.style.transform=`translate(${p.x}px,${p.y}px) translate(-50%,-50%)`});
 const end=()=>{put(1);const ts=[...$('tokens').children];done();setTimeout(()=>ts.forEach(e=>e.remove()),speed<400?60:250)};
 if(!runs.length||matchMedia('(prefers-reduced-motion:reduce)').matches){done();return}
 put(0);anim={done:end};const tick=now=>{const k=Math.min(1,(now-t0)/dur);put(k<.5?2*k*k:1-2*(1-k)*(1-k));if(k<1)anim.raf=requestAnimationFrame(tick);else{const a=anim;anim=null;clearTimeout(a.to);end()}};anim.raf=requestAnimationFrame(tick);anim.to=setTimeout(finish,dur+200)}
function follow(id){if(wide())return;const el=$('p_'+id);el.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}

function step(){finish();if(cpu.halt){say('프로그램이 끝났어요. 처음으로를 누르면 다시 볼 수 있어요.');return}
 let pre='';if(!custom&&cpu.fresh&&fixB(task.op,sw.b)!==sw.b){pre='0으로는 나눌 수 없어서 B를 1로 바꿨어요. ';sw.b=1;drawSwitches();drawCheck();log('0으로 나눌 수 없어 B를 1로 바꿈')}
 const before={...cpu},ev=stepCpu(cpu,mem,sw,task.op,end()),op=ev.op,ph=ev.phase,after=cpu;cpu.fresh=false;
 cpu.last=ph;cpu.sig='';if(ev.note!==undefined)cpu.note=ev.note;
 let moves=[],text='',dest=[],lamp=[];
 if(ph===0){moves=[['pc','ram',B(before.pc)],['ram','ir',B(after.ir)]];dest=['ir'];text=`PC가 ${before.pc}${[0,1,3,6,7,8].includes(before.pc%10)?'을':'를'} 가리켜요. 메모리 ${before.pc}번 줄의 명령 ${B(after.ir)}(${op})을 IR로 가져와요.`;log(`인출 ${B(after.ir)} ${op}`)}
 else if(ph===1){moves=[['ir','ctrl',op]];const what={LDA:'A 스위치의 수를 레지스터 A에 넣어라',LDB:'B 스위치의 수를 레지스터 B에 넣어라',OUT:'ACC의 값을 밖으로 내보내라',HLT:'프로그램을 멈춰라',NOP:'아무 일도 하지 말아라'}[op]||`ALU로 ${meaning(op)} 계산을 해라`;text=`제어 장치가 ${B(after.ir)}을 읽고 ${op}라고 알아냈어요. "${what}"는 뜻이에요.`;log(`해독 ${op}`)}
 else if(ph===2){if(op==='LDA'||op==='LDB'){const k=op==='LDA'?'a':'b';cpu.sig=`LOAD_${k.toUpperCase()}`;moves=[['ctrl',k,'LOAD',1],['sw'+k,k,B(after[k])]];dest=[k];lamp=['p_'+k];text=`${k.toUpperCase()} 스위치의 ${j(after[k],'이','가')} 레지스터 ${k.toUpperCase()}로 들어가요.`;log(`${k.toUpperCase()} <- ${B(after[k])}`)}
  else if(ev.alu){cpu.sig=`ALU_${ev.alu}`;const un=UNARY.includes(ev.alu);moves=[['ctrl','alu',ev.alu,1],['a','alu',B(after.a)],...(un?[]:[['b','alu',B(after.b)]])];dest=['alu'];text=`ALU가 ${un?`A ${ro(after.a)}`:`A ${j(after.a,'과','와')} B ${ro(after.b)}`} ${CALC_KO[ev.alu]||MEAN[ev.alu]} 계산을 해서 ${j(after.alu,'을','를')} 만들어요.${ev.note?` (${ev.note})`:''}`;log(`ALU ${ev.alu} -> ${B(after.alu)}`)}
  else{cpu.sig='READY';text=op==='OUT'?'내보낼 준비를 해요. 값은 다음 단계에 움직여요.':op==='HLT'?'멈출 준비를 해요.':'할 일이 없는 줄이에요.'}}
 else{const next=`PC는 ${after.pc}${[0,1,3,6,7,8].includes(after.pc%10)?'이':'가'} 돼요.`;
  if(isAlu(op)){moves=[['alu','acc',B(after.acc)]];dest=['acc','pc'];lamp=['p_acc'];text=`ALU의 결과 ${j(after.acc,'을','를')} ACC에 저장해요. ${next}`;log(`ACC <- ${B(after.acc)}`)}
  else if(op==='OUT'){cpu.outDone=true;moves=[['acc','out',B(after.out)]];dest=['out','pc'];lamp=['p_out'];text=`ACC의 ${j(after.out,'이','가')} OUT으로 나가 전구에 켜져요. ${next}`;log(`OUT <- ${B(after.out)}`)}
  else if(op==='HLT'){text=custom?'HLT를 만나 프로그램이 멈췄어요.':`프로그램이 끝났어요. 예상 결과 ${calc(task.op,sw.a,sw.b).val}, 출력 ${cpu.out}이에요.`;log('정지')}
  else{dest=['pc'];text=`이 줄은 끝났어요. ${next}`}
  if(ev.end){text+=' 메모리 마지막 줄까지 와서 멈춰요.';log('정지')}}
 if(cpu.halt)stop();say(pre+text);drawCtrl();lamps(...lamp);
 // 값은 토큰이 도착한 뒤에 바뀝니다
 if(moves.length)follow(moves[moves.length-1][1]);
 move(moves,()=>{for(const k of dest)drawPart(k)})}

function stop(){running=false;clearTimeout(timer);$('run').textContent='이어서 실행'}
function loop(){if(!running)return;step();if(running)timer=setTimeout(loop,speed+250)}
function reset(msg){stop();finish();$('tokens').innerHTML='';cpu={...newCpu(sw.a),fresh:true,last:null};$('log').innerHTML='';
 if(!custom)mem=program(task);else mem=customMem;drawMem();drawAll();lamps();drawWires();
 say(msg||'한 단계를 누르면 PC가 가리키는 0번 줄의 명령부터 읽어요.');log(custom?'직접 고른 명령':`메모리 로드 ${task.op}: A=${B(sw.a)}, B=${B(sw.b)}`)}

tasks.forEach((t,i)=>$('task').add(new Option(`${String(i+1).padStart(3,'0')}. ${t.title}`,i)));
buildSwitches('a');buildSwitches('b');
$('task').onchange=()=>{task=tasks[+$('task').value];sw={a:task.a,b:fixB(task.op,task.b)};if(custom)customMem[customMem.findIndex(x=>ins[x]==='CALC'||isAlu(ins[x]))]=opcode(task.op);reset(`${task.title} 작업을 불러왔어요. 한 단계를 눌러 보세요.`)};
document.addEventListener('click',e=>{const t=e.target.closest('.tog');if(!t)return;const k=t.dataset.k;sw[k]^=1<<t.dataset.i;reset(`입력 ${k.toUpperCase()}를 ${ro(sw[k])} 바꿨어요. 처음부터 실행해요.`)});
$('mem').onchange=e=>{const s=e.target;if(!s.dataset.addr)return;customMem[+s.dataset.addr]=CODE[s.value];reset(`${s.dataset.addr}번 줄을 ${s.value}로 바꿨어요. 처음부터 실행해요.`);$('mem').querySelector(`[data-addr="${s.dataset.addr}"]`).focus()};
$('edit').onclick=()=>{custom=!custom;$('edit').setAttribute('aria-pressed',custom);$('edit').textContent=custom?'작업 명령으로 돌아가기':'명령 직접 고르기';document.body.classList.toggle('custom',custom);if(custom)customMem=[...program(task),0,0,0];reset(custom?'메모리 줄마다 명령을 골라 보세요. 계산 순서를 바꾸면 결과가 어떻게 되는지 볼 수 있어요.':null)};
$('step').onclick=()=>{stop();step()};
$('run').onclick=()=>{if(running)return stop();if(cpu.halt)reset();running=true;$('run').textContent='멈춤';loop()};
$('reset').onclick=()=>reset();
document.querySelectorAll('.speed button').forEach(b=>b.onclick=()=>{speed=+b.dataset.v;document.querySelectorAll('.speed button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('logbtn').onclick=()=>$('logdlg').showModal();
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{finish();drawWires()},100)});
reset();document.fonts&&document.fonts.ready.then(drawWires);

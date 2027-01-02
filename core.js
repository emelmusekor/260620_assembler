// 작업 목록, 메모리, 계산, 한 단계 실행. 화면 코드는 app.js에 있습니다.
const B=n=>(n&15).toString(2).padStart(4,'0');
const ops=['ADD','SUB','MUL','DIV','MOD','INC','DEC','SHL','SHR','AND','OR','XOR','NOT','EQ','GT','LT','MAX','MIN','CARRY','BORROW','POPC','DICE','ROUND'];
const base=['두 수 더하기|ADD|3|5','두 수 빼기|SUB|9|4','두 수 곱하기|MUL|3|4','몫 구하기|DIV|13|3','나머지 구하기|MOD|13|3','1 증가|INC|7|1','1 감소|DEC|7|1','왼쪽 시프트|SHL|6|1','오른쪽 시프트|SHR|9|1','AND 마스크|AND|13|3','OR 비트 켜기|OR|8|2','XOR 차이 검출|XOR|10|12','NOT 반전|NOT|10|0','동등 비교|EQ|7|7','A>B 비교|GT|9|4','A<B 비교|LT|4|9','최댓값 선택|MAX|4|9','최솟값 선택|MIN|4|9','자리올림 플래그|CARRY|9|8','자리빌림 플래그|BORROW|4|9','1의 개수 세기|POPC|11|0','주사위 매핑|DICE|9|0','정수 반올림|ROUND|13|4'];
const tasks=base.map(s=>{let[a,b,c,d]=s.split('|');return{title:a,op:b,a:+c,b:+d}});while(tasks.length<100){let i=tasks.length,op=ops[i%ops.length];tasks.push({title:`데이터패스 연습 ${i+1}: ${op}`,op,a:(i*3)%16,b:(i*5+1)%16})}
const ins={0:'NOP',1:'LDA',2:'LDB',3:'ADD',4:'SUB',5:'AND',6:'OR',7:'OUT',8:'MUL',9:'DIV',10:'CALC',15:'HLT'};
const ALU_OPS=['ADD','SUB','MUL','DIV','AND','OR','CALC'],UNARY=['INC','DEC','SHL','SHR','NOT','POPC','DICE'];
const isAlu=op=>ALU_OPS.includes(op);
function opcode(op){return{ADD:3,SUB:4,AND:5,OR:6,MUL:8,DIV:9}[op]||10}
function calc(op,a,b){a&=15;b&=15;let r=0,n='';switch(op){case'ADD':r=a+b;break;case'SUB':r=a-b;break;case'MUL':r=a*b;break;case'DIV':r=b?Math.floor(a/b):0;n=b?`나머지 ${a%b}`:'0으로 나눔';break;case'MOD':r=b?a%b:0;break;case'INC':r=a+1;break;case'DEC':r=a-1;break;case'SHL':r=a<<1;break;case'SHR':r=a>>1;break;case'AND':r=a&b;break;case'OR':r=a|b;break;case'XOR':r=a^b;break;case'NOT':r=(~a)&15;break;case'EQ':r=a===b?1:0;break;case'GT':r=a>b?1:0;break;case'LT':r=a<b?1:0;break;case'MAX':r=Math.max(a,b);break;case'MIN':r=Math.min(a,b);break;case'CARRY':r=a+b>15?1:0;break;case'BORROW':r=a<b?1:0;break;case'POPC':r=B(a).split('').filter(x=>x==='1').length;break;case'DICE':r=a%6+1;break;case'ROUND':{let u=Math.max(1,b);r=Math.floor((a+Math.floor(u/2))/u)*u;break}default:r=a+b}if(!n&&(r>15||r<0))n='4비트로 잘림';return{raw:r,val:r&15,n}}
function program(t){return[1,2,opcode(t.op),7,15]}
function fixB(op,b){return(op==='DIV'||op==='MOD')&&!b?1:b}
function newCpu(a){return{pc:0,ir:0,a:0,b:0,acc:0,out:0,input:a,alu:0,phase:0,halt:false,aluDone:false}}
// 한 단계(T0~T3) 실행. sw={a,b} 입력 스위치, taskOp=CALC가 할 계산, end=이 주소에 이르면 멈춤
function stepCpu(c,mem,sw,taskOp,end=16){
const ev={phase:c.phase,op:'',pc:c.pc};if(c.halt)return null;
if(c.phase===0){c.ir=mem[c.pc]||0;c.aluDone=false;ev.op=ins[c.ir];c.phase=1;return ev}
const op=ev.op=ins[c.ir];
if(c.phase===1){c.phase=2;return ev}
if(c.phase===2){if(op==='LDA'){c.input=sw.a;c.a=c.input}else if(op==='LDB'){c.input=sw.b;c.b=c.input}else if(isAlu(op)){ev.alu=op==='CALC'?taskOp:op;const r=calc(ev.alu,c.a,c.b);c.alu=r.val;ev.note=r.n;c.aluDone=true}c.phase=3;return ev}
if(isAlu(op))c.acc=c.alu;if(op==='OUT')c.out=c.acc;if(op==='LDA')c.input=sw.b;
if(op==='HLT')c.halt=true;else{c.pc=(c.pc+1)&15;if(c.pc===end%16){c.halt=true;ev.end=true}}c.phase=0;return ev}
if(typeof module!=='undefined')module.exports={B,tasks,ins,calc,opcode,program,fixB,newCpu,stepCpu,isAlu,UNARY};

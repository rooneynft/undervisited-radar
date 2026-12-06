const fs=require("fs"),{log,exp,min,max,sqrt}=Math;
const L=v=>log(v>0?v:1e-9),M=a=>a.reduce((s,v)=>s+v,0)/a.length||0,
C=(v,l,h)=>min(max(v,l),h),
D=a=>{let s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length?s.length%2?s[m]:(s[m-1]+s[m])/2:0},
S=y=>{let n=y.length,x=0,s=0,q=0,r=0,d;for(let i=0;i<n;i++){x+=i;s+=y[i];q+=i*i;r+=i*y[i]}d=n*q-x*x;return n<2||!d?0:(n*r-x*s)/d},
MU=[4.6485,4.5424,4.0795,0.11,0.0429,0.4156,0.0525,2.4599,3.5728,2.2917,0.8523,8.0603,0.2675,0.4095,0.1974,0.1577],
SD=[1.4777,1.4301,1.9221,0.1805,0.2589,0.301,0.0298,0.6201,1.5817,2.6563,0.2877,1.315,0.6121,0.1732,0.3063,0.3885],
W=[0.534,0.4259,-0.0199,-0.2255,0.1446,0.0397,0.3172,0.3291,-0.2906,-0.5582,-0.1808,0.1338,0.657,0.6143,0.5448,0.1214],
WR=[0.7036,0.7442,0.1029,-0.4979,-0.1098,-0.0021,0.0528,0.0878,-0.0181,-0.222,-0.6289,-0.107,0.3648,0.3553,0.2868,-0.0632,8.0082];
const I=process.env.MAKEFUN_INPUT_DIR||"/input",O=process.env.MAKEFUN_OUTPUT_DIR||"/output",
n=fs.readdirSync(I).filter(x=>x.endsWith(".in")).sort()[0],
G=JSON.parse(fs.readFileSync(I+"/"+n,"utf8")).games||[];
let B=G.filter(g=>g.visits>=25e3);if(!B.length)B=G;
let a=0,b=0;for(const g of B){a+=M(g.daily_visits.slice(0,3));b+=M(g.daily_visits.slice(-3))}
let t=a>0?(b-a)/a:0,R=[];
if(t>=-0.08){
let E=G.filter(g=>g.visits<25e3).map(g=>{
let d=g.daily_visits,m=d.length,md=D(d),cp=md>0?4*md:1/0,w=d.map(v=>min(v,cp)),
l3=M(w.slice(-3)),l7=M(w.slice(-7)),m7=D(w.slice(-7)),f7=M(w.slice(0,7)),
p3=M(m>=6?w.slice(-6,-3):w.slice(0,3)),
y=w.map(v=>log(max(v,1))),sa=S(y),h=m>>1,s1=S(y.slice(0,h)),s2=S(y.slice(h)),
my=M(y),o=my-sa*(m-1)/2,r=0,q=0,z=0,mx=0,up=0;
for(let i=0;i<m;i++){let e=y[i]-(sa*i+o);r+=e*e;q+=(y[i]-my)*(y[i]-my);z+=d[i]>0;mx=max(mx,d[i]);up+=i&&d[i]>d[i-1]}
let F=[L(l3+1),L(l7+1),L(m7+1),C(sa,-.2,.5),C(s2-s1,-.5,.5),q>0?1-r/q:0,g.visits?min(g.favorites/g.visits,.3):0,L(g.avg_session_min),L(g.days_since_release),min(md>0?mx/md:0,10),z/14,L(g.visits+1),f7>0?L(l3/f7+.1):0,up/max(m-1,1),l7>0?L(l3/l7+.1):L(.1),p3>0?L(l3/p3+.1):0],
u=-4.7432,pr=WR[16];for(let i=0;i<16;i++){let z=(F[i]-MU[i])/SD[i];u+=W[i]*z;pr+=WR[i]*z}
let p=1/(1+exp(-u)),lp=L(C(p,1e-6,1-1e-6)),lr=L(C(exp(pr)/max(1e5-g.visits,1),1e-3,1e3));
return{id:g.id,lp,cp:lr+F[15]+.5*F[4]}});
let ml=M(E.map(e=>e.lp)),sl=sqrt(M(E.map(e=>(e.lp-ml)*(e.lp-ml))))||1,
mc=M(E.map(e=>e.cp)),sc=sqrt(M(E.map(e=>(e.cp-mc)*(e.cp-mc))))||1;
E.forEach(e=>e.s=(e.cp-mc)/sc+(e.lp-ml)/sl);
E.sort((x,y)=>y.s-x.s||(x.id<y.id?-1:x.id>y.id?1:0));
R=E.slice(0,t>0.2?10:t>0?5:3).map(e=>e.id)}
fs.mkdirSync(O,{recursive:true});
fs.writeFileSync(O+"/"+n.slice(0,-3)+".out",JSON.stringify({ranked:R})+"\n");

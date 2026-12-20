// Langit Nusantara • deterministic scene renderer. Logical stage 540 x 960.
const {sin:S,cos:C,PI,abs,max,min}=Math, tau=2*PI, sat=x=>min(1,max(0,x)), ease=x=>sat(x)**2*(3-2*sat(x)), frac=x=>x-Math.floor(x), R=i=>frac(S(i*157.37+19)*13571)
const navy='#09172c',ice='#66efff',gold='#ffca59',white='#fff6db',red='#fc4d3d'
export function draw(g,t,sky,captions){
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 function gradient(x,y,X,Y,...a){const l=g.createLinearGradient(x,y,X,Y);a.forEach((c,i)=>l.addColorStop(i/(a.length-1),c));return l}
 function glow(x,y,r,c){let l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00');rect(x-r,y-r,2*r,2*r,l)}
 function oval(x,y,w,h,c){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill()}
 function path(p,c,w=0){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.closePath();g.fillStyle=c;g.fill()}}
 function group(x,y,s,r,fn){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);fn();g.restore()}
 function label(txt,x,y,f,c=white,align='center',font='Arial'){g.font='bold '+f+'px "'+font+'"';g.textAlign=align;g.fillStyle=c;g.fillText(txt,x,y,490)}
 function jet(x,y,size,yaw,pitch,roll,enemy=false,power=1){
 if(x<-size||x>540+size||y<-size||y>960+size)return
 const faces=[],a=C(yaw),b=S(yaw),h=C(pitch),k=S(pitch),m=C(roll),n=S(roll)
 function project([X,Y,Z]){
  let u=X*a+Z*b,v=Z*a-X*b,q=Y*h-v*k,d=Y*k+v*h,l=size/(1-d/430)/100
  return [x+(u*m-q*n)*l,y+(u*n+q*m)*l,d]
 }
 function face(c,...v){let p=v.map(project);faces.push([p.reduce((s,e)=>s+e[2],0)/p.length,c,p.flatMap(e=>e.slice(0,2))])}
 const main=enemy?'#344257':'#163d68',bright=enemy?'#758295':'#376699',trim=enemy?'#ca5945':gold
 const A=[0,0,111],B=[0,-17,14],D=[0,-10,-72],F=[0,15,8]
 for(let i of [-1,1]){
 const l=[i*16,1,34],e=[i*18,2,-68],w=[i*94,2,-55],j=[i*87,3,-72]
 face(main,l,w,j,e);face(bright,l,[i*19,-4,-40],w)
 face(trim,[i*21,-2,24],[i*91,1,-54],[i*25,-4,7],[i*37,-4,-2])
 face(enemy?'#abb9c9':white,[i*63,0,-22],w,j,[i*65,0,-59])
 face(red,[i*79,-1,-40],w,j,[i*79,0,-68])
 face(main,[i*8,1,-52],[i*43,0,-87],[i*13,2,-85])
 face(bright,[i*13,-5,-42],[i*32,-44,-77],[i*31,-44,-88],[i*14,-6,-80])
 face(trim,[i*28,-37,-71],[i*32,-44,-77],[i*31,-44,-88],[i*28,-37,-86])
 face(i>0?main:bright,A,B,l);face(main,A,l,F);face('#0b223e',F,l,e,[0,9,-74])
 face(i>0?bright:main,l,B,D,e);face(trim,A,[i*14,-3,30],[i*16,0,27])
 face(enemy?'#ff6645':'#f6d590',[0,-10,69],[i*10,-15,22],[0,-29,18])
 face('#163246',[0,-29,18],[i*10,-15,22],[i*8,-17,-6],[0,-19,-13])
 face('#85dbef',[0,-10,69],[0,-29,18],[i*4,-23,25])
 face('#081327',D,e,[0,10,-74])
 }
 function thrust(){
 for(let i of [-1,1]){
 let [u,v]=project([i*10,1,-75]),[U,V]=project([i*10,2,-76-power*(60+8*S(t*51))])
 let f=enemy?'#ff674b':'#28daff'
 if(power>0){let grad=gradient(u,v,U,V,'#ffffff',f+'ad',f+'00')
 path([u,v,U,V],grad,size*.116);glow(u,v,size*.36,f+'cc');oval(u,v,size*.061,size*.057,white)}
 }}
 if(a>0)thrust()
 faces.sort((l,r)=>l[0]-r[0])
 for(let [,c,p] of faces){path(p,c);path(p,c,.35)}
 if(a<=0)thrust()
 }
 function fleet(count,y,scale=1,drift=1){
 for(let i=0;i<count;i++){
 let z=.18+.86*(i/count)**2,x=frac(R(i)+drift*t*.055*z)*840-150,Y=y+R(i+90)*390+S(t+i)*10
 group(x,Y,z*scale,.16*S(i+1)+.09,()=>{path([-48,12,-7,-3,2,-24,9,-2,49,12,16,11,12,19,-11,19,-17,10],'#101e31');rect(-7,12,13,2,'#ff7454')})
 }}
 function skies(warm=false,dy=0){
 g.drawImage(sky[+warm],-505+95*S(t*.29),-390+dy,1350,1350)
 glow(383+95*S(t*.29),535+dy,295,warm?'#ffb75266':'#18a7f733')
 }
 function rain(){
 for(let i=0;i<240;i++){let y=frac(R(i)+t*(1+R(i+700)))*1000-40,x=frac(R(i+14)-y*.00032)*600-30;path([x,y,x-7,y+22],i%5?'#b7dbef44':'#b7dbef77',.4+R(i+6))}
 }
 function bolt(x,y,len,seed){
 let p=[x,y]
 for(let i=1;i<=18;i++)p.push(x+R(seed+i)*44-22-i*3,y+len*i/18)
 path(p,'#3ea8ff55',12);path(p,ice,3);path(p,'#fcfbff',1)
 }
 function ocean(y,light=false){
 rect(0,y,540,960-y,gradient(0,y,0,960,light?'#77c1bd':'#286284','#0f3e5b','#051932'))
 for(let i=1;i<230;i++){
 let z=frac(R(i)+t*.05)**2,X=R(i+51)*650-50+S(t*2+i)*10,Y=y+z*(960-y)
 path([X,Y,X+35*z,Y-4*z,X+60*z+5,Y],abs(X-300)<63&&light?'#ffd47caa':'#a2efff55',.5+z*2)}
 }
 function burst(x,y,time,r=1){
 if(time<0||time>1.6)return
 group(x,y,r,0,()=>{
 for(let i=0;i<20;i++){let d=(1-Math.exp(-time*5))*R(i)*86,X=C(i)*d,Y=S(i)*d-time*40
 oval(X,Y,1+time*23,1+time*22,'#132039'+Math.floor(180*(1-time/1.6)).toString(16).padStart(2,'0'))}
 if(time<.8){glow(0,0,174,'#ff5b1edb')
 for(let i=0;i<22;i++){let d=R(i)*time*142,s=38*(1-time/.8)
 oval(C(i)*d,S(i)*d,s,s,i%2?'#ff8b24':'#ffc446');path([C(i)*d*2,S(i)*d*2,C(i)*d*2.4,S(i)*d*2.4+time*10],gold,2)}
 glow(0,0,105,'#fffecd');if(time<.11)rect(-600,-960,1200,1920,'#ffecd859')}
 })}


 function portrait(x,y,s,who,talk=false){
 let pilot=who==='Arga',kid=who==='Anak',hale=who==='Hale',skin=hale?'#f7ca9c':'#dd8c51'
 group(x,y+2*S(t*4),s,.023*S(3*t)+(kid?-.2:0),()=>{
 path([-151,244,-121,119,-54,83,53,83,126,122,154,244],gradient(-130,0,140,0,'#37627a','#0c233c','#05162a'))
 path([-103,116,-61,92,-35,100,-53,242,-79,242],pilot?'#697f77':gold)
 path([102,116,61,92,35,100,53,242,79,242],pilot?'#536360':gold)
 for(let i of [-1,1]){rect(i*74-18,139,35,21,navy);rect(i*74-14,144,27,10,'#bfd4cd')}
 oval(0,1,103,116,pilot?gold:navy)
 oval(1,0,100,114,gradient(-102,-40,92,50,'#517394',navy,'#01091a'))
 oval(0,8,86,96,gradient(-84,0,81,31,'#ffe196',skin,'#924239'))
 oval(0,68,39,19,'#be674538')
 if(kid){path([-112,116,-61,86,0,110,54,82,104,115,15,161],red);path([-112,116,0,146,104,115,0,171],white)}
 if(pilot){
 path([-99,-12,-88,-72,-51,-105,0,-112,56,-97,94,-56,99,-8,65,-35,-65,-35],gradient(-92,0,50,-40,'#4688aa','#10213e'))
 path([-22,-109,0,-113,22,-109,8,-40,-7,-40],gold)
 for(let i of [-1,1]){oval(i*93,13,18,44,'#132944');rect(i*93-4,-4,9,34,ice)}
 }else if(kid){
 path([-90,1,-100,-74,-75,-65,-90,-105,-36,-95,-14,-127,67,-98,97,-45,85,-4,36,-56,45,-28,-22,-48,-68,-24],'#231a22')
 path([-101,-49,0,-64,92,-51,90,-37,-35,-41,-95,-22],red)
 path([-90,-38,-160,-19+14*S(8*t),-230,-36+19*C(t*6),-187,-44,-134,-46],red)
 }else{
 path([-98,-34,-125,-93,-64,-121,54,-124,119,-87,92,-31],hale?'#435769':white)
 rect(-96,-65,191,28,navy);path([-100,-43,99,-43,73,-24,-66,-24],gold)
 path([-30,-92,0,-80,30,-92,22,-72,0,-63,-22,-72],gold)
 }
 for(let i of [-1,1]){
 let X=i*36,Y=11,blink=1-.98*max(0,1-abs(frac(t*.36)-.5)*32)
 group(X,Y,1,0,()=>{g.scale(1,blink);oval(0,0,24,kid?29:19,white);oval(5*S(1.7*t)+3,kid?-9:-2,13,17,'#291e2a');oval(6*S(1.7*t)+6,kid?-14:-8,4,5,'#fff')})
 path([i*65,-21,i*45,-22,i*13,kid?-29:-9],'#321c24',8)
 }
 path([-4,18,-10,36,3,39],'#964735',3)
 if(talk||kid)oval(2,59,kid?8:18,kid?10:3+10*abs(S(15*t)),'#481e2a')
 else path([-18,62,3,57,22,59],'#471f23',4)
 if(pilot){
 path([-86,-31,83,-31,77,29,35,39,0,22,-32,39,-78,29],'#3fcfff33')
 path([-66,-28,-30,-28,-62,24,-78,17],'#dcffff54')
 path([95,25,76,62,28,70],navy,6);oval(24,70,12,7,navy)
 }
 if(!kid&&!pilot){path([-45,56,-12,39,0,44,12,39,45,56,5,51,-5,51],hale?'#d5c6b3':'#463333')}
 glow(-92,0,96,hale?'#37dfff77':'#ffad4255')
 })
 }
 function tower(x,y,s){
 group(x,y,s,0,()=>{path([-67,0,-65,-21,-20,-32,-11,-200,10,-200,20,-32,65,-21,69,0],navy)
 path([-15,-64,-10,-197,-3,-197,-5,-64],'#5382a8');rect(-23,-209,46,12,navy)
 path([-6,-211,-13,-226,1,-247,4,-232,11,-235,9,-216,2,-210],gold);glow(0,-224,32,'#ffb4466e')})
 }
 function city(y,black){
 for(let j=0;j<2;j++)for(let i=0;i<14;i++){
 let a=i+j*31,x=i*49-64+S(.7*t)*13*(j+1),w=47,h=56+R(a)*239-j*65
 if(abs(x-225)<54)h=80
 rect(x,y-h,w,h,j?'#091528':'#233750');rect(x,y-h,7,h,'#385270')
 if(!black||t<54.4+R(a)*1.65)for(let k=0;k<h/20-1;k++)rect(x+11,y-h+8+k*20,31,4,k%4?ice:gold)
 rect(x+18,y-h-3,4,4,red)
 }
 tower(260,y,1.4)
 }
 function titan(x,y,s){
 group(x,y,s,.034*S(t),()=>{
 for(let j=4;j>=0;j--){
 let w=127+j*50,Y=79-j*30
 path([-w,Y-19,-w*.64,Y-37,w*.64,Y-37,w,Y-19,.85*w,Y+22,0,Y+65,-.85*w,Y+22],gradient(0,Y-26,0,Y+70,'#44627b','#101e33','#020918'))
 for(let i=-16;i<=16;i++){
 let X=w*i/18,z=Y+38-abs(i)*2.3
 rect(X,z,w/23,3,i%3?ice:gold);rect(X,z+7,4,2,'#f9ae41')}
 }
 path([-336,-61,-90,-140,0,-168,90,-140,336,-61,176,-56,0,-20,-180,-55],gradient(0,-160,0,-40,'#7594a8','#152337'))
 for(let i of [-1,1]){
 path([0,-159,i*91,-112,i*295,-65,i*87,-82],'#324359')
 path([i*321,-60,i*166,-47,i*61,-20],ice,3)
 path([i*70,-100,i*102,-185,i*115,-191,i*109,-80],'#172b45')
 rect(i*110,-190,4,5,red);glow(i*110,-188,24,'#FF3725aa')
 }
 path([-64,-110,0,-169,64,-110,45,4,0,126,-45,4],gradient(-57,0,58,0,'#42596d','#17293b','#091322'))
 oval(0,-19,40,19,navy);oval(0,-19,32,7,ice);glow(0,-19,73,'#2baaffcc')
 }) }
 function seaTemple(u){
 rect(0,0,540,960,gradient(0,0,0,960,'#14648c','#02263b','#010b1b'))
 for(let i=0;i<11;i++)path([i*64,-10,i*64+30,-10,i*88-310,830],'#51efff0b')
 glow(270,430,410,'#0af1ff76')
 for(let j=0;j<7;j++){
 let w=46+j*34,y=375+j*77
 rect(270-w,y,w*2,94,'#0b2030');rect(267-w,y,w*2+6,10,'#237287')
 for(let i=-j;i<=j;i++)rect(257+i*55,y-37,26,36,'#0c293a')
 path([270-w,y,270-w+36,y-20,270+w-36,y-20,270+w,y],'#164257')
 }
 for(let i=0;i<130;i++)oval(R(i)*540,frac(R(i+11)-t*.08)*960,1,1,'#9dfbffaa')
 group(270,425,1+u*.36,0,()=>{
 g.scale(1,.02+ease(u*2));oval(0,0,144,81,navy);oval(0,0,125,63,ice);oval(0,0,63,63,'#006095')
 for(let i=0;i<70;i++)path([C(i)*30,S(i)*30,C(i)*60,S(i)*60],ice,1)
 oval(0,0,28,58,navy);oval(-20,-22,14,12,white);glow(0,0,179,'#35eaff65')})
 }


 const marks=[0,3,7,12,18,23,27,32,37,43,50,54,58,63,68,72,76,82,86,89,90]
 let j=marks.findIndex(x=>x>t)-1,u=t-marks[j],p=u/(marks[j+1]-marks[j])
 const flash=[3.1,32.45,39,45,54.3,64.6,66].some(v=>t>=v&&t<v+.115)
 skies(j===0||j===4||j===5||j===6||j===16)
 if(flash)bolt(380,0,577,j)
 if(j<=1){
 let dy=j===0?ease((u-1.6)/1.4)*496:0
 fleet(j?92:33,j?89+60*p:20+dy,.76+.36*p,1)
 if(!j){
 ocean(628+dy,true)
 path([0,805+dy,540,706+dy,540,960,0,960],'#c18b5d')
 portrait(212,512+dy,2.15-.3*p,'Anak')
 path([0,-260+u*450,540,-450+u*450,540,-235+u*450,0,-70+u*450],'#00122a88')
 }else{
 ocean(844)
 fleet(46,290-p*210,1.24,.65)
 for(let i=0;i<3;i++)jet(800-(u-i)*407,610-i*148,84+37*i,-1.1,-.26,-.27,true)
 }
 }else if(j===2||j===3||j===14){
 rect(0,0,540,960,gradient(0,0,0,960,'#030d1b','#194463','#040f21'))
 for(let i=0;i<9;i++){
 let x=i%3*182,y=136+Math.floor(i/3)*170
 rect(x,y,177,165,'#04142a')
 if(j===14&&u>i*.37||j===3&&u>3.7)continue
 for(let k=1;k<9;k++){rect(x+k*18,y,1,165,'#16415a');rect(x,y+k*18,177,1,'#16415a')}
 for(let k=0;k<9;k++)path([x+R(i+k)*156,y+R(k)*120,x+R(i+k)*156+24,y+R(k)*120+7],j===14?red:ice,2)
 }
 if(j===2){
 portrait(292,352,1.04+p*.21,'Hale',true)
 rect(142,185,301,424,'#28ccff31')
 for(let i=0;i<110;i++)rect(142,185+i*3.9,301,1,'#0be6ff55')
 label('AEGIS    /    HALE',290,155,19,ice)
 rect(130,611,319,64,'#621b27');label(u<1?'24 : 00 : 00':'23 : 59 : '+(60-Math.floor(u)),290,655,39,white)
 oval(-68,670,198,301,navy)
 }else{
 portrait(258+20*S(u),412,2.33+.25*p,'Raka',j===14&&u>3.3)
 if(j===3&&u>3.7)rect(0,0,540,960,'#010b1c77')
 }
 glow(491,196,391,'#ff221a'+(S(t*7)>0?'89':'26'))
 }else if(j<=6){
 if(j===4||j===5){
 for(let i=0;i<4;i++){
 let x=i%2?445:95
 path([x-220,840,x-110,305,x,120+R(i)*98,x+118,311,x+190,810],'#173438')
 }
 rect(0,647,540,313,gradient(0,647,0,960,'#629498','#193045','#071628'))
 let open=j===5?1:ease((u-.45)/4),w=210*open
 rect(270-w,310,w*2,341,'#020d1c')
 for(let i of [-1,1]){
 let x=270+i*w
 rect(x-5,302,10,355,gold)
 for(let k=0;k<8;k++)rect(x-14,343+k*38,28,6,ice)
 path([270+i*39,650,270+i*240,960],gold,5)
 }
 for(let i=0;i<135;i++){
 let x=(i%2?465:3)+R(i)*75,y=166+frac(R(i+1)+t*.86)*487
 rect(x,y,3,55+R(i+3)*48,'#aeffff7a')
 }
 for(let i=0;i<40;i++)oval(R(i)*540,657+S(i+t)*18,55,28,'#b6ecf229')
 for(let d of [-1,1])for(let i=0;i<32;i++){
 let x=270+d*(260-R(i)*39),Y=208+i*13
 path([x,Y,x+d*67,Y-44,x+d*43,Y+69,x-d*8,Y+22],i%3?'#174335':'#376543')
 }
 if(j===4){jet(270,588,72*open,0,.04,0);glow(270,552,132*open+.1,'#26d9ff77')}
 else{
 jet(270-90*p,561-130*p,102+238*p*p,-.13-.42*p,.09+p*.18,-.1*p)
 glow(283,649,122,'#52daff99')
 }
 }else{
 for(let i=0;i<9;i++){let x=i*90-120,h=R(i)*167;path([x-207,679,x,383+h+162*p,x+207,689],i%2?'#395f4a':'#204c44')}
 rect(0,659,540,310,'#73802c')
 for(let i=0;i<24;i++){
 let z=frac(i/24+t*.47)**2
 path([0,659+z*321,540,659+z*260],i%2?'#c2ac46':'#294e38',1+z*14)}
 for(let i=0;i<12;i++){
 let z=frac(R(i)+t*.38),x=270+(i%2?-1:1)*(100+z*230),y=659+z*z*286
 path([x,y,x-20*z,y+8*z,x+46*z,y+12*z],'#0a321f88')
 rect(x,y-68*z,6*z,68*z,'#402c1e')
 for(let k=0;k<7;k++)path([x,y-68*z,x+z*C(k)*33,y-68*z+S(k)*17*z,x+z*C(k)*56,y-47*z+S(k)*14*z],'#174126',6*z+.1)
 }
 for(let i=-1;i<=1;i++)jet(270+i*181,508-300*p+abs(i)*96,i?61:164-88*p,PI+.3*S(t*1.3),.19+.25*p,.32*S(t*1.7))
 }
 }else if(j<=9||j===16||j===18){
 ocean(817)
 let still=j===18,hero=j===16
 if(still){
 rect(0,0,540,960,'#409ca266')
 for(let i=0;i<13;i++)jet(70+R(i)*406,165+R(i+30)*392+p*p*194,25+R(i)*38,i%2?1:-1,-.08-p*.65,.4*S(i+t*.55),i%2,0)
 }else if(hero){
 glow(270,362,441,'#ffcd6ca1')
 for(let i=5;i>0;i--)for(let d of [-1,1])jet(270+i*d*46,450-i*48+384*(1-ease((u-i*.3)/2)),43,.14*d,.15,-d*.11)
 jet(270,524-46*p,131+52*p,.14*S(t*1.2),.15,.13*S(t*2))
 }else{
 if(j===7)fleet(31,88+p*135,.5)
 for(let i=0;i<6;i++){
 let a=i*1.05+.7*t
 jet(270+C(a)*(135+i*13),288+S(a)*166+(j===9?p*230:0),33+i*4,-.25*S(a),-.15,C(a)*.45,true)
 }
 for(let i=0;i<5;i++){let f=frac(i*.24+t*.9)
 path([R(i)*540,110+f*700,R(i)*540+39,159+f*700],i%2?red:gold,2)}
 for(let [at,x,y] of [[35.9,92,391],[38.55,387,318],[41.9,132,378],[45,452,445],[48,146,318]])burst(x,y,t-at)
 if(t>=45.6&&t<49.2){
 portrait(270,418,2.21+.07*S(8*t),'Arga',t>46)
 for(let i of [-1,1])path([270+i*153,0,270+i*238,230,270+i*232,810],navy,44)
 }else jet(270+S(t*2.14)*94,570+C(t*2)*65,134+26*S(t*2),j===7?PI+.32*S(t):.57*S(t*1.87),.13,.68*C(t*1.84))
 }
 }else if(j===10){
 ocean(536)
 group(229+u*26,534+9*S(t*4),1+.28*p,.058*S(t*2),()=>{
 path([-243,0,192,-21,139,60,-184,60],gradient(0,-14,0,49,'#54748b','#081829'))
 rect(-118,-57,167,54,'#273f58');rect(-71,-98,85,42,'#496477');rect(-62,-86,69,9,ice);rect(-40,-169,4,75,navy);rect(-65,-139,48,6,navy)
 path([52,-20,122,-44],navy,8)
 for(let i=0;i<42;i++)oval(R(i)*390-199,58+S(i+t*5)*11,14,6,'#bcffff9d')
 })
 burst(392,478,u-.52);burst(63,446,u-2)
 jet(-220+u*348,169+u*62,96,1.3,-.14,.3)
 }else if(j<=12){
 city(644,true)
 if(j===11) ocean(643)
 else{
 rect(0,644,540,316,gradient(0,644,0,960,'#27516c',navy))
 for(let i=-3;i<=3;i++)path([270,644,270+i*210,960],'#fb9a6155',4)
 burst(390,558,u-1.85);burst(122,571,u-3.68)
 jet(760-u*202,319+S(t*3)*28,51,-1.2,.03,.4,true)
 for(let i=0;i<3;i++)portrait(44+i*127+u*16,672+S(t*11+i)*5,.48+.12*i,'Arga')
 }
 rain();glow(16,531,231,'#ff3c266e')
 }else if(j===13){
 fleet(46,190,.36)
 titan(267,345+54*p,1.95-1.17*ease(p))
 jet(248+S(t)*80,659,113-90*ease(p),PI+.42,.2,-.19)
 rain()
 }else if(j===15){
 city(650,true)
 portrait(270,405,1.67+.67*p,'Arga')
 for(let i of [-1,1])path([270+i*140,0,270+i*253,332,270+i*212,760],navy,42)
 rect(0,719,540,241,navy);for(let i=0;i<16;i++)rect(16+i*34,740,18,6,i%4?ice:gold)
 }else if(j===17){
 ocean(0)
 for(let i=0;i<19;i++){
 let a=i*tau/19,P=[270,453]
 for(let k=1;k<=18;k++){
 let d=k*35*ease(u/3),b=a+.14*R(i*k)
 P.push(270+C(b)*d,453+S(b)*d)}
 path(P,'#06cfee66',11);path(P,ice,2)
 }
 glow(270,453,25+495*p,'#27efffea')
 if(u>.94){let w=ease((u-.94)/2)*70
 path([270-w,0,270+w,0,270+w*.55,462,270-w*.55,462],'#bdffffbd')
 glow(270,445,180,'#ffffff')}
 }else seaTemple(u)
 if([1,6,7,8,9,13,16,18].includes(j)){
 for(let i=0;i<19;i++){
 let z=.4+R(i)*.62,x=frac(R(i+7)+t*(j===18?.012:.11)*z)*1160-300,y=106+R(i+42)*640
 if(abs(y-456)<220&&x>100&&x<440)continue
 group(x,y,1,-.1,()=>{g.scale(1,.26);glow(0,0,z*236,'#b7eaff48')})
 }}
 if(flash)rect(0,0,540,960,'#abf5ff65')
 rect(0,0,540,960,gradient(0,0,0,960,'#0207159c','#030a1500','#030a1500','#020616eb'))
 label('PZ  /  CLIP',30,53,15,white,'left')
 label('FIKSI     +     2047',509,53,12,ice,'right')
 const title={0:'PESISIR NUSANTARA',2:'PUSAT KOMANDO',4:'HANGGAR GARUDA',6:'GARUDA-X',8:'ENAM MENGEJAR',10:'LAUT BANDA',11:'JAKARTA',13:'AEGIS TITAN',15:'KAPTEN ARGA',17:'ARUNIKA'}
 if(title[j]&&u<2.85){
 let y=112-10*ease(u/.38)
 rect(30,y-16,4,21,gold)
 label(title[j],45,y,18,white,'left')
 }
 let cap=captions.find(([a,b])=>a<=t&&t<b)
 if(cap){
 let str=cap[2].replace(/[.,!]+$/,'').toUpperCase()
 g.save()
 g.font='36px Anton';g.textAlign='center';g.lineJoin='round'
 g.strokeStyle='#020a19';g.lineWidth=7
 let y=792+7*(1-ease((t-cap[0])/.13))
 g.strokeText(str,270,y,468)
 g.fillStyle=t>=82?ice:gold;g.fillText(str,270,y,468);g.restore()
 }
 if(t>89.83)rect(0,0,540,960,'#000')
}




/* Visuels des pensées (dessins originaux Cogito). Généré depuis la planche du lot 2.
   Rendus côté serveur : les visuels de solution ne partent vers le joueur qu'une fois la pensée résolue. */
const NS='http://www.w3.org/2000/svg';
const ink='var(--ink)',cob='var(--cobalt)',sig='var(--signal)',mut='var(--muted)',surf='var(--surface)',line='var(--line)',soft='var(--soft)',match='var(--match)';

/* ---------- Visuels ---------- */
function vRebus(){
  return `<svg viewBox="0 0 320 170" role="img" aria-label="Un dé, un signe plus, et un éventail de cartes à jouer">
  <g transform="translate(30,35)">
    <rect width="96" height="96" rx="18" fill="${surf}" stroke="${ink}" stroke-width="4"/>
    ${[[24,24],[72,24],[48,48],[24,72],[72,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8" fill="${ink}"/>`).join('')}
  </g>
  <text x="160" y="96" text-anchor="middle" font-size="40" font-weight="800" fill="${sig}">+</text>
  <g transform="translate(240,140)">
    <g transform="rotate(-18)"><rect x="-32" y="-104" width="64" height="92" rx="8" fill="${surf}" stroke="${ink}" stroke-width="3"/><text x="-20" y="-82" font-size="16" fill="${ink}">♠</text></g>
    <g transform="rotate(0)"><rect x="-32" y="-108" width="64" height="92" rx="8" fill="${surf}" stroke="${ink}" stroke-width="3"/><text x="-20" y="-86" font-size="16" fill="${sig}">♥</text></g>
    <g transform="rotate(18)"><rect x="-32" y="-104" width="64" height="92" rx="8" fill="${surf}" stroke="${ink}" stroke-width="3"/><text x="-20" y="-82" font-size="16" fill="${sig}">♦</text><text x="0" y="-48" text-anchor="middle" font-size="30" fill="${sig}">♦</text></g>
  </g></svg>`;
}
const shC=(x,y)=>`<circle cx="${x}" cy="${y}" r="13" fill="${sig}"/>`;
const shT=(x,y)=>`<path d="M${x} ${y-14} L${x+14} ${y+11} L${x-14} ${y+11}Z" fill="${cob}"/>`;
const shS=(x,y)=>`<rect x="${x-12}" y="${y-12}" width="24" height="24" rx="3" fill="${ink}"/>`;
const opT=(x,y,o)=>`<text x="${x}" y="${y+7}" text-anchor="middle" font-size="22" font-weight="600" fill="${mut}">${o}</text>`;
function vSymbols(){
  const rows=[[shC,'+',shC,'+',shC,'30'],[shC,'+',shT,'+',shT,'20'],[shT,'+',shS,'+',shS,'9'],[shS,'×',shC,'−',shT,'?']];
  let s='';rows.forEach((r,i)=>{const y=28+i*44;
    s+=r[0](40,y)+opT(78,y,r[1])+r[2](116,y)+opT(154,y,r[3])+r[4](192,y)+opT(232,y,'=');
    s+=`<text x="276" y="${y+9}" text-anchor="middle" font-size="26" font-weight="800" fill="${r[5]==='?'?sig:ink}">${r[5]}</text>`;});
  return `<svg viewBox="0 0 320 196" role="img" aria-label="Quatre égalités de symboles : rond, triangle, carré">${s}</svg>`;
}
function stick(x1,y1,x2,y2,c){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
  return `<line x1="${x1+ux*3}" y1="${y1+uy*3}" x2="${x2-ux*3}" y2="${y2-uy*3}" stroke="${c||match}" stroke-width="6" stroke-linecap="round"/><circle cx="${x2-ux*5}" cy="${y2-uy*5}" r="5" fill="${sig}"/>`;
}
function segPos(x,y){const w=34,h=34;return {a:[x,y,x+w,y],b:[x+w,y,x+w,y+h],c:[x+w,y+h,x+w,y+2*h],d:[x,y+2*h,x+w,y+2*h],e:[x,y+h,x,y+2*h],f:[x,y,x,y+h],g:[x,y+h,x+w,y+h]};}
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function digit(x,y,d,hl){const P=segPos(x,y);return [...SEG[d]].map(s=>stick(...P[s],hl&&hl.includes(s)?cob:null)).join('');}
const eqSign=`<line x1="198" y1="56" x2="226" y2="56" stroke="${mut}" stroke-width="5" stroke-linecap="round"/><line x1="198" y1="72" x2="226" y2="72" stroke="${mut}" stroke-width="5" stroke-linecap="round"/>`;
function vMatch(){
  const s=digit(18,30,1)+stick(86,64,122,64)+stick(104,46,104,82)+digit(140,30,5)+eqSign+digit(246,30,2);
  return `<svg viewBox="0 0 300 130" role="img" aria-label="Égalité en allumettes : 1 plus 5 égale 2">${s}</svg>`;
}
const TRI={ax:160,ay:14,by:190,L:40,R:280,xs:[40,100,160,220,280],hs:[74,132,190]};
function triBase(){const {ax,ay,by,L,R,xs,hs}=TRI;let s='';
  xs.forEach(x=>s+=`<line x1="${ax}" y1="${ay}" x2="${x}" y2="${by}" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`);
  hs.forEach(y=>{const t=(y-ay)/(by-ay);s+=`<line x1="${ax+(L-ax)*t}" y1="${y}" x2="${ax+(R-ax)*t}" y2="${y}" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`;});
  return s;}
function vTriangles(){return `<svg viewBox="0 0 320 204" role="img" aria-label="Un grand triangle découpé par trois traits partant du sommet et deux traits horizontaux">${triBase()}</svg>`;}
function clockFace(cx,cy,r,nums,hDeg,mDeg){
  let s=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${surf}" stroke="${ink}" stroke-width="4"/>`;
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,l=i%5?4:11,top=i===0;
    s+=`<line x1="${cx+Math.sin(a)*(r-6)}" y1="${cy-Math.cos(a)*(r-6)}" x2="${cx+Math.sin(a)*(r-6-l)}" y2="${cy-Math.cos(a)*(r-6-l)}" stroke="${top?sig:(i%5?mut:ink)}" stroke-width="${top?5:(i%5?1.2:2.8)}"/>`;}
  if(nums) for(let n=1;n<=12;n++){const a=n*30*Math.PI/180;s+=`<text x="${cx+Math.sin(a)*(r-28)}" y="${cy-Math.cos(a)*(r-28)+6}" text-anchor="middle" font-size="16" font-weight="600" fill="${ink}">${n}</text>`;}
  const hand=(deg,len,w,c)=>{const a=deg*Math.PI/180;return `<line x1="${cx}" y1="${cy}" x2="${cx+Math.sin(a)*len}" y2="${cy-Math.cos(a)*len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;};
  return s+hand(hDeg,40,7,ink)+hand(mDeg,62,4,cob)+`<circle cx="${cx}" cy="${cy}" r="6" fill="${sig}"/>`;
}
function vMirror(){
  /* Horloge réelle à 9 h 35, sans chiffres, retournée comme dans un miroir : on voit 2 h 25. */
  return `<svg viewBox="0 0 320 210" role="img" aria-label="Une horloge sans chiffres vue dans un miroir, repère orange en haut">
   <rect x="52" y="6" width="216" height="198" rx="99" fill="${soft}" stroke="${cob}" stroke-width="3"/>
   <g transform="translate(320,0) scale(-1,1)">${clockFace(160,105,80,false,287.5,210)}</g>
   <path d="M98 42 L122 22 M108 60 L140 32" stroke="${surf}" stroke-width="5" stroke-linecap="round" opacity=".6"/></svg>`;
}
const PG={o:40,st:44};
function pathGrid(){const {o,st}=PG;let s='';
  for(let i=0;i<5;i++){s+=`<line x1="${o}" y1="${o+i*st}" x2="${o+4*st}" y2="${o+i*st}" stroke="${ink}" stroke-width="2.5"/><line x1="${o+i*st}" y1="${o}" x2="${o+i*st}" y2="${o+4*st}" stroke="${ink}" stroke-width="2.5"/>`;}
  return s;}
const pXY=(x,y)=>[PG.o+x*PG.st,PG.o+(4-y)*PG.st];
function pathMarks(){const [ax,ay]=pXY(0,0),[bx,by]=pXY(4,4),[fx,fy]=pXY(2,2);
  return `<circle cx="${fx}" cy="${fy}" r="11" fill="${sig}"/><path d="M${fx-5} ${fy-5}L${fx+5} ${fy+5}M${fx+5} ${fy-5}L${fx-5} ${fy+5}" stroke="${surf}" stroke-width="3" stroke-linecap="round"/>`
   +`<circle cx="${ax}" cy="${ay}" r="13" fill="${cob}"/><text x="${ax}" y="${ay+6}" text-anchor="middle" font-size="16" font-weight="800" fill="${surf}">A</text>`
   +`<circle cx="${bx}" cy="${by}" r="13" fill="${cob}"/><text x="${bx}" y="${by+6}" text-anchor="middle" font-size="16" font-weight="800" fill="${surf}">B</text>`;}
function vPaths(){return `<svg viewBox="0 0 256 256" role="img" aria-label="Quadrillage de 4 cases sur 4, A en bas à gauche, B en haut à droite, point interdit au centre">${pathGrid()+pathMarks()}</svg>`;}
const NET=[[0,0,'D'],[1,0,'E'],[1,1,'S'],[2,1,'C'],[2,2,'A'],[3,2,'R']];
function netSvg(hl){const c=52;let s='';
  NET.forEach(([x,y,l])=>{const h=hl&&hl[l];s+=`<rect x="${30+x*c}" y="${14+y*c}" width="${c}" height="${c}" fill="${h?h:surf}" stroke="${ink}" stroke-width="3"/><text x="${30+x*c+c/2}" y="${14+y*c+c/2+10}" text-anchor="middle" font-size="28" font-weight="800" fill="${ink}">${l}</text>`;});
  return s;}
function vCube(){return `<svg viewBox="0 0 268 186" role="img" aria-label="Patron de cube en escalier avec les lettres D, E, S, C, A, R">${netSvg({D:soft})}</svg>`;}
const GEARS=[[40,146,'A'],[96,146,'B'],[152,146,'C'],[208,146,'D'],[180,97.5,'E'],[180,41.5,'F']];
function gear(x,y,l,hl){
  return `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${hl?cob:ink}" stroke-width="7" stroke-dasharray="5.5 4.5"/><circle cx="${x}" cy="${y}" r="20" fill="${surf}" stroke="${hl?cob:ink}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="4" fill="${mut}"/><text x="${x}" y="${y-7}" text-anchor="middle" font-size="13" font-weight="800" fill="${hl?cob:ink}">${l}</text>`;
}
const arrowA=`<path d="M18 112 A34 34 0 0 1 62 112" fill="none" stroke="${sig}" stroke-width="3" stroke-linecap="round"/><path d="M55 104 L63 113 L52 116" fill="none" stroke="${sig}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
function vGears(){
  return `<svg viewBox="0 0 250 186" role="img" aria-label="Six engrenages A à F ; C, D et E se touchent tous les trois">${GEARS.map(([x,y,l])=>gear(x,y,l,l==='A'||l==='F')).join('')+arrowA}</svg>`;
}
const CG={"0,0":"P","0,1":"F","0,2":"S","0,3":"B","0,4":"C","1,0":"X","1,1":"G","1,2":"O","1,3":"I","1,4":"B","2,0":"W","2,1":"N","2,2":"B","2,3":"C","2,4":"T","3,0":"T","3,1":"C","3,2":"R","3,3":"E","3,4":"X","4,0":"T","4,1":"B","4,2":"I","4,3":"D","4,4":"K"};
const CO={o:44,st:44};const cXY=(x,y)=>[CO.o+x*CO.st,CO.o+4*CO.st-y*CO.st];
function coordGrid(extra){const {o,st}=CO,oy=o+4*st;let s='';
  for(let i=0;i<5;i++){s+=`<line x1="${o}" y1="${oy-i*st}" x2="${o+4*st}" y2="${oy-i*st}" stroke="${line}" stroke-width="1.5"/><line x1="${o+i*st}" y1="${oy}" x2="${o+i*st}" y2="${oy-4*st}" stroke="${line}" stroke-width="1.5"/>`;
    s+=`<text x="${o+i*st}" y="${oy+28}" text-anchor="middle" font-size="12" fill="${mut}">${i}</text><text x="${o-26}" y="${oy-i*st+4}" text-anchor="middle" font-size="12" fill="${mut}">${i}</text>`;}
  s+=`<line x1="${o}" y1="${oy}" x2="${o+4*st+16}" y2="${oy}" stroke="${ink}" stroke-width="2.5"/><line x1="${o}" y1="${oy}" x2="${o}" y2="${oy-4*st-16}" stroke="${ink}" stroke-width="2.5"/>`;
  s+=extra||'';
  for(const k in CG){const [x,y]=k.split(',').map(Number),[px,py]=cXY(x,y);s+=`<circle cx="${px}" cy="${py}" r="13" fill="${surf}" stroke="${line}"/><text x="${px}" y="${py+5}" text-anchor="middle" font-size="14" font-weight="700" fill="${ink}">${CG[k]}</text>`;}
  const [ox,oy2]=cXY(0,0);return s+`<circle cx="${ox}" cy="${oy2}" r="16" fill="none" stroke="${sig}" stroke-width="3"/>`;}
function vCoords(){return `<svg viewBox="0 0 270 270" role="img" aria-label="Grille de lettres sur un repère de 0 à 4">${coordGrid()}</svg>`;}

/* ---------- Schémas de solution ---------- */
function sSymbols(){
  const r=(f,v,y)=>f(60,y)+`<text x="96" y="${y+9}" font-size="24" font-weight="800" fill="${ink}">= ${v}</text>`;
  return `<svg viewBox="0 0 320 120" role="img" aria-label="Rond 10, triangle 5, carré 2, résultat 15">${r(shC,10,22)+r(shT,5,62)+r(shS,2,102)}
   <text x="210" y="58" text-anchor="middle" font-size="18" font-weight="600" fill="${mut}">2 × 10 − 5</text><text x="210" y="92" text-anchor="middle" font-size="30" font-weight="800" fill="${sig}">15</text></svg>`;
}
function sTriangles(){const {ax,ay,by,xs,hs}=TRI;
  const t=(hs[1]-ay)/(by-ay),x1=ax+(xs[1]-ax)*t,x2=ax+(xs[3]-ax)*t;
  return `<svg viewBox="0 0 320 204" role="img" aria-label="Un exemple de triangle surligné : deux traits du sommet et un trait horizontal"><path d="M${ax} ${ay} L${x1} ${hs[1]} L${x2} ${hs[1]}Z" fill="${sig}" opacity=".35"/>${triBase()}
   <line x1="${ax}" y1="${ay}" x2="${x1}" y2="${hs[1]}" stroke="${sig}" stroke-width="5" stroke-linecap="round"/><line x1="${ax}" y1="${ay}" x2="${x2}" y2="${hs[1]}" stroke="${sig}" stroke-width="5" stroke-linecap="round"/><line x1="${x1}" y1="${hs[1]}" x2="${x2}" y2="${hs[1]}" stroke="${cob}" stroke-width="5" stroke-linecap="round"/></svg>`;
}
function sMirror(){
  return `<svg viewBox="0 0 320 210" role="img" aria-label="La même horloge remise à l'endroit, avec les chiffres : 9 h 35">${clockFace(160,105,80,true,287.5,210)}</svg>`;
}
function sMatch(){
  const s=digit(18,30,7,'a')+stick(86,64,122,64)+digit(140,30,5)+eqSign+digit(246,30,2)
   +`<line x1="104" y1="46" x2="104" y2="82" stroke="${cob}" stroke-width="3" stroke-dasharray="3 5" stroke-linecap="round"/><path d="M98 40 Q80 4 56 22" fill="none" stroke="${cob}" stroke-width="2.5" stroke-linecap="round"/><path d="M62 14 L55 23 L66 25" fill="none" stroke="${cob}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 300 130" role="img" aria-label="Égalité corrigée : 7 moins 5 égale 2, l'allumette déplacée en bleu">${s}</svg>`;
}
function sPaths(){
  const n={};for(let x=0;x<5;x++)for(let y=0;y<5;y++){n[x+','+y]=(x===2&&y===2)?0:(x===0&&y===0)?1:((n[(x-1)+','+y]||0)+(n[x+','+(y-1)]||0));}
  let s=pathGrid();
  for(const k in n){const [x,y]=k.split(',').map(Number),[px,py]=pXY(x,y),end=(x===4&&y===4),bad=(x===2&&y===2);
    s+=`<circle cx="${px}" cy="${py}" r="${end?17:13}" fill="${end?sig:(bad?soft:surf)}" stroke="${bad?sig:cob}" stroke-width="2"/><text x="${px}" y="${py+5}" text-anchor="middle" font-size="${end?15:13}" font-weight="700" fill="${end?surf:(bad?sig:ink)}">${n[k]}</text>`;}
  return `<svg viewBox="0 0 256 256" role="img" aria-label="Chaque croisement porte le nombre de chemins pour l'atteindre ; 34 en B">${s}</svg>`;
}
function sCube(){return `<svg viewBox="0 0 268 186" role="img" aria-label="Patron : D et C de la même couleur, E et A, S et R">${netSvg({D:'rgba(255,90,54,.35)',C:'rgba(255,90,54,.35)',E:soft,A:soft})}</svg>`;}
function sGears(){
  const lab={A:'↻',B:'↺',C:'↻',D:'↺',E:'?',F:'?'};
  let s=GEARS.map(([x,y,l])=>gear(x,y,l,false)).join('');
  s+=GEARS.map(([x,y,l])=>`<text x="${x}" y="${y+16}" text-anchor="middle" font-size="16" font-weight="800" fill="${l==='E'||l==='F'?sig:cob}">${lab[l]}</text>`).join('');
  s+=`<path d="M152 146 L208 146 L180 97.5Z" fill="none" stroke="${sig}" stroke-width="3" stroke-dasharray="6 5"/>`;
  return `<svg viewBox="0 0 250 186" role="img" aria-label="Sens de chaque engrenage : C et D tournent en sens contraires, E ne peut suivre les deux">${s}</svg>`;
}
const CPATH=[[0,0],[1,2],[3,2],[1,3],[1,1],[4,2],[2,1],[3,3]];
function sCoords(){
  const pts=CPATH.map(([x,y])=>cXY(x,y).join(',')).join(' ');
  let extra=`<polyline points="${pts}" fill="none" stroke="${sig}" stroke-width="3" stroke-linejoin="round" opacity=".8"/>`;
  CPATH.slice(1).forEach(([x,y],i)=>{const [px,py]=cXY(x,y);extra+=`<circle cx="${px+13}" cy="${py-13}" r="8" fill="${sig}"/><text x="${px+13}" y="${py-9}" text-anchor="middle" font-size="10" font-weight="800" fill="${surf}">${i+1}</text>`;});
  return `<svg viewBox="0 0 270 270" role="img" aria-label="Le trajet tracé sur la grille, arrêts numérotés de 1 à 7">${coordGrid(extra)}</svg>`;
}
function sDrinks(){
  const R=[['1','David','jus'],['2','Anne','thé'],['3','Bruno','café'],['4','Chloé','eau']];
  return `<svg viewBox="0 0 300 172" role="img" aria-label="Classement : 1 David jus, 2 Anne thé, 3 Bruno café, 4 Chloé eau">${R.map((r,i)=>{const y=10+i*40,me=r[1]==='Anne';
    return `<rect x="10" y="${y}" width="280" height="34" rx="9" fill="${me?soft:surf}" stroke="${me?cob:line}" stroke-width="${me?2:1}"/><text x="30" y="${y+23}" font-size="15" font-weight="800" fill="${cob}">${r[0]}</text><text x="62" y="${y+23}" font-size="15" font-weight="600" fill="${ink}">${r[1]}</text><text x="276" y="${y+23}" text-anchor="end" font-size="15" font-weight="${me?800:500}" fill="${me?sig:mut}">${r[2]}</text>`;}).join('')}</svg>`;
}
function sLiars(){
  const row=(y,t,a,b,c)=>`<text x="10" y="${y}" font-size="13" font-weight="600" fill="${mut}">${t}</text>`+[a,b,c].map((v,i)=>`<rect x="${120+i*60}" y="${y-17}" width="52" height="24" rx="7" fill="${v?soft:'rgba(255,90,54,.18)'}"/><text x="${146+i*60}" y="${y}" text-anchor="middle" font-size="13" font-weight="700" fill="${v?cob:sig}">${v?'vrai':'ment'}</text>`).join('');
  return `<svg viewBox="0 0 310 104" role="img" aria-label="Les deux cas possibles ; Camille ment dans les deux">
   ${['Ada','Blaise','Camille'].map((n,i)=>`<text x="${146+i*60}" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="${ink}">${n}</text>`).join('')}
   ${row(52,'Cas 1',true,false,false)}${row(88,'Cas 2',false,true,false)}</svg>`;
}


export const VIS = { vRebus,vSymbols,vMatch,vTriangles,vMirror,vPaths,vCube,vGears,vCoords,sSymbols,sTriangles,sMirror,sMatch,sPaths,sCube,sGears,sCoords,sDrinks,sLiars };

// Herkent zegels in een grijsbeeld. Werkt volledig op de telefoon, zonder internet.
(function(R){
const B=7;
function grijs(d,n){const g=new Uint8ClampedArray(n);for(let i=0,j=0;i<n;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;return g}
function homografie(s,d){ // 4 punten s -> d
 const A=[];for(let i=0;i<4;i++){const[x,y]=s[i],[u,v]=d[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];if(Math.abs(A[c][c])<1e-9)return null;for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/A[c][c];if(f)for(let k=c;k<9;k++)A[r][k]-=f*A[c][k]}}
 return A.map((r,i)=>r[8]/r[i]).concat(1)}
const pas=(h,x,y)=>{const w=h[6]*x+h[7]*y+h[8];return[(h[0]*x+h[1]*y+h[2])/w,(h[3]*x+h[4]*y+h[5])/w]};
let MO=null,MG=null,MK=null,MP=null; // vast werkgeheugen, zodat er per beeld niets nieuws bij komt
function plaats(W,H){const n=W*H;if(!MO||MO.length!==n){MO=new Uint8Array(n);MG=new Uint8Array(n)}if(!MK||MK.length!==W)MK=new Int32Array(W);const m=2*(W+H)*3+16;if(!MP||MP.length<m)MP=new Int32Array(m)}
function drempel(g,W,H,q){const o=MO,K=MK;K.fill(0);let onder=0,boven=0; // K = som per kolom over het venster
 for(let y=0;y<H;y++){const b=Math.min(H,y+q+1),a=Math.max(0,y-q);while(onder<b){const r=onder*W;for(let x=0;x<W;x++)K[x]+=g[r+x];onder++}while(boven<a){const r=boven*W;for(let x=0;x<W;x++)K[x]-=g[r+x];boven++}
  const h=b-a,r=y*W;let s=0,d=0,c=0;for(let x=0;x<W;x++){const e=x+q+1<W?x+q+1:W,f=x-q>0?x-q:0;while(d<e)s+=K[d++];while(c<f)s-=K[c++];const n=h*(d-c);o[r+x]=(g[r+x]+6)*n<s?1:0}}
 for(let x=0;x<W;x++)o[x]=o[(H-1)*W+x]=0;for(let y=0;y<H;y++)o[y*W]=o[y*W+W-1]=0;return o}
const DX=[1,1,0,-1,-1,-1,0,1],DY=[0,1,1,1,0,-1,-1,-1];
let PN=0,PV=true,X0=0,X1=0,Y0=0,Y1=0,PA=0;const OF=new Int32Array(16),EX=new Int32Array(16),EY=new Int32Array(16);
function rand(o,gez,W,sx,sy,max){ // loopt de omtrek af en meet meteen maat en oppervlak
 const P=MP,s=sy*W+sx;for(let k=0;k<16;k++){EX[k]=DX[k&7];EY[k]=DY[k&7];OF[k]=EY[k]*W+EX[k]}
 let i=s,x=sx,y=sy,d=6,n=0,j=0,x0=sx,x1=sx,y0=sy,y1=sy,A=0,vol=true;
 do{P[j]=x;P[j+1]=y;j+=2;gez[i]=1;if(x<x0)x0=x;else if(x>x1)x1=x;if(y>y1)y1=y;else if(y<y0)y0=y;let e=d;const t=d+8;while(e<t&&!o[i+OF[e]])e++;if(e===t)break;const nx=x+EX[e],ny=y+EY[e];A+=x*ny-nx*y;i+=OF[e];x=nx;y=ny;d=(e+6)&7;if(++n>max){vol=false;break}}while(i!==s);
 PN=j;PV=vol;X0=x0;X1=x1;Y0=y0;Y1=y1;PA=A;return P}
function hoeken(P){const n=PN/2;let ax=P[0],ay=P[1];const ver=(px,py)=>{let m=-1,i=0;for(let k=0;k<n;k++){const v=(P[2*k]-px)**2+(P[2*k+1]-py)**2;if(v>m){m=v;i=k}}return i};
 let cx=0,cy=0;for(let k=0;k<n;k++){cx+=P[2*k];cy+=P[2*k+1]}cx/=n;cy/=n;const a=ver(cx,cy),c=ver(P[2*a],P[2*a+1]);ax=P[2*a];ay=P[2*a+1];const dx=P[2*c]-ax,dy=P[2*c+1]-ay;let b=-1,e=-1,mb=0,me=0;
 for(let k=0;k<n;k++){const v=(P[2*k]-ax)*dy-(P[2*k+1]-ay)*dx;if(v>mb){mb=v;b=k}if(v<me){me=v;e=k}}if(b<0||e<0)return null;const I=[a,b,c,e].sort((p,q)=>p-q);
 // verfijn: lijn door elke zijde
 const L=[];for(let s=0;s<4;s++){const i=I[s],j=I[(s+1)%4],len=(j-i+n)%n;if(len<8)return null;const t=Math.max(1,Math.floor(len*.12));let N=0,mx=0,my=0;const q=[];for(let k=t;k<=len-t;k++){const m=(i+k)%n;q.push(m);mx+=P[2*m];my+=P[2*m+1];N++}mx/=N;my/=N;let xx=0,xy=0,yy=0;for(const m of q){const u=P[2*m]-mx,v=P[2*m+1]-my;xx+=u*u;xy+=u*v;yy+=v*v}const h=.5*Math.atan2(2*xy,xx-yy);const c1=Math.cos(h),s1=Math.sin(h);let af=0;for(const m of q)af+=Math.abs((P[2*m]-mx)*s1-(P[2*m+1]-my)*c1);if(af/N>Math.max(1.3,len*.022))return null;L.push([mx,my,c1,s1])}
 const K=[];for(let s=0;s<4;s++){const p=L[(s+3)%4],q=L[s],D=p[2]*q[3]-p[3]*q[2];if(Math.abs(D)<.2)return null;const t=((q[0]-p[0])*q[3]-(q[1]-p[1])*q[2])/D;K.push([p[0]+t*p[2],p[1]+t*p[3]])}
 let A=0;for(let s=0;s<4;s++){const p=K[s],q=K[(s+1)%4];A+=p[0]*q[1]-q[0]*p[1]}if(A<0)K.reverse();return{k:K,opp:Math.abs(A)/2}}
function maakBoek(lijst){return lijst.map(s=>{let b=[...s].map(Number);const v=[b];for(let i=0;i<3;i++){const p=v[i],q=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)q.push(p[(4-c)*5+r]);v.push(q)}return v})}
function lees(g,W,H,K,boek){const h=homografie([[0,0],[B,0],[B,B],[0,B]],K);if(!h)return null;const px=(x,y)=>{const[a,b]=pas(h,x,y);const i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=W-1||j>=H-1)return-1;const u=a-i,v=b-j,o=j*W+i;return g[o]*(1-u)*(1-v)+g[o+1]*u*(1-v)+g[o+W]*(1-u)*v+g[o+W+1]*u*v};
 const vak=(r,c)=>{let s=0;for(const[dx,dy]of[[.5,.5],[.36,.5],[.64,.5],[.5,.36],[.5,.64]]){const v=px(c+dx,r+dy);if(v<0)return-1;s+=v}return s/5};
 let don=0,nd=0,li=0,nl=0;const R=[];for(let i=0;i<B;i++)for(const[r,c]of[[0,i],[B-1,i],[i,0],[i,B-1]]){const v=vak(r,c);if(v<0)return null;don+=v;nd++;R.push(v)}
 for(let i=0;i<B;i+=1)for(const[x,y]of[[i+.5,-.55],[i+.5,B+.55],[-.55,i+.5],[B+.55,i+.5]]){const v=px(x,y);if(v>=0){li+=v;nl++}}
 don/=nd;if(!nl)return null;li/=nl;if(li-don<22)return null;const t=(li+don)/2;let fr=0;for(const v of R)if(v>t)fr++;if(fr>3)return null;
 const b=[];for(let r=1;r<6;r++)for(let c=1;c<6;c++)b.push(vak(r,c)>t?1:0);let be=99,id=-1,dr=0;boek.forEach((v,i)=>{for(let q=0;q<4;q++){let f=0;const w=v[q];for(let k=0;k<25&&f<be;k++)if(w[k]!==b[k])f++;if(f<be){be=f;id=i;dr=q}}});
 if(be>2)return null;const k=[];for(let i=0;i<4;i++)k.push(K[(i+dr)%4]);return{id,fout:be,draai:dr,k}}
function zoek(g,W,H,boek,een){const uit=[];for(const st of[Math.round(Math.max(W,H)/16),Math.round(Math.max(W,H)/45)].filter((_,i)=>een===undefined||i===een)){plaats(W,H);const o=drempel(g,W,H,st),gez=MG.fill(0),min=Math.max(18,W*.022);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!o[i]||o[i-1]||gez[i])continue;const P=rand(o,gez,W,x,y,(W+H)*3),x0=X0,x1=X1,y0=Y0,y1=Y1;let A=PA;if(!PV||x1-x0<min||y1-y0<min||(x1-x0)>5*(y1-y0)||(y1-y0)>5*(x1-x0))continue;if(A<=0)continue;A/=2;if(A<.3*(x1-x0)*(y1-y0))continue;const q=hoeken(P);if(!q||q.opp<A*.86||q.opp>A*1.25)continue;const z=lees(g,W,H,q.k,boek);if(z&&!uit.some(u=>u.id===z.id&&Math.hypot(u.k[0][0]-z.k[0][0],u.k[0][1]-z.k[0][1])<12)){const c=z.k;z.mx=(c[0][0]+c[1][0]+c[2][0]+c[3][0])/4;z.my=(c[0][1]+c[1][1]+c[2][1]+c[3][1])/4;z.maat=Math.sqrt(q.opp);uit.push(z)}}
 }return uit}
// ligt b rechts naast a, op dezelfde hoogte en even groot?
function naast(a,b){const ux=[a.k[1][0]-a.k[0][0],a.k[1][1]-a.k[0][1]],l=Math.hypot(...ux),d=[b.mx-a.mx,b.my-a.my],r=(d[0]*ux[0]+d[1]*ux[1])/l,o=Math.abs(d[0]*ux[1]-d[1]*ux[0])/l;const ub=[b.k[1][0]-b.k[0][0],b.k[1][1]-b.k[0][1]],hoek=Math.abs(Math.atan2(ux[0]*ub[1]-ux[1]*ub[0],ux[0]*ub[0]+ux[1]*ub[1]));return r>a.maat*.7&&r<a.maat*5.6&&o<a.maat*2.4&&o<r*1.2&&hoek<.6}
R.Oog={grijs,homografie,pas,maakBoek,zoek,naast,B};
})(typeof module!=='undefined'?module.exports:self);

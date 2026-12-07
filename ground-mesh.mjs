import {PUBLIC_GROUND} from './gadeok-data.mjs?v=0.5';
// Small, dependency-free mesh builder. Coordinates in metres; Y is up.
export function buildGroundMesh(mode='pbd',h=26.95,cut=true,{spacing=1.5,diameter=1,dcmSpacing=2,pattern="triangle",drainWidth=.1,drainThickness=.004}={}){
 if(!['ground','pbd','dcm','airport','seabed'].includes(mode)||!Number.isFinite(h)||h<2||h>60)throw Error('모형 조건 오류');
 const faces=[];
 const face=(points,color,group)=>faces.push({points,color,group});
 function box(x,y,z,w,t,d,c,g){
  const v=[[x,y,z],[x+w,y,z],[x+w,y+t,z],[x,y+t,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+t,z+d],[x,y+t,z+d]];
  for(const q of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])face(q.map(i=>v[i]),c,g);
 }
 function cylinder(x,z,r,y,t,c,g){for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;const a0=[x+r*Math.cos(a),y,z+r*Math.sin(a)],b0=[x+r*Math.cos(b),y,z+r*Math.sin(b)];face([a0,b0,[b0[0],y+t,b0[2]],[a0[0],y+t,a0[2]]],c,g);face([[x,y+t,z],[a0[0],y+t,a0[2]],[b0[0],y+t,b0[2]]],c,g);}}
 if(mode==='seabed'){
  const points=PUBLIC_GROUND.seabedProfile;
  // Vertical exaggeration 20x in this display mesh only. Width is conceptual.
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],x=a.chainage-1471.31,x2=b.chainage-1471.31,y=a.dl*20,y2=b.dl*20;
   face([[x,y,-120],[x2,y2,-120],[x2,y2,120],[x,y,120]],'#b69f7b','seabed_DL_vertical_20x');
   face([[x,-600,120],[x,y,120],[x2,y2,120],[x2,-600,120]],'#cbb698','diagram_base_not_stratum');
  }
 }else if(mode==='airport'){
  box(-2300,-90,-1700,4600,70,3400,'#194b69','sea');
  box(-1950,-20,-350,3900,25,600,'#94a78d','platform');box(-1900,-20,250,1650,25,900,'#b4b9b1','platform');
  box(-1750,6,-160,3500,1,45,'#394c5c','runway');
  box(-1750,6,5,3500,1,23,'#708799','taxiway');
  for(let i=0;i<23;i++)box(-1660+i*145,8,-141,65,1,6,'#f5f8f8','marking');
  for(let i=0;i<7;i++)box(-1600+i*480,6,-130,24,1,160,'#708799','taxiway');
  box(-1550,6,320,1000,1,440,'#d0d8d9','apron');box(-1650,8,780,850,36,140,'#b9d5e0','terminal');
  for(let i=0;i<7;i++)box(-1580+i*112,8,635,18,15,145,'#dfedf1','gates');
  box(-1870,6,400,120,85,80,'#ecf2f2','tower');
  for(let i=0;i<9;i++){const x=-2250+i*55,z=-400+i*180;cylinder(x,z,230,-20,170+(i%3)*110,'#57886c','terrain_concept');}
 }else{
  const width=mode==='dcm'?Math.min(24,dcmSpacing*16):24,depth=mode==='dcm'?Math.min(18,dcmSpacing*12):18,soilDepth=cut?depth/2:depth,xmin=-width/2,zmin=-depth/2;
  box(xmin,-h-3,zmin,width,3,depth,'#718597','base_concept');
  box(xmin,-h,zmin,width,h,soilDepth,'#bc9a78','clay');
  box(xmin,0,zmin,width,.5,soilDepth,'#c5d6df','drainage_blanket_concept');
  box(xmin,.5,zmin,width,1.2,soilDepth,'#dfc198','fill_concept');
  if(mode==='pbd'){const dz=pattern==='triangle'?spacing*Math.sqrt(3)/2:spacing;let row=0;for(let z=-8;z<9;z+=dz,row++)for(let x=-11+(pattern==='triangle'&&row%2?spacing/2:0);x<12;x+=spacing)box(x,-h,z,drainWidth,h+.4,drainThickness,'#29bfcc','pbd');}
  if(mode==='dcm')for(let x=xmin+dcmSpacing/2;x<width/2;x+=dcmSpacing)for(let z=zmin+dcmSpacing/2;z<depth/2;z+=dcmSpacing)cylinder(x,z,diameter/2,-h,h+.4,'#8bbcd4','dcm');
 }
 return {faces,mode,clay:h,units:'m',scope:mode==='airport'?'Runway dimensions from published plan; all other layout geometry conceptual':'Clay thickness scenario only; geometry not a georeferenced borehole model'};
}
export function meshToObj(mesh){
 let index=1,group='',lines=['# safety.net conceptual mesh; metre; Y up','# Not survey, BIM, design or verified safety output'];
 for(const f of mesh.faces){if(f.group!==group){group=f.group;lines.push('g '+group);}for(const p of f.points)lines.push('v '+p.map(n=>n.toFixed(5)).join(' '));lines.push('f '+f.points.map((_,i)=>index+i).join(' '));index+=f.points.length;}
 return lines.join('\n');
}
export function startMeshViewer(canvas,getMesh){
 const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true}),ctx=gl?null:canvas.getContext('2d');let yaw=-.65,pitch=.40,zoom=1,drag=null,program,buffer;
 if(gl){
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D shader compile failed');return s;};
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 pos; attribute vec3 color; varying vec3 c; void main(){gl_Position=vec4(pos,1.0);c=color;}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 c; void main(){gl_FragColor=vec4(c,1.0);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('3D shader link failed');buffer=gl.createBuffer();
 }

 function draw(){
  const mesh=getMesh(),rect=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1),w=rect.width,h=rect.height;if(!w||!h)return;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);if(ctx){ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#edf4fa';ctx.fillRect(0,0,w,h);}
  const vertices=mesh.faces.flatMap(f=>f.points),lo=[0,1,2].map(k=>Math.min(...vertices.map(p=>p[k]))),hi=[0,1,2].map(k=>Math.max(...vertices.map(p=>p[k]))),center=lo.map((n,i)=>(n+hi[i])/2),span=Math.max(...hi.map((n,i)=>n-lo[i]));
  const rotate=p=>{let x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2];const xx=x*Math.cos(yaw)-z*Math.sin(yaw),zz=x*Math.sin(yaw)+z*Math.cos(yaw),yy=y*Math.cos(pitch)-zz*Math.sin(pitch),depth=y*Math.sin(pitch)+zz*Math.cos(pitch);return [xx,yy,depth];};
  const rotated=vertices.map(rotate),xs=rotated.map(p=>p[0]),ys=rotated.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(w*.84/(maxX-minX),h*.80/(maxY-minY))*zoom;
  const project=p=>{const [x,y,z]=rotate(p);return [w/2+(x-(minX+maxX)/2)*scale,h/2-(y-(minY+maxY)/2)*scale,z];};
  const faces=mesh.faces.map(f=>({...f,pts:f.points.map(project)})).sort((a,b)=>a.pts.reduce((n,p)=>n+p[2],0)/a.pts.length-b.pts.reduce((n,p)=>n+p[2],0)/b.pts.length);
  if(gl){
   const values=[];
   for(const f of faces){const color=f.color.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)/255),a=f.points[0],b=f.points[1],c=f.points[2],u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],norm=Math.hypot(...normal)||1,light=.67+.33*Math.abs((normal[0]*.3+normal[1]*.85+normal[2]*.43)/norm);
    for(let i=1;i<f.pts.length-1;i++)for(const p of [f.pts[0],f.pts[i],f.pts[i+1]])values.push(p[0]/w*2-1,1-p[1]/h*2,-p[2]/(span*3),...color.map(c=>c*light));
   }
   gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.929,.957,.98,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);
   const pos=gl.getAttribLocation(program,'pos'),color=gl.getAttribLocation(program,'color');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,values.length/6);canvas.dataset.renderer='webgl';
  }else for(const f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle='#183b592d';ctx.lineWidth=.6;ctx.stroke();}
  canvas.dataset.faces=String(mesh.faces.length);canvas.dataset.mode=mesh.mode;
 }
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.008;pitch=Math.max(-1.25,Math.min(1.25,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];draw();};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.5,Math.min(2.5,zoom*Math.exp(-e.deltaY*.001)));draw();};
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;if(e.key==='ArrowUp')pitch=Math.min(1.25,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(-1.25,pitch-.1);if(e.key==='+')zoom=Math.min(2.5,zoom+.1);if(e.key==='-')zoom=Math.max(.5,zoom-.1);draw();}};
 new ResizeObserver(draw).observe(canvas);
 return {draw,reset:()=>{yaw=-.65;pitch=.4;zoom=1;draw();}};
}

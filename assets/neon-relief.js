/* Volumetric, articulated relief built directly from the original artwork. */
window.NeonHuman=(()=>{
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    const Q=()=>new THREE.Quaternion();
    const S=2.2/996;
    function create(data,scene,gold,art){
        const w=gold?404:378,h=996,cx=gold?202:191;
        const P=(x,y,z=0)=>V((x-cx)*S,(h-y)*S,z*S);
        const specs=[
            ['pelvis',cx,420,cx,390],['torso',cx,390,cx,150],['head',cx,150,cx,15]
        ];
        for(const s of [-1,1]){
            specs.push(
                [s+'Upper',cx+s*103,193,cx+s*140,335],
                [s+'Fore',cx+s*140,335,cx+s*151,450],
                [s+'Hand',cx+s*151,450,cx+s*154,515],
                [s+'Thigh',cx+s*55,425,cx+s*69,665],
                [s+'Shin',cx+s*69,665,cx+s*116,926],
                [s+'Foot',cx+s*116,926,cx+s*136,980]
            );
        }
        const bones=specs.map(a=>({name:a[0],a:P(a[1],a[2]),b:P(a[3],a[4])}));
        const ids=Object.fromEntries(bones.map((b,i)=>[b.name,i]));
        const image=art.image, c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');ctx.drawImage(image,0,0,w,h);
        const pixels=ctx.getImageData(0,0,w,h).data;
        // Chamfer distance to the silhouette gives rounded cross sections.
        const dist=new Float32Array(w*h);
        for(let i=0;i<dist.length;i++)dist[i]=pixels[i*4+3]>80?1000:0;
        for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){
            const i=y*w+x;dist[i]=Math.min(dist[i],dist[i-1]+1,dist[i-w]+1,dist[i-w-1]+1.414,dist[i-w+1]+1.414);
        }
        for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){
            const i=y*w+x;dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+w]+1,dist[i+w-1]+1.414,dist[i+w+1]+1.414);
        }
        const pos=[],uv=[],si=[],sw=[],tri=[];
        const nx=Math.ceil(w/4),ny=Math.ceil(h/4),count=(nx+1)*(ny+1);
        const sm=(a,b,n)=>{let t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t);};
        function weights(x,y){
            const s=x<cx?-1:1,d=Math.abs(x-cx),map=new Map();
            const add=(name,v)=>map.set(name,(map.get(name)||0)+v);
            const edge=y<390?90:105;
            const arm=sm(edge-7,edge+7,d)*sm(145,190,y)*(1-sm(510,540,y));
            const leg=(1-arm)*sm(395,455,y);
            const body=1-arm-leg,head=1-sm(130,170,y),chest=1-sm(365,420,y);
            add('head',body*head);add('torso',body*(1-head)*chest);
            add('pelvis',body*(1-head)*(1-chest));
            const f=sm(315,355,y),hand=sm(435,465,y);
            add(s+'Upper',arm*(1-f));add(s+'Fore',arm*f*(1-hand));add(s+'Hand',arm*f*hand);
            const k=sm(635,695,y),foot=sm(910,945,y);
            add(s+'Thigh',leg*(1-k));add(s+'Shin',leg*k*(1-foot));add(s+'Foot',leg*k*foot);
            const top=[...map].sort((a,b)=>b[1]-a[1]).slice(0,4);
            while(top.length<4)top.push(['pelvis',0]);
            const sum=top.reduce((a,b)=>a+b[1],0)||1;
            return top.map(([name,v])=>[ids[name],v/sum]);
        }
        for(const side of [1,-1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
            const x=w*i/nx,y=h*j/ny;
            const d=Math.min(70,dist[Math.min(h-1,Math.floor(y))*w+Math.min(w-1,Math.floor(x))]);
            const z=side*Math.sqrt(Math.max(0,2*65*d-d*d))*.72;
            const p=P(x,y,z);pos.push(p.x,p.y,p.z);uv.push(x/w,1-y/h);
            weights(x,y).forEach(([k,v])=>{si.push(k);sw.push(v);});
        }
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
            const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
            tri.push(a,c,b,b,c,d);
        }
        const frontCount=tri.length;
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
            const a=count+j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
            tri.push(a,b,c,b,d,c);
        }
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));
        geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
        geo.setIndex(tri);geo.addGroup(0,frontCount,0);geo.addGroup(frontCount,tri.length-frontCount,1);
        const front=new THREE.MeshBasicMaterial({map:art,alphaTest:.09,side:THREE.DoubleSide,skinning:true});
        const back=new THREE.MeshBasicMaterial({map:art,color:gold?0x70502c:0x65343b,
            alphaTest:.09,side:THREE.DoubleSide,skinning:true});
        const mesh=new THREE.SkinnedMesh(geo,[front,back]);
        const rig=bones.map(b=>{const j=new THREE.Bone();j.position.copy(b.a);mesh.add(j);return j;});
        mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(rig));
        mesh.frustumCulled=false;scene.add(mesh);
        const set=(name,p,q)=>{const b=rig[ids[name]];b.position.copy(p);b.quaternion.copy(q);};
        function aim(name,a,b,base=Q()){
            const spec=bones[ids[name]];
            const from=spec.b.clone().sub(spec.a).normalize().applyQuaternion(base);
            const rot=Q().setFromUnitVectors(from,b.clone().sub(a).normalize()).multiply(base);
            set(name,a,rot);
        }
        function solve(a,b,pole,l1,l2){
            const d=b.clone().sub(a),len=Math.max(.0001,Math.min(l1+l2-.00001,d.length()));
            d.normalize();const n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
            const along=(l1*l1-l2*l2+len*len)/(2*len);
            return [a.clone().addScaledVector(d,along).addScaledVector(n,Math.sqrt(Math.max(0,l1*l1-along*along))),
                a.clone().addScaledVector(d,len)];
        }
        const hip=bones[0].a.clone();
        function pose(hipY,lean,air,contact){
            const rot=Q().setFromAxisAngle(V(1,0,0),lean*contact);
            const shift=V(0,-(hip.y-.48)*contact+air,0);
            const spine=p=>p.clone().sub(hip).applyQuaternion(rot).add(hip).add(shift);
            set('pelvis',hip.clone().add(shift),Q());
            set('torso',spine(bones[1].a),rot);
            set('head',spine(bones[2].a),Q());
            for(const s of [-1,1]){
                const get=n=>bones[ids[s+n]];
                const th=get('Thigh'),sh=get('Shin'),ft=get('Foot');
                const a=th.a.clone().add(shift);
                const ankle=ft.a.clone().add(V(0,air*.9,0));
                const [k,end]=solve(a,ankle,V(s*.15,0,1),th.a.distanceTo(th.b),sh.a.distanceTo(sh.b));
                aim(s+'Thigh',a,k);aim(s+'Shin',k,end);set(s+'Foot',end,Q());
                const u=get('Upper'),f=get('Fore'),ha=get('Hand');
                const shoulder=spine(u.a);
                const rest=spine(ha.a);
                const wrist=rest.lerp(V(s*.27,.12+air,.53),contact);
                const [el,wr]=solve(shoulder,wrist,V(s*.8,.12,-.55),u.a.distanceTo(u.b),f.a.distanceTo(f.b));
                aim(s+'Upper',shoulder,el,rot);aim(s+'Fore',el,wr,rot);
                const from=ha.b.clone().sub(ha.a).normalize();
                const flat=Q().setFromUnitVectors(from,V(s*.08,-.04,1).normalize());
                const normal=Q().setFromUnitVectors(from,ha.b.clone().sub(ha.a).normalize().applyQuaternion(rot));
                set(s+'Hand',wr,normal.slerp(flat,contact));
            }
            mesh.updateMatrixWorld(true);mesh.skeleton.update();
        }
        return {mesh,pose};
    }
    return {create};
})();

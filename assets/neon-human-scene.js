(() => {
    const section=document.getElementById('neonverse-section');
    if(!section)return;
    const figures=[...section.querySelectorAll('.neon-actor')];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=n=>Math.max(0,Math.min(1,n));
    const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
    const stages=[];
    let current=0,target=0,frame=0,visible=false;
    let replayStart=null,replayHoldY=null;
    const replay=section.querySelector('#neon-replay');
    function createStage(figure,index,data,art){
        const holder=figure.querySelector('.neon-actor-motion');
        const canvas=document.createElement('canvas');
        canvas.className='neon-armor-canvas';canvas.setAttribute('aria-hidden','true');
        const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!matchMedia("(pointer: coarse)").matches});
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,(matchMedia("(pointer: coarse)").matches?1.2:1.6)));
        renderer.outputEncoding=THREE.sRGBEncoding;
        renderer.toneMapping=THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.1;
        const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,50);
        scene.add(new THREE.HemisphereLight(0xdce7ff,0x492832,1.1));
        function light(color,intensity,x,y,z){
            const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);
        }
        light(0xffe8d4,2.2,3,5,4);light(index?0xffb33d:0xff2649,2.1,-3,2,-3);
        light(0x91aaff,.7,-3,2,3);
        const model=NeonHuman.create(data,scene,index===1,art);
        const c=document.createElement('canvas');c.width=c.height=128;
        const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,63);
        g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.5,'rgba(0,0,0,.45)');
        g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
        const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.25),
            new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;scene.add(shadow);
        const ring=new THREE.Mesh(new THREE.RingGeometry(.53,.545,96),
            new THREE.MeshBasicMaterial({color:index?0xffb83d:0xff2947,transparent:true,
                blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
        ring.rotation.x=-Math.PI/2;ring.position.y=.015;scene.add(ring);
        holder.append(canvas);figure.classList.add('has-armor');
        function resize(){
            const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
            renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
        }
        new ResizeObserver(resize).observe(canvas);resize();
        return p=>{
            const fall=clamp((p-.01)/.57),air=2.35*(1-fall*fall);
            const contact=ease((p-.48)/.16)*(1-ease((p-.69)/.30));
            model.pose(1.16-(1.16-.44)*contact,.02+1.12*contact,air,contact);
            const hit=clamp((p-.57)/.43),burst=1-(1-hit)**2;
            ring.scale.setScalar(1+burst*2.1);
            ring.material.opacity=hit>0?(1-hit)**2*.28:0;
            shadow.material.opacity=1-clamp(air/3)*.6;
            camera.position.set(index?-.72:.72,1.96,5.8);camera.lookAt(0,1.55,0);
            renderer.render(scene,camera);
            const finish=ease((p-.94)/.06);
            canvas.style.opacity=1-finish;figure.querySelector('img').style.opacity=finish;
        };
    }
    // Dust is drawn across the stage so it can travel beyond the character edges.
    const dustCanvas = document.createElement('canvas');
    dustCanvas.className = 'neon-dust-canvas';
    dustCanvas.setAttribute('aria-hidden','true');
    section.querySelector('#neonverse-sticky').append(dustCanvas);
    const ctx = dustCanvas.getContext('2d');
    const puffs = Array.from({length:5}, (_,seed) => {
        const c=document.createElement('canvas'); c.width=c.height=96;
        const context=c.getContext('2d'), data=context.createImageData(96,96);
        const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+seed*71.3)*43758.5453;return n-Math.floor(n);};
        const noise=(x,y)=>{
            const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);
            return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)
                +(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;
        };
        for(let y=0;y<96;y++) for(let x=0;x<96;x++){
            const r=Math.hypot((x-48)/47,(y-48)/47);
            const n=noise(x/25,y/25)*.6+noise(x/11,y/11)*.28+noise(x/5,y/5)*.12;
            const a=clamp((1-r)*2+(n-.55)*1.8)*clamp((1-r)*3);
            const i=(y*96+x)*4, shade=112+n*75-(y-48)*.28;
            data.data[i]=shade+13;data.data[i+1]=shade+4;data.data[i+2]=shade-8;data.data[i+3]=a*255;
        }
        context.putImageData(data,0,0);return c;
    });
    const particles=Array.from({length:260},(_,i)=>{
        const rand=n=>{const x=Math.sin((i+1)*n*12.9898)*43758.5453;return x-Math.floor(x);};
        return {angle:rand(2)*Math.PI*2,speed:.3+rand(3)*.9,rise:.12+rand(4)*.75,
            size:.35+rand(5)*.85,rotation:rand(6)*6.28,delay:rand(7)*.13,layer:rand(8)};
    });
    function drawDust(p){
        const rect=dustCanvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
        const w=rect.width,h=rect.height;
        if(!w||!h)return;
        if(dustCanvas.width!==Math.round(w*dpr)||dustCanvas.height!==Math.round(h*dpr)){
            dustCanvas.width=Math.round(w*dpr);dustCanvas.height=Math.round(h*dpr);
        }
        ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
        const impact=clamp((p-.58)/.42);
        if(impact<=0||impact>=1)return;
        figures.forEach(f=>{
            const r=f.querySelector('.neon-actor-motion').getBoundingClientRect();
            const x=r.left+r.width/2-rect.left,y=r.bottom-10-rect.top;
            particles.forEach((q,i)=>{
                const t=clamp((impact-q.delay)/(1-q.delay));if(!t)return;
                const spread=(1-(1-t)**2)*q.speed;
                const px=x+Math.cos(q.angle)*spread*Math.min(w*.34,420);
                const py=y+Math.sin(q.angle)*spread*30-q.rise*spread*Math.min(h*.27,200);
                const size=(12+spread*110)*q.size;
                ctx.save();ctx.translate(px,py);ctx.rotate(q.rotation+t*.5);
                ctx.globalAlpha=(1-t)**1.5*(.2+q.layer*.3);
                ctx.drawImage(puffs[i%5],-size/2,-size/2,size,size);ctx.restore();
            });
        });
    }
    async function init(){
        try{
            const data=null;
            const textures=await Promise.all(figures.map(f=>new Promise((resolve,reject)=>{
                new THREE.TextureLoader().load(f.querySelector('img').src,t=>{
                    t.encoding=THREE.sRGBEncoding;resolve(t);
                },undefined,reject);
            })));
            figures.forEach((f,i)=>stages.push(createStage(f,i,data,textures[i])));
            if(replay)replay.disabled=false;
            measure();
        }catch(error){
            figures.forEach(f=>f.classList.remove('has-armor'));
            if(replay)replay.hidden=true;
            console.warn('Using original artwork fallback',error);
        }
    }
    function tick(now){
        frame=0;
        if(replayStart!==null){
            current=clamp((now-replayStart)/2600);
            if(current>=1){
                replayStart=null;replayHoldY=scrollY;target=1;
                if(replay)replay.textContent='Replay Landing';
            }
        }else{
            current=reduced.matches?target:current+(target-current)*.22;
            if(Math.abs(target-current)<.0005)current=target;
        }
        if(visible){
            stages.forEach((pose,i)=>pose(clamp((current-i*.025)/(1-i*.025))));
            drawDust(current);
            figures.forEach(f=>f.querySelector('.neon-actor-name').style.opacity=ease((current-.63)/.3));
        }
        if(visible&&(replayStart!==null||current!==target))frame=requestAnimationFrame(tick);
    }
    function measure(){
        const r=section.getBoundingClientRect();
        visible=r.height>0&&r.bottom>0&&r.top<innerHeight;
        if(replayHoldY!==null&&Math.abs(scrollY-replayHoldY)>16)replayHoldY=null;
        const directPage = document.body.dataset.pageMode === 'true' && section.classList.contains('page-active');
        target = directPage || replayHoldY !== null || reduced.matches
            ? 1
            : clamp((innerHeight*.86-r.top)/(innerHeight*1.16));
        if(!visible&&replayStart!==null){
            replayStart=null;
            if(replay)replay.textContent='Replay Landing';
        }
        if(visible&&!frame)frame=requestAnimationFrame(tick);
    }
    if(replay)replay.addEventListener('click',()=>{
        if(!stages.length)return;
        replayHoldY=null;replayStart=performance.now();current=0;
        replay.textContent='Replay Again';
        if(!frame)frame=requestAnimationFrame(tick);
    });
    addEventListener('scroll',measure,{passive:true});addEventListener('resize',measure);
    reduced.addEventListener('change',measure);
    new MutationObserver(measure).observe(document.body,{attributes:true,attributeFilter:['data-page-mode']});
    new MutationObserver(measure).observe(section,{attributes:true,attributeFilter:['class']});
    measure();init();
})();

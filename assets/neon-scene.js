(() => {
    const section = document.getElementById('neonverse-section');
    if (!section) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = n => Math.max(0, Math.min(1, n));
    const ease = n => { n = clamp(n); return n*n*(3-2*n); };
    const figures = [...section.querySelectorAll('.neon-actor')];
    const copy = section.querySelector('.neon-scene-copy');
    const stages = [];
    let current = 0, target = 0, frame = 0, visible = false;

    function createStage(figure, index) {
        const holder = figure.querySelector('.neon-actor-motion');
        const canvas = document.createElement('canvas');
        canvas.className = 'neon-armor-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: !matchMedia("(pointer: coarse)").matches});
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.25 : 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-400, 400, 1435, -65, .1, 7000);
        camera.position.set(0, 1435/2 - 32.5 + 140, 2000);
        camera.lookAt(0, 1435/2 - 32.5, 0);
        const texture = new THREE.TextureLoader().load(
            figure.querySelector('img').src,
            tex => {
                tex.encoding = THREE.sRGBEncoding;
                figure.classList.add('has-armor');
                if (visible && !frame) frame = requestAnimationFrame(tick);
            },
            undefined,
            () => console.warn('Character texture unavailable')
        );
        const rig = NeonArmor.create(scene, index === 1, texture);
        const rest = rig.pelvis.position.clone();
        const color = index ? 0xffbc45 : 0xff294a;
        function ring(radius, thickness) {
            const m = new THREE.Mesh(
                new THREE.RingGeometry(radius, radius + thickness, 96),
                new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0,
                    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false})
            );
            m.scale.y = .15;
            scene.add(m);
            return m;
        }
        const shock = ring(130, 5), echo = ring(115, 2);
        shock.position.y = echo.position.y = 15;
        const shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = shadowCanvas.height = 128;
        const shadowCtx = shadowCanvas.getContext('2d');
        const shadowGradient = shadowCtx.createRadialGradient(64,64,3,64,64,63);
        shadowGradient.addColorStop(0,'rgba(0,0,0,.85)');
        shadowGradient.addColorStop(.55,'rgba(0,0,0,.52)');
        shadowGradient.addColorStop(1,'rgba(0,0,0,0)');
        shadowCtx.fillStyle=shadowGradient; shadowCtx.fillRect(0,0,128,128);
        const shadow = new THREE.Sprite(new THREE.SpriteMaterial({
            map:new THREE.CanvasTexture(shadowCanvas), transparent:true, depthWrite:false
        }));
        shadow.position.set(0,13,-20); shadow.scale.set(330,34,1); scene.add(shadow);
        const flareCanvas = document.createElement('canvas');
        flareCanvas.width = flareCanvas.height = 128;
        const ctx = flareCanvas.getContext('2d');
        const gradient = ctx.createRadialGradient(64,64,0,64,64,63);
        gradient.addColorStop(0,'rgba(255,245,210,1)');
        gradient.addColorStop(.18,'rgba(255,205,130,.8)');
        gradient.addColorStop(.5,'rgba(255,100,40,.2)');
        gradient.addColorStop(1,'rgba(255,70,25,0)');
        ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128);
        const flare = new THREE.Sprite(new THREE.SpriteMaterial({
            map:new THREE.CanvasTexture(flareCanvas), transparent:true,
            blending:THREE.AdditiveBlending, depthWrite:false, opacity:0
        }));
        flare.position.set(0,23,20); scene.add(flare);
        const trails = Array.from({length: 8}, (_,i) => {
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(
                [-2,0,0, 2,0,0, 0,190+(i*47%130),0],3));
            const m = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
                color, transparent:true, blending:THREE.AdditiveBlending,
                side:THREE.DoubleSide, depthWrite:false, opacity:0
            }));
            scene.add(m); return m;
        });
        const dust = Array.from({length: 55}, (_, i) => {
            const m = new THREE.Mesh(new THREE.CircleGeometry(1, 5),
                new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0,
                    blending: THREE.AdditiveBlending, depthWrite: false}));
            scene.add(m);
            const a = i * 2.399963;
            return {m, dx: Math.cos(a), dy: Math.abs(Math.sin(a)),
                speed: .45 + (i*31%97)/90, size: 1.1+(i*13%19)*.17};
        });
        holder.append(canvas);
        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            const aspect = w/h;
            const span = Math.max(1500, 650/aspect);
            const bottom = -65, center = bottom + span/2;
            camera.left = -span*aspect/2; camera.right = span*aspect/2;
            camera.top = span/2; camera.bottom = -span/2;
            camera.position.set(0, center+140, 2000);
            camera.lookAt(0, center, 0);
            camera.updateProjectionMatrix();
        }
        new ResizeObserver(resize).observe(canvas);
        resize();
        return function pose(p) {
            const fall = clamp((p-.015)/.69);
            const flight = 1-fall*fall;
            const contact = ease((p-.65)/.085);
            const rise = ease((p-.745)/.25);
            const crouch = contact*(1-rise);
            const tuck = Math.sin(Math.PI*fall)*(1-contact);
            const bend = .94*crouch + .46*tuck;
            rig.pelvis.position.copy(rest);
            rig.pelvis.position.x += (index ? 1 : -1)*55*flight;
            rig.pelvis.position.y += 1050*flight - 495*(1-Math.cos(bend));
            shadow.material.opacity = 1-flight*.7;
            rig.pelvis.rotation.z = (index ? -1 : 1)*.10*flight;
            rig.torso.rotation.x = .72*crouch + .18*tuck;
            rig.torso.rotation.z = (index ? 1 : -1)*.15*crouch;
            rig.head.rotation.x = -.72*crouch;
            rig.head.rotation.z = 0;
            rig.legs.forEach(({s, thigh, shin, foot}) => {
                thigh.rotation.x = -bend;
                thigh.rotation.z = s*.13*crouch;
                shin.rotation.x = 2*bend;
                shin.rotation.z = -s*.13*crouch;
                foot.rotation.x = -bend;
            });
            rig.arms.forEach(({s, upper, fore, hand}) => {
                const strike = s === (index ? 1 : -1);
                upper.rotation.x = -.35*tuck - (strike ? .65 : .1)*crouch;
                upper.rotation.z = s*(.28*tuck + (strike ? -.06 : .18)*crouch);
                fore.rotation.x = -.4*tuck + .18*crouch;
                fore.rotation.z = s*.09*tuck;
                hand.rotation.z = s*.06*crouch;
            });
            const impact = clamp((p-.70)/.30), burst = 1-(1-impact)**2;
            flare.material.opacity = impact > 0 ? Math.pow(1-impact, 4) : 0;
            flare.scale.set(360+burst*140,80+burst*40,1);
            trails.forEach((m,i) => {
                m.position.set((i-3.5)*38, 260+1050*flight+(i*73%180), -15);
                m.material.opacity = Math.sin(Math.PI*fall)*.33;
            });
            shock.scale.set(1+burst*1.15, .15*(1+burst*1.15), 1);
            echo.scale.set(1+burst*1.65, .15*(1+burst*1.65), 1);
            shock.material.opacity = impact > 0 ? (1-impact)*.85 : 0;
            echo.material.opacity = impact > 0 ? (1-impact)*.46 : 0;
            dust.forEach(({m,dx,dy,speed,size}) => {
                m.visible = impact > 0 && impact < 1;
                m.position.set(dx*(35+burst*205)*speed, 18+Math.sin(impact*Math.PI)*dy*68*speed, 2);
                m.scale.setScalar(size*(1-impact*.7));
                m.material.opacity = (1-impact)*.85;
            });
            renderer.render(scene, camera);
            const finish = ease((p-.94)/.06);
            canvas.style.opacity = 1-finish;
            figure.querySelector('img').style.opacity = finish;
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
        const impact=clamp((p-.70)/.30);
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
    try {
        if (!window.THREE || !window.NeonArmor) throw new Error('WebGL unavailable');
        figures.forEach((figure, i) => stages.push(createStage(figure, i)));
    } catch (error) {
        figures.forEach(figure => figure.classList.remove('has-armor'));
        console.warn('Using original artwork fallback', error);
    }
    function tick() {
        frame = 0;
        current = reduced.matches ? 1 : current + (target-current)*.24;
        if (Math.abs(target-current) < .0005) current = target;
        if (visible) {
            stages.forEach((pose, i) => pose(clamp((current-i*.025)/(1-i*.025))));
            drawDust(current);
            figures.forEach(f => { f.querySelector('.neon-actor-name').style.opacity = ease((current-.65)/.25); });
            if (copy) {
                const reveal = ease((current-.12)/.58);
                copy.style.opacity = .35+.65*reveal;
                copy.style.transform = `translateY(${(1-reveal)*16}px)`;
            }
        }
        if (visible && current !== target) frame = requestAnimationFrame(tick);
    }
    function measure() {
        const rect = section.getBoundingClientRect(), vh = innerHeight;
        visible = rect.height > 0 && rect.bottom > 0 && rect.top < vh;
        target = reduced.matches ? 1 : clamp((vh*.86-rect.top)/(vh*1.16));
        if (visible && !frame) frame = requestAnimationFrame(tick);
    }
    addEventListener('scroll', measure, {passive: true});
    addEventListener('resize', measure);
    reduced.addEventListener('change', measure);
    new MutationObserver(measure).observe(document.body, {attributes: true, attributeFilter: ['data-page-mode']});
    new MutationObserver(measure).observe(section, {attributes: true, attributeFilter: ['class']});
    measure();
})();

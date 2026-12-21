// TetherBook: procedural 15.6" laptop with individually modelled, clickable keys.
function createTetherBookFactory(THREE, renderer) {
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const texture = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = anisotropy; return t; };
    const color = hex => new THREE.Color(hex).convertSRGBToLinear();

    // Studio environment: dark room with a few softboxes, prefiltered so roughness behaves like real metal.
    const studio = new THREE.Scene();
    studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({color: color(0x2a251c), side: THREE.BackSide})));
    function softbox(w, h, x, y, z, power) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
        m.material.color.setRGB(power, power * .95, power * .85); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
    }
    softbox(12, 4, 0, 9, 2, 2.6); softbox(3, 10, -9, 2, 3, 1.7); softbox(2, 10, 9, 1, -1, 1.3); softbox(10, 2, 0, 3, 9.5, .9); softbox(14, 3, 0, 1, -9.5, .7);
    const env = new THREE.PMREMGenerator(renderer).fromScene(studio, .02).texture;

    // Fine bead-blasted grain for the aluminium.
    const grainCanvas = canvas(256, 256), gg = grainCanvas.getContext('2d'), px = gg.createImageData(256, 256);
    for (let i = 0; i < px.data.length; i += 4) { const v = 205 + Math.random() * 50; px.data[i] = px.data[i+1] = px.data[i+2] = v; px.data[i+3] = 255; }
    gg.putImageData(px, 0, 0);
    const grain = new THREE.CanvasTexture(grainCanvas); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3);

    const std = (hex, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({color: color(hex), roughness, metalness, envMap: env}, extra));
    const gold = std(0xc99a3c, .46, .92, {roughnessMap: grain, bumpMap: grain, bumpScale: .0012});
    const chamfer = std(0xf2d489, .2, 1);
    const hinge = std(0x8a6a2a, .38, .9);
    const well = std(0x0d0b08, .75, .2);
    const keyMat = std(0x17140f, .55, .15, {envMapIntensity: .7});
    const hole = std(0x030302, .9, 0, {envMapIntensity: .1});
    const bezel = std(0x050505, .25, .1, {envMapIntensity: .5});
    const padMat = std(0xa8802f, .2, .85);
    const lamp = new THREE.MeshBasicMaterial({color: color(0xffd36a), toneMapped: false});

    function label(text, width, height, opts = {}) {
        const c = canvas(1024, Math.round(1024 * height / width)), g = c.getContext('2d');
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = opts.color || '#ffe29a';
        if (opts.stack) {
            g.font = `500 ${c.height * .43}px Georgia, serif`; g.fillText('GOLDEN AGE',512,c.height*.36,940);
            g.fillRect(110,c.height*.61,804,Math.max(2,c.height*.012));
            g.font = `500 ${c.height * .21}px Georgia, serif`; g.fillText('I N T E R A C T I V E',512,c.height*.79,880);
        } else { g.font = `600 ${c.height * .70}px Arial, sans-serif`; g.fillText(text,512,c.height*.51,940); }
        return new THREE.MeshBasicMaterial({map: texture(c), transparent: true, depthWrite: false, toneMapped: false});
    }
    const rearLabel = label('',1.16,.49,{stack:true,color:'#3b2a0a'});
    const frontLabel = label('TetherBook',.56,.075);
    const chinLabel = label('TetherBook',.48,.065,{color:'#b99a55'});

    // Display: the original artwork, plus a faint diagonal glass reflection.
    const screenCanvas = canvas(1600, 900), dg = screenCanvas.getContext('2d');
    dg.fillStyle = '#060504'; dg.fillRect(0,0,1600,900);
    const screenTex = texture(screenCanvas);
    const screenMat = new THREE.MeshBasicMaterial({map:screenTex, toneMapped:false});
    const art = new Image();
    art.onload = () => {
        dg.drawImage(art,350,0,900,900);
        const s = dg.createLinearGradient(0,900,1600,0);
        s.addColorStop(.46,'rgba(255,255,255,0)'); s.addColorStop(.62,'rgba(255,248,230,.07)'); s.addColorStop(.7,'rgba(255,255,255,0)');
        dg.fillStyle = s; dg.fillRect(0,0,1600,900); screenTex.needsUpdate = true;
    };
    art.src = 'assets/golden-age-screen.png';

    // Rounded prism with a chamfered edge; y is its centre.
    const geometries = new Map();
    function shapeGeometry(id, shape, h, bevel) {
        if (!geometries.has(id)) {
            const g = new THREE.ExtrudeGeometry(shape, {depth: h - 2*bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8});
            g.translate(0,0,-(h/2 - bevel)); g.rotateX(-Math.PI/2); geometries.set(id, g);
        }
        return geometries.get(id);
    }
    function rounded(w, d, r) {
        const s = new THREE.Shape(), x=-w/2, y=-d/2; r = Math.min(r,w/2,d/2);
        s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
        s.lineTo(x+w,y+d-r); s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
        s.lineTo(x+r,y+d); s.quadraticCurveTo(x,y+d,x,y+d-r);
        s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
        return s;
    }
    const slab = (w,d,h,r,bevel=Math.min(.012,h*.3)) => shapeGeometry([w,d,h,r,bevel].join('/'), rounded(w,d,r), h, bevel);
    function add(parent, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); parent.add(m); return m; }
    function flat(parent, w, d, mat, x, y, z) { const m = add(parent, new THREE.PlaneGeometry(w,d), mat, x, y, z); m.rotation.x = -Math.PI/2; return m; }

    // ---- Keyboard: Turkish Q with numeric pad. [code, width in units, main, top-left, bottom-right] ----
    const rows = [
        [['Escape',1,'Esc'],...Array.from({length:12},(_,i)=>['F'+(i+1),1,'F'+(i+1)]),['PrintScreen',1,'PrtSc'],['Insert',1,'Ins'],['Delete',1,'Del']],
        [['Backquote',1,'<','é','>'],['Digit1',1,'1','!'],['Digit2',1,'2',"'",'£'],['Digit3',1,'3','^','#'],['Digit4',1,'4','+','$'],['Digit5',1,'5','%','½'],['Digit6',1,'6','&'],['Digit7',1,'7','/','{'],['Digit8',1,'8','(','['],['Digit9',1,'9',')',']'],['Digit0',1,'0','=','}'],['Minus',1,'*','?','\\'],['Equal',1,'-','_'],['Backspace',2,'← Backspace']],
        [['Tab',1.5,'Tab ⇆'],['KeyQ',1,'Q','','@'],['KeyW',1,'W'],['KeyE',1,'E','','€'],['KeyR',1,'R'],['KeyT',1,'T','','₺'],['KeyY',1,'Y'],['KeyU',1,'U'],['KeyI',1,'I','','i'],['KeyO',1,'O'],['KeyP',1,'P'],['BracketLeft',1,'Ğ','','¨'],['BracketRight',1,'Ü','','~'],['Enter',1.5,'↵']],
        [['CapsLock',1.75,'Caps Lock'],['KeyA',1,'A','','æ'],['KeyS',1,'S','','ß'],['KeyD',1,'D'],['KeyF',1,'F'],['KeyG',1,'G'],['KeyH',1,'H'],['KeyJ',1,'J'],['KeyK',1,'K'],['KeyL',1,'L'],['Semicolon',1,'Ş','','´'],['Quote',1,'İ'],['Backslash',1,',',';','`']],
        [['ShiftLeft',1.25,'⇧ Shift'],['IntlBackslash',1,'<','>','|'],['KeyZ',1,'Z'],['KeyX',1,'X'],['KeyC',1,'C'],['KeyV',1,'V'],['KeyB',1,'B'],['KeyN',1,'N'],['KeyM',1,'M'],['Comma',1,'Ö'],['Period',1,'Ç'],['Slash',1,'.',':'],['ShiftRight',1.75,'⇧ Shift'],['ArrowUp',1,'↑']],
        [['ControlLeft',1.25,'Ctrl'],['Fn',1,'Fn'],['MetaLeft',1,'⊞'],['AltLeft',1,'Alt'],['Space',5.75,''],['AltRight',1,'Alt Gr'],['ContextMenu',1,'▤'],['ControlRight',1,'Ctrl'],['ArrowLeft',1,'←'],['ArrowDown',1,'↓'],['ArrowRight',1,'→']]
    ];
    const numpad = [ // [code, column, row, w, h, label, sub]
        ['Home',0,0,1,1,'Home'],['End',1,0,1,1,'End'],['PageUp',2,0,1,1,'PgUp'],['PageDown',3,0,1,1,'PgDn'],
        ['NumLock',0,1,1,1,'Num Lk'],['NumpadDivide',1,1,1,1,'/'],['NumpadMultiply',2,1,1,1,'*'],['NumpadSubtract',3,1,1,1,'-'],
        ['Numpad7',0,2,1,1,'7','Home'],['Numpad8',1,2,1,1,'8','↑'],['Numpad9',2,2,1,1,'9','PgUp'],['NumpadAdd',3,2,1,2,'+'],
        ['Numpad4',0,3,1,1,'4','←'],['Numpad5',1,3,1,1,'5'],['Numpad6',2,3,1,1,'6','→'],
        ['Numpad1',0,4,1,1,'1','End'],['Numpad2',1,4,1,1,'2','↓'],['Numpad3',2,4,1,1,'3','PgDn'],['NumpadEnter',3,4,1,2,'Enter'],
        ['Numpad0',0,5,2,1,'0','Ins'],['NumpadDecimal',2,5,1,1,',','Del']
    ];
    const U = .1545, GAP = .019, KEY_H = .034, ROW_Z = [-.822,-.68,-.53,-.38,-.23,-.08], ROW_D = [.105,.148,.148,.148,.148,.148];
    const X0 = -1.53, NX = X0 + 15*U + .06, NU = .1475, keys = [];
    rows.forEach((row, r) => {
        let x = X0; const scale = 15 / row.reduce((s,k)=>s+k[1],0);
        row.forEach(([code,u,main,top,sub]) => {
            const w = u*scale*U;
            keys.push({code, x: x+w/2, z: ROW_Z[r], w: w-GAP, d: ROW_D[r]-GAP, main, top, sub});
            x += w;
        });
    });
    numpad.forEach(([code,c,r,cw,rh,main,sub]) => {
        const last = r+rh-1, z0 = ROW_Z[r]-ROW_D[r]/2, z1 = ROW_Z[last]+ROW_D[last]/2;
        keys.push({code, x: NX + (c+cw/2)*NU, z: (z0+z1)/2, w: cw*NU-GAP, d: z1-z0-GAP, main, sub});
    });

    // Backlit legends, one transparent texture per key.
    const legendCache = new Map();
    function legend(k) {
        const id = [k.main,k.top,k.sub,k.w.toFixed(3),k.d.toFixed(3)].join('|');
        if (legendCache.has(id)) return legendCache.get(id);
        const S = 900, c = canvas(Math.round(k.w*S), Math.round(k.d*S)), g = c.getContext('2d'), W = c.width, H = c.height;
        g.fillStyle = '#ffdf93'; g.shadowColor = 'rgba(255,190,60,.8)'; g.shadowBlur = 5; g.textBaseline = 'middle';
        const text = (t,x,y,size,max) => { g.font = `500 ${size}px "Segoe UI", Roboto, Arial, sans-serif`; g.fillText(t,x,y,max); };
        const small = k.d < .1;
        g.textAlign = 'center';
        if (k.main.length > 1) text(k.main, W/2, H*(k.sub ? .36 : .5), small ? H*.46 : Math.min(36,H*.34), W*.86);
        else if (k.top || (k.sub && !k.code.startsWith('Numpad'))) {
            g.textAlign = 'left';
            text(k.main, W*.18, H*(k.top ? .7 : .34), k.top ? 46 : 58);
            if (k.top) text(k.top, W*.18, H*.28, 38);
            if (k.sub) { g.textAlign = 'right'; text(k.sub, W*.86, H*.72, 34); }
        } else text(k.main, W/2, H*(k.sub ? .38 : .5), k.sub ? 54 : 62);
        if (k.sub && k.code.startsWith('Numpad')) { g.textAlign = 'center'; text(k.sub, W/2, H*.75, 27, W*.8); }
        if (k.code === 'KeyF' || k.code === 'KeyJ' || k.code === 'Numpad5') g.fillRect(W*.38, H*.82, W*.24, 5);
        const mat = new THREE.MeshBasicMaterial({map: texture(c), transparent: true, depthWrite: false, toneMapped: false});
        legendCache.set(id, mat); return mat;
    }
    // Soft warm light leaking around each key.
    const glowCanvas = canvas(64,64), gl = glowCanvas.getContext('2d');
    gl.shadowColor = '#ffb627'; gl.shadowBlur = 9; gl.fillStyle = '#ffb627'; gl.fillRect(11,11,42,42);
    const glow = new THREE.MeshBasicMaterial({map: texture(glowCanvas), transparent: true, opacity: .2, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending});

    const W = 3.3, D = 2.3, TOP = .06;
    function mergeStatic(group, keep) {
        const buckets = new Map();
        group.updateMatrixWorld(true);
        const toLocal = new THREE.Matrix4().copy(group.matrixWorld).invert();
        (function collect(node) {
            node.children.forEach(child => {
                if (child === keep) return;
                if (child.isMesh) {
                    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
                    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, child.matrixWorld));
                    if (!buckets.has(child.material)) buckets.set(child.material, []);
                    buckets.get(child.material).push(g);
                }
                collect(child);
            });
        })(group);
        group.children.filter(c => c !== keep).forEach(c => group.remove(c));
        buckets.forEach((list, material) => {
            const merged = new THREE.BufferGeometry();
            for (const [name, size] of [['position',3],['normal',3],['uv',2]]) {
                const data = new Float32Array(list.reduce((n,g) => n + g.attributes[name].array.length, 0));
                let at = 0; list.forEach(g => { data.set(g.attributes[name].array, at); at += g.attributes[name].array.length; });
                merged.setAttribute(name, new THREE.BufferAttribute(data, size));
            }
            group.add(new THREE.Mesh(merged, material));
        });
    }
    return function buildLaptop(scale = 1, interactive = false) {
        const root = new THREE.Group(); root.scale.setScalar(scale);
        const pressable = [], byCode = new Map();

        add(root, slab(W,D,.1,.09,.028), gold, 0, .01, 0);
        add(root, slab(W-.1,D-.1,.04,.08,.018), hinge, 0, -.052, 0);      // tapered underside
        add(root, slab(W+.002,D+.002,.007,.09,.002), chamfer, 0, TOP-.012, 0); // diamond-cut edge

        // Keyboard well and keys.
        flat(root, W-.12, .93, well, 0, TOP+.001, -.44);
        keys.forEach(k => {
            const key = new THREE.Group(); key.position.set(k.x, TOP+KEY_H/2, k.z); root.add(key);
            add(key, slab(k.w,k.d,KEY_H,.017,.007), keyMat, 0, 0, 0);
            if (interactive) flat(key, k.w, k.d, legend(k), 0, KEY_H/2+.0006, 0);
            flat(root, k.w+.034, k.d+.034, glow, k.x, TOP+.002, k.z);
            key.userData = {press: .022, rest: key.position.y, code: k.code};
            pressable.push(key); byCode.set(k.code, key);
        });

        // Glass trackpad with a polished bevel.
        add(root, slab(1.11,.75,.006,.045,.002), chamfer, -.34, TOP+.001, .59);
        add(root, slab(1.09,.73,.008,.04,.003), well, -.34, TOP+.0025, .59);
        const pad = add(root, slab(1.075,.715,.008,.035,.003), padMat, -.34, TOP+.0045, .59);
        pad.userData = {press: .006, rest: pad.position.y, code: 'Touchpad'}; pressable.push(pad);

        // Speaker perforations, power button, status lamps.
        const dot = new THREE.CircleGeometry(.0065, 8);
        for (let i = 0; i < 46; i++) for (let j = 0; j < 3; j++) {
            const m = add(root, dot, hole, -1.03 + i*.046 + (j%2)*.023, TOP+.0008, -1.035 + j*.027); m.rotation.x = -Math.PI/2;
        }
        const power = new THREE.Group(); power.position.set(1.4, TOP+.006, -1.0); root.add(power);
        add(power, slab(.14,.07,.016,.035,.006), chamfer, 0, 0, 0);
        flat(power, .05, .008, lamp, 0, .0086, 0);
        power.userData = {press: .008, rest: power.position.y, code: 'Power'}; pressable.push(power);
        for (let i = 0; i < 3; i++) flat(root, .035, .008, lamp, -1.25 + i*.07, TOP+.001, 1.09);

        // Side ports and rear exhaust.
        const port = (side, z, len, high) => { const p = add(root, slab(.012,len,high,.004,.002), hole, side*(W/2+.001), .012, z); add(root, slab(.008,len+.014,high+.012,.006,.002), chamfer, side*(W/2-.002), .012, z); return p; };
        port(-1,-.72,.17,.052); port(-1,-.48,.15,.038); port(-1,-.27,.12,.028); port(-1,-.08,.08,.022); port(-1,.1,.035,.035);
        port(1,-.62,.12,.028); port(1,-.42,.12,.028); port(1,-.22,.08,.022); port(1,0,.035,.035);
        for (const s of [-1,1]) for (let i = 0; i < 14; i++) add(root, slab(.022,.012,.05,.004,.002), hole, s*(.82 + i*.047), .005, -D/2-.001);
        flat(root,.001,.001,hole,0,0,0);
        const brand = add(root, new THREE.PlaneGeometry(.56,.075), frontLabel, 0, .006, D/2+.004); brand.renderOrder = 2;

        // Lid: thin shell, glass bezel, 16:9 panel, webcam.
        const lidPivot = new THREE.Group(); lidPivot.position.set(0, TOP+.035, -D/2+.05); root.add(lidPivot);
        const lh = 2.04;
        const upright = (geo, mat, y, z) => { const m = add(lidPivot, geo, mat, 0, y, z); m.rotation.x = Math.PI/2; return m; };
        upright(slab(W,lh,.052,.08,.016), gold, lh/2, 0);
        upright(slab(W-.035,lh-.035,.006,.065,.002), bezel, lh/2, .027);
        add(lidPivot, new THREE.PlaneGeometry(W-.13,(W-.13)*9/16), screenMat, 0, .165 + (W-.13)*9/32, .0312);
        add(lidPivot, new THREE.PlaneGeometry(.48,.065), chinLabel, 0, .085, .0312);
        add(lidPivot, new THREE.CircleGeometry(.014,20), well, 0, lh-.048, .0312);
        add(lidPivot, new THREE.CircleGeometry(.005,12), lamp, .055, lh-.048, .0312);
        const rear = add(lidPivot, new THREE.PlaneGeometry(1.16,.49), rearLabel, 0, lh*.55, -.0275); rear.rotation.y = Math.PI;
        for (const x of [-1.1,1.1]) {
            const h = add(root, new THREE.CylinderGeometry(.05,.05,.42,24), hinge, x, TOP+.028, -D/2+.045);
            h.rotation.z = Math.PI/2;
        }
        lidPivot.rotation.x = -.35;
        // Background laptops never move their parts: merge them to keep the page fast.
        if (!interactive) { mergeStatic(root, lidPivot); mergeStatic(lidPivot); }
        return {root, lidPivot, pressable: interactive ? pressable : [], byCode};
    };
}

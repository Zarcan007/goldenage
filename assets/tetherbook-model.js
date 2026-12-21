// TetherBook chassis based on the Monster Abra A5 V21.9.
function createTetherBookFactory(THREE) {
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const texture = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    // Large studio softboxes give the metal distinct moving highlights.
    const faces = Array.from({length: 6}, (_, i) => {
        const c = canvas(256, 256), g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 256, 256);
        bg.addColorStop(0, '#211b10'); bg.addColorStop(.42, '#a99b78'); bg.addColorStop(.58, '#393023'); bg.addColorStop(1, '#110e09');
        g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
        g.save(); g.translate(128,128); g.rotate((i % 3 - 1) * .33);
        const box = g.createLinearGradient(-100,0,-25,0);
        box.addColorStop(0,'rgba(255,245,215,0)'); box.addColorStop(.14,'#fff5db'); box.addColorStop(.8,'#fff9e9'); box.addColorStop(1,'rgba(255,245,215,0)');
        g.fillStyle = box; g.fillRect(-100,-220,75,440); g.fillStyle = '#d7c49c'; g.fillRect(52,-200,5,400); g.restore();
        return c;
    });
    const env = new THREE.CubeTexture(faces); env.encoding = THREE.sRGBEncoding; env.needsUpdate = true;
    const metal = (color, roughness, metalness) => new THREE.MeshStandardMaterial({color, roughness, metalness, envMap: env, envMapIntensity: 1.25});
    const gold = metal(0xe8b537,.23,.86), edge = metal(0xffdf80,.18,.83), darkGold = metal(0x74501a,.32,.78);
    const black = metal(0x17120a,.48,.35), keyMat = metal(0x292218,.38,.35), inset = metal(0x443416,.38,.62);
    const plain = color => new THREE.MeshBasicMaterial({color});
    const light = plain(0xffc94c);
    function label(text, width, height, opts = {}) {
        const c = canvas(1024, Math.round(1024 * height / width)), g = c.getContext('2d');
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = opts.color || '#ffe29a';
        if (opts.stack) {
            g.font = `500 ${c.height * .43}px Georgia, serif`; g.fillText('GOLDEN AGE',512,c.height*.36,940);
            g.fillRect(110,c.height*.61,804,Math.max(2,c.height*.012));
            g.font = `500 ${c.height * .21}px Georgia, serif`; g.fillText('I N T E R A C T I V E',512,c.height*.79,880);
        } else {
            g.font = `600 ${c.height * .70}px Arial, sans-serif`; g.fillText(text,512,c.height*.51,940);
        }
        return new THREE.MeshBasicMaterial({map: texture(c), transparent: true, depthWrite: false, side: THREE.FrontSide, toneMapped: false});
    }
    const rearLabel = label('',1.16,.49,{stack:true,color:'#382608'});
    const frontLabel = label('TetherBook',.56,.075);
    const displayCanvas = canvas(1200, 640), dg = displayCanvas.getContext('2d');
    dg.fillStyle = '#080705'; dg.fillRect(0,0,1200,640);
    const screenTex = texture(displayCanvas);
    const screenMat = new THREE.MeshBasicMaterial({map:screenTex, toneMapped:false});
    const logo = new Image();
    logo.onload = () => { dg.drawImage(logo,280,0,640,640); screenTex.needsUpdate = true; };
    logo.src = 'assets/golden-age-screen.png';
    const geometryCache = new Map();
    function slab(w,d,h,r) {
        const id = [w,d,h,r].map(v=>v.toFixed(4)).join('/');
        if (geometryCache.has(id)) return geometryCache.get(id);
        r = Math.min(r,w/2,d/2);
        const s = new THREE.Shape(), x=-w/2, y=-d/2;
        s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
        s.lineTo(x+w,y+d-r); s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
        s.lineTo(x+r,y+d); s.quadraticCurveTo(x,y+d,x,y+d-r);
        s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
        const geo = new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:Math.min(.008,h*.18),bevelSize:Math.min(.009,h*.18),bevelSegments:2,steps:1,curveSegments:5});
        geo.translate(0,0,-h/2); geo.rotateX(-Math.PI/2); geometryCache.set(id,geo); return geo;
    }
    function addSlab(parent,w,d,h,r,mat,x,y,z) {
        const m = new THREE.Mesh(slab(w,d,h,r),mat); m.position.set(x,y,z); parent.add(m); return m;
    }
    const planeCache = new Map();
    function plane(w,h) { const id = w.toFixed(4)+'/'+h.toFixed(4); if (!planeCache.has(id)) planeCache.set(id,new THREE.PlaneGeometry(w,h)); return planeCache.get(id); }
    function addPlane(parent,w,h,mat,x,y,z) { const m=new THREE.Mesh(plane(w,h),mat); m.position.set(x,y,z); parent.add(m); return m; }
    // The Abra A5 V21.9 product deck preserves its actual Turkish Q legends,
    // numeric pad, touchpad and power button. The original green lighting is gold-toned.
    const deckTex = new THREE.TextureLoader().load('assets/abra-deck-gold.webp');
    deckTex.encoding = THREE.sRGBEncoding;
    const deckMat = new THREE.MeshBasicMaterial({map:deckTex, toneMapped:false});
    return function buildGoldLaptop(scale=1) {
        const root = new THREE.Group(); root.scale.setScalar(scale);
        const w=3.2,d=2.15;
        addSlab(root,w-.035,d-.035,.075,.12,darkGold,0,-.055,0);
        addSlab(root,w,d,.075,.12,gold,0,.012,0);
        addSlab(root,w-.035,d-.035,.012,.11,edge,0,.056,0);
        // Real Abra keyboard deck, inset into the metallic chassis.
        const deck=addPlane(root,w-.085,d-.075,deckMat,0,.074,0);
        deck.rotation.x=-Math.PI/2;
        addPlane(root,.54,.072,frontLabel,0,-.005,d/2+.013);
        // Hinged display assembly, with matching branded rear and inset OLED.
        const lidPivot=new THREE.Group(); lidPivot.position.set(0,.062,-d/2+.025); root.add(lidPivot);
        const lh=1.84;
        const lidShell=addSlab(lidPivot,w,lh,.054,.075,gold,0,0,0);
        lidShell.rotation.x=Math.PI/2; lidShell.position.set(0,lh/2,0);
        addPlane(lidPivot,w-.07,lh-.07,black,0,lh/2,.039);
        addPlane(lidPivot,w-.16,lh-.23,screenMat,0,lh/2+.035,.043);
        addPlane(lidPivot,.48,.065,frontLabel,0,.075,.046);
        const rear=addPlane(lidPivot,1.16,.49,rearLabel,0,lh*.57,-.041); rear.rotation.y=Math.PI;
        const cam=new THREE.Mesh(new THREE.CircleGeometry(.013,16),light); cam.position.set(0,lh-.054,.045); lidPivot.add(cam);
        for(const x of [-1.12,1.12]) {
            const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.058,.058,.38,16),darkGold);
            hinge.rotation.z=Math.PI/2; hinge.position.set(x,.065,-d/2+.04); root.add(hinge);
        }
        lidPivot.rotation.x=-.35;
        return {root,lidPivot};
    };
}

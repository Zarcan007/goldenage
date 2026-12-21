// Procedural TetherBook chassis, inspired by the Tulpar T7 gaming notebook.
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
    const displayCanvas = canvas(1024, 640), dg = displayCanvas.getContext('2d');
    dg.fillStyle = '#080705'; dg.fillRect(0,0,1024,640);
    const screenTex = texture(displayCanvas);
    const screenMat = new THREE.MeshBasicMaterial({map:screenTex, toneMapped:false});
    const logo = new Image();
    logo.onload = () => { dg.drawImage(logo,192,0,640,640); screenTex.needsUpdate = true; };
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
    // One atlas supplies the legends for every physical key on every laptop.
    const atlas = canvas(1024,1024), ag = atlas.getContext('2d');
    const atlasTex = texture(atlas), keyLegend = new THREE.MeshBasicMaterial({map:atlasTex,transparent:true,depthWrite:false,toneMapped:false});
    const legends = new Map();
    function legendGeometry(txt) {
        if (legends.has(txt)) return legends.get(txt);
        const n=legends.size, col=n%16, row=Math.floor(n/16), cell=64;
        ag.fillStyle='#ffe4a0'; ag.textAlign='center'; ag.textBaseline='middle';
        ag.font=`600 ${txt.length > 4 ? 13 : txt.length > 2 ? 18 : 25}px Arial, sans-serif`;
        ag.fillText(txt,col*cell+32,row*cell+32,58); atlasTex.needsUpdate=true;
        const geo = new THREE.PlaneGeometry(.108,.108), uv=geo.attributes.uv;
        for(let j=0;j<uv.count;j++) uv.setXY(j,(col+uv.getX(j))/16,1-(row+1-uv.getY(j))/16);
        geo.rotateX(-Math.PI/2); legends.set(txt,geo); return geo;
    }
    // Standard ANSI full-size layout with separate navigation and numeric blocks.
    const rows = [
        [['Esc',1.3],['',.55],...Array.from({length:12},(_,i)=>['F'+(i+1),1.09])],
        [['`',1],...Array.from('1234567890').map(t=>[t,1]),['-',1],['=',1],['Back',2]],
        [['Tab',1.5],...Array.from('QWERTYUIOP').map(t=>[t,1]),['[',1],[']',1],['\\',1.5]],
        [['Caps',1.75],...Array.from('ASDFGHJKL').map(t=>[t,1]),[';',1],["'",1],['Enter',2.25]],
        [['Shift',2.25],...Array.from('ZXCVBNM').map(t=>[t,1]),[',',1],['.',1],['/',1],['Shift',2.75]],
        [['Ctrl',1.25],['Fn',1],['Win',1.25],['Alt',1.25],['',6.25],['Alt',1.25],['Menu',1.25],['Ctrl',1.75]]
    ];
    const nav = [[0,0,'Prt'],[1,0,'Scr'],[2,0,'Pause'],[0,1,'Ins'],[1,1,'Home'],[2,1,'PgUp'],[0,2,'Del'],[1,2,'End'],[2,2,'PgDn'],[1,4,'↑'],[0,5,'←'],[1,5,'↓'],[2,5,'→']];
    const num = [[0,0,'Num'],[1,0,'/'],[2,0,'*'],[3,0,'-'],[0,1,'7'],[1,1,'8'],[2,1,'9'],[3,1,'+',1,2],[0,2,'4'],[1,2,'5'],[2,2,'6'],[0,3,'1'],[1,3,'2'],[2,3,'3'],[3,3,'Enter',1,2],[0,4,'0',2],[2,4,'.']];
    return function buildGoldLaptop(scale=1) {
        const root = new THREE.Group(); root.scale.setScalar(scale);
        const w=3.2,d=2.15;
        addSlab(root,w-.035,d-.035,.075,.12,darkGold,0,-.055,0);
        addSlab(root,w,d,.075,.12,gold,0,.012,0);
        addSlab(root,w-.035,d-.035,.012,.11,edge,0,.056,0);
        // Keyboard recess and raised individual sculpted keycaps.
        addSlab(root,2.99,1.20,.015,.065,black,0,.072,-.30);
        const unit=.126, gap=.018, pitch=.183, left=-1.43, z0=-.80;
        function key(txt,x,z,uw=1,uh=1) {
            const kw=uw*unit-gap, kd=uh*pitch-.038;
            addSlab(root,kw,kd,.027,.022,keyMat,x+uw*unit/2,.094,z+uh*pitch/2);
            if(txt) { const p=new THREE.Mesh(legendGeometry(txt),keyLegend); p.position.set(x+uw*unit/2,.119,z+uh*pitch/2); root.add(p); }
        }
        rows.forEach((row,r)=>{ let x=left; row.forEach(([txt,uw])=>{ if(txt || r===5) key(txt,x,z0+r*pitch,uw); x+=uw*unit; }); });
        const navX=left+15*unit+.035, numX=navX+3*unit+.035;
        nav.forEach(([x,r,t])=>key(t,navX+x*unit,z0+r*pitch));
        num.forEach(([x,r,t,uw=1,uh=1])=>key(t,numX+x*unit,z0+(r+1)*pitch,uw,uh));
        // Glass touchpad and perimeter trim.
        addSlab(root,.91,.49,.012,.055,edge,-.28,.073,.73);
        addSlab(root,.88,.46,.012,.047,inset,-.28,.084,.73);
        addPlane(root,.54,.072,frontLabel,0,-.005,d/2+.013);
        for(let i=0;i<28;i++) addSlab(root,.035,.027,.009,.009,black,-1.32+i*.097,.069,-.963);
        // Hinged display assembly, with matching branded rear and inset OLED.
        const lidPivot=new THREE.Group(); lidPivot.position.set(0,.062,-d/2+.025); root.add(lidPivot);
        const lidShell=addSlab(lidPivot,w,d,.054,.11,gold,0,0,0);
        // Slabs are horizontal by default. Stand the lid upright about its center.
        lidShell.rotation.x=Math.PI/2; lidShell.position.set(0,d/2,0);
        addPlane(lidPivot,w-.09,d-.09,black,0,d/2,.039);
        addPlane(lidPivot,w-.19,d-.22,screenMat,0,d/2-.018,.043);
        const rear=addPlane(lidPivot,1.16,.49,rearLabel,0,d*.57,-.041); rear.rotation.y=Math.PI;
        const cam=new THREE.Mesh(new THREE.CircleGeometry(.016,16),light); cam.position.set(0,d-.067,.045); lidPivot.add(cam);
        for(const x of [-1.12,1.12]) {
            const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.058,.058,.38,16),darkGold);
            hinge.rotation.z=Math.PI/2; hinge.position.set(x,.065,-d/2+.04); root.add(hinge);
        }
        lidPivot.rotation.x=-.35;
        return {root,lidPivot};
    };
}

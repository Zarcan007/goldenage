/* Separate painted armor pieces pivot at their joints. The original artwork
   supplies the color and detail for every piece. */
window.NeonArmor = (() => {
    function create(scene, gold, texture) {
        const w = gold ? 404 : 378, h = 996, cx = gold ? 202 : 191;
        const point = (x,y) => new THREE.Vector3(x-w/2,h-y,0);
        const material = new THREE.MeshBasicMaterial({
            map: texture, transparent: true, alphaTest: .035,
            side: THREE.DoubleSide, depthWrite: true
        });
        function joint(parent, x, y) {
            const g = new THREE.Group(), p = point(x,y);
            g.position.copy(p);
            if (parent) {
                g.position.sub(parent.userData.bind);
                parent.add(g);
            } else scene.add(g);
            g.userData.bind = p;
            return g;
        }
        function piece(parent, outline, depth = 0) {
            const contour = outline.map(([x,y]) => new THREE.Vector2(x-w/2,h-y));
            const faces = THREE.ShapeUtils.triangulateShape(contour, []);
            const geometry = new THREE.BufferGeometry();
            const positions = [], uv = [];
            outline.forEach(([x,y]) => {
                const p = point(x,y);
                positions.push(p.x,p.y,0);
                uv.push(x/w,1-y/h);
            });
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
            geometry.setIndex(faces.flat());
            const mesh = new THREE.Mesh(geometry,material);
            mesh.position.copy(parent.userData.bind).multiplyScalar(-1);
            mesh.position.z += depth;
            parent.add(mesh);
        }
        const pelvis = joint(null,cx,420);
        const torso = joint(pelvis,cx,390);
        const head = joint(torso,cx,150);
        const arms = [], legs = [];
        // The seam follows the space between the arms and torso.
        const seam = [[105,145],[108,190],[110,230],[108,275],[105,315],
            [100,355],[96,390],[94,425],[94,460],[95,500],[99,540]];
        const sx = x => x + (gold ? 11 : 0);
        const sideX = (x,s) => s < 0 ? sx(x) : 2*cx-sx(x);
        function edge(y) {
            for (let i=1;i<seam.length;i++) {
                if (y <= seam[i][1]) {
                    const [a,ay]=seam[i-1], [b,by]=seam[i];
                    return a+(b-a)*Math.max(0,Math.min(1,(y-ay)/(by-ay)));
                }
            }
            return seam[seam.length-1][0];
        }
        function boundary(s,top,bottom,offset=0) {
            const ys = [top,...seam.map(v=>v[1]).filter(y=>y>top&&y<bottom),bottom];
            return ys.map(y=>[sideX(edge(y)+offset,s),y]);
        }
        piece(head, [[cx-70,0],[cx+70,0],[cx+65,95],[cx+42,135],
            [cx+38,162],[cx-38,162],[cx-45,130],[cx-65,95]], 5);
        piece(torso, [...boundary(-1,145,410,4),...boundary(1,145,410,4).reverse()], 2);
        piece(pelvis, [...boundary(-1,397,475,2),...boundary(1,397,475,2).reverse()], 1);
        for (const s of [-1,1]) {
            const shoulder = joint(torso,cx+s*(gold?110:103),193);
            const elbow = joint(shoulder,cx+s*(gold?151:140),335);
            const wrist = joint(elbow,cx+s*(gold?165:151),450);
            function armPart(parent,top,bottom) {
                const outer = s<0 ? 0 : w;
                piece(parent, [[outer,top],...boundary(s,top,bottom,-3),[outer,bottom]], 4);
            }
            armPart(shoulder,145,347);
            armPart(elbow,325,462);
            armPart(wrist,439,535);
            arms.push({s, upper:shoulder, fore:elbow, hand:wrist});
            const thigh = joint(pelvis,cx+s*55,425);
            const shin = joint(thigh,cx+s*(gold?77:69),665);
            const foot = joint(shin,cx+s*(gold?130:116),926);
            function legPart(parent,top,bottom) {
                const outer = top >= 540 ? [[s<0?0:w,top],[s<0?0:w,bottom]]
                    : boundary(s,top,Math.min(bottom,540),3);
                if (top < 540 && bottom>540) outer.push([s<0?0:w,bottom]);
                const inner = s<0 ? cx+5 : cx-5;
                piece(parent,[...outer,[inner,bottom],[inner,top]],3);
            }
            legPart(thigh,418,680);
            legPart(shin,649,937);
            legPart(foot,915,996);
            legs.push({s,thigh,shin,foot});
        }
        return {pelvis,torso,head,arms,legs};
    }
    return {create};
})();

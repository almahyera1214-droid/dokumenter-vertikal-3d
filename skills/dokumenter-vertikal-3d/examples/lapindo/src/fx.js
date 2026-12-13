import * as THREE from 'three';
import { U, NOISE, MUDFIELD, SKYFN, rng, V } from './shared.js';

const shared = () => ({ uT: U.uT, uR: U.uR, uL: U.uL, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uZenith: U.uZenith, uHorizon: U.uHorizon, uCloud: U.uCloud, uFog: U.uFog });

export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared(),
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT; ${NOISE} ${SKYFN} varying vec3 vD; void main(){ gl_FragColor=vec4(skyColor(normalize(vD),1.),1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), m); s.renderOrder = -10; s.frustumCulled = false; return s;
}

/* ---------- lumpur basah ---------- */
export function makeMud(extra) {
  const geo = new THREE.PlaneGeometry(330, 232, 560, 400).rotateX(-Math.PI / 2).translate(0, 0, -60);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...shared(), ...extra },
    vertexShader: /* glsl */`
      ${NOISE} ${MUDFIELD}
      uniform float uMound;
      varying vec3 vW; varying float vTh;
      void main(){
        vec3 p = position;
        vec2 q = p.xz;
        float th = mudThick(q);
        float d = length(q);
        float wob = (sin(d*.85 - uT*2.4 + vn(q*.12)*6.)*.07 + (vn(q*.22+uT*.05)-.5)*.5) * smoothstep(.1,1.2,th);
        float mound = uMound*exp(-d*d/22.)*(1.+.25*vn(q*.9-uT*2.));
        vTh = th;
        p.y = th>.001 ? th - .14 + wob + mound : -1.;
        vW = p;
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /* glsl */`
      ${NOISE} ${MUDFIELD} ${SKYFN}
      uniform float uFog;
      varying vec3 vW; varying float vTh;
      float detail(vec2 p){
        float d = length(p)+.001; vec2 dir = p/d;
        float a = fract(uT*.085), b = fract(uT*.085+.5), w = abs(a-.5)*2.;
        vec2 wp = vec2(fbm(p*.11), fbm(p*.11+5.2))*5.;
        float n1 = fbm((p - dir*a*9. + wp)*.34);
        float n2 = fbm((p - dir*b*9. + wp)*.34 + 3.7);
        float h = mix(n1,n2,w)*.9;
        float rg = d + fbm(p*.16)*7.;
        h += sin(rg*1.9 - uT*2.)*.055*exp(-d/45.);                      // riak aliran dari pusat
        vec2 c = floor(p/2.6), f = fract(p/2.6)-.5;                      // gelembung panas
        float k = h21(c), cyc = fract(uT*(.25+k*.5)+k*7.);
        vec2 o = (vec2(h21(c+3.1),h21(c+8.7))-.5)*.5;
        float r = .06 + cyc*.26, rr = length(f-o);
        if(k>.55) h += exp(-d/26.)*(rr<r ? sqrt(max(r*r-rr*rr,0.))*1.0*step(cyc,.82) : -exp(-pow((rr-r)*16.,2.))*.12*step(.82,cyc));
        return h + vn(p*3.3)*.035;
      }
      void main(){
        float th = mudThick(vW.xz);
        if(th<.03) discard;
        vec2 p = vW.xz; float e = .12;
        float dist = length(cameraPosition - vW);
        float lod = clamp(1.-(dist-60.)/240., .18, 1.);
        float h0 = detail(p), hx = detail(p+vec2(e,0.)), hz = detail(p+vec2(0.,e));
        vec3 gn = normalize(cross(dFdx(vW), dFdy(vW))); if(gn.y<0.) gn=-gn;
        vec3 N = normalize(gn + vec3(-(hx-h0)/e, 0., -(hz-h0)/e)*.85*lod);
        vec3 Vv = normalize(cameraPosition - vW);
        float d = length(p);
        float big = fbm(p*.045 + vec2(fbm(p*.02)*3., -uT*.01));
        float crust = smoothstep(.50,.66, fbm(p*.075+11.) + smoothstep(14.,70.,d)*.13 - .05) * smoothstep(9.,26.,d);
        float wet = mix(1., .10, crust);
        vec3 alb = mix(vec3(.040,.031,.024), vec3(.135,.108,.082), smoothstep(.3,.72,big));
        alb = mix(alb, vec3(.215,.186,.148)*(.8+.4*vn(p*1.7)), crust);
        float crk = abs(vn(p*.55+vn(p*1.3)*.8)-.5);
        alb *= 1. - crust*(1.-smoothstep(.0,.035,crk))*.55;
        alb = mix(alb, vec3(.21,.17,.125), smoothstep(.55,.0,th)*.6);        // tepi encer
        float ndl = max(dot(N,uSunDir),0.), ndv = max(dot(N,Vv),0.);
        vec3 amb = mix(uHorizon, uZenith, clamp(N.y,0.,1.))*.75 + .12;
        vec3 col = alb*(uSunCol*ndl*1.9 + amb) * (.72 + .55*h0);
        vec3 R = reflect(-Vv, N); R.y = abs(R.y);
        float F = .035 + .965*pow(1.-ndv, 5.);
        vec3 refl = skyColor(R, dist<130. ? 1. : 0.) * vec3(.74,.64,.54);
        col = mix(col, refl*.85, clamp(F*wet*.82 + .02*wet, 0., .85));
        vec3 H = normalize(uSunDir + Vv);
        float nh = max(dot(N,H),0.);
        col += uSunCol*(pow(nh, 420.)*9.*wet + pow(nh, 60.)*.35*wet + pow(nh,8.)*.04);
        float fog = 1.-exp(-pow(uFog*dist,2.));
        col = mix(col, skyColor(normalize(vec3(-Vv.x,.015,-Vv.z)),0.), fog);
        gl_FragColor = vec4(col,1.);
      }`,
  });
  mat.extensions = { derivatives: true };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; return m;
}

/* ---------- uap ---------- */
export function makeSteam() {
  const R = rng(77), N = 620, base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  const s = new Float32Array(N * 4), k = new Float32Array(N);
  for (let i = 0; i < N; i++) { s.set([R(), R(), R(), R()], i * 4); k[i] = i < 260 ? 0 : 1; }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(k, 1)); g.instanceCount = N;
  const uni = { ...shared(), uSteam: { value: 0 }, uWisp: { value: 0 }, uTall: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      ${NOISE} ${MUDFIELD}
      uniform float uSteam,uWisp,uTall,uFog; uniform vec3 uSunDir;
      attribute vec4 seed; attribute float kind;
      varying vec2 vUv; varying float vA, vS, vSun, vFog;
      void main(){
        vUv = uv; vS = seed.w;
        float life = kind<.5 ? 7.+seed.y*4. : 5.+seed.y*5.;
        float age = fract(uT/life + seed.x);
        vec3 c; float size;
        if(kind<.5){
          float a = seed.z*6.283;
          c = vec3(cos(a)*seed.w*3., 1.+uL, sin(a)*seed.w*3.);
          c.y += pow(age,.8)*(26.+seed.y*16.)*uTall;
          c.x += age*age*(16.+seed.w*6.) + sin(age*9.+seed.z*20.)*2.*age;
          c.z += cos(age*7.+seed.x*20.)*2.5*age - age*4.;
          size = 2.5 + age*(14.+seed.z*6.)*(.45+.55*uTall);
          vA = uSteam*smoothstep(0.,.06,age)*pow(1.-age,1.5)*.40;
        } else {
          float a = seed.z*6.283, r = sqrt(seed.w)*min(uR,85.);
          c = vec3(cos(a)*r, 0., sin(a)*r*.9);
          if(c.z>50.) c.z = 50.-seed.y*20.;
          float th = mudThick(c.xz);
          c.y = th + .3 + age*7.; c.x += age*5.;
          size = 2. + age*7.;
          vA = uWisp*step(.1,th)*sin(3.14159*age)*.085;
        }
        vec4 mv = viewMatrix*vec4(c,1.);
        float cr = sin(seed.x*40. + uT*.12*(seed.y-.5)), cc = cos(seed.x*40. + uT*.12*(seed.y-.5));
        mv.xy += mat2(cc,cr,-cr,cc)*position.xy*size;
        vec3 sv = (viewMatrix*vec4(uSunDir,0.)).xyz;
        vSun = dot(normalize(position.xy+vec2(1e-4)), normalize(sv.xy+vec2(1e-4)))*length(position.xy)*2.;
        vA *= smoothstep(1.5, 9., -mv.z);
        vFog = 1.-exp(-pow(uFog*-mv.z,2.));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      ${NOISE}
      uniform vec3 uSunCol,uHorizon,uZenith;
      varying vec2 vUv; varying float vA, vS, vSun, vFog;
      void main(){
        vec2 q = vUv-.5; float r = length(q)*2.;
        float n = fbm(vUv*3.2 + vS*31.);
        float a = vA*smoothstep(1., .15, r + (n-.5)*1.25);
        if(a<.004) discard;
        vec3 shade = mix(uHorizon, uZenith, .35)*.55 + .12;
        vec3 lit = uHorizon*.5 + uSunCol*.48 + .14;
        vec3 col = mix(shade, lit, clamp(.5 + vSun*.55 + (n-.5)*.9, 0., 1.));
        col = mix(col, uHorizon, vFog);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.u = uni; return mesh;
}

/* ---------- semburan: gumpalan lumpur balistik ---------- */
export function makeJet() {
  const R = rng(5), N = 2800, ico = new THREE.IcosahedronGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry(); g.attributes.position = ico.attributes.position; g.attributes.normal = ico.attributes.normal; g.index = ico.index;
  const s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = R();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
  const uni = { ...shared(), uJet: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: /* glsl */`
      uniform float uT,uL,uJet; attribute vec4 seed; varying vec3 vN, vW;
      void main(){
        float life = 1.1+seed.y*1.5, age = fract(uT/life+seed.x)*life;
        float a = seed.z*6.283, sp = pow(seed.w,2.);
        float vy = (7.+seed.x*11.)*uJet, vr = (.3+sp*5.)*uJet;
        vec3 c = vec3(cos(a)*(.4+vr*age), uL + vy*age - 7.5*age*age, sin(a)*(.4+vr*age));
        float s = (.028+.17*pow(1.-seed.w,3.)) * step(.001,uJet) * step(uL-.3, c.y);
        vec3 vel = vec3(cos(a)*vr, vy-15.*age, sin(a)*vr);
        vec3 dir = normalize(vel);
        vec3 p = position*s; p += dir*dot(position,dir)*s*2.6;
        vN = normal; vW = c+p;
        gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.);
      }`,
    fragmentShader: /* glsl */`
      uniform float uT; ${NOISE} ${SKYFN} varying vec3 vN, vW;
      void main(){
        vec3 N = normalize(vN), Vv = normalize(cameraPosition-vW);
        vec3 col = vec3(.085,.065,.048)*(uSunCol*max(dot(N,uSunDir),0.)*1.8 + uHorizon*.6+.15);
        float F = .05+.95*pow(1.-max(dot(N,Vv),0.),5.);
        col = mix(col, skyColor(reflect(-Vv,N),0.)*vec3(.40,.31,.23), F*.4);
        col = col*.74 + uSunCol*pow(max(dot(N,normalize(uSunDir+Vv)),0.),90.)*.4;
        gl_FragColor = vec4(col,1.);
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.u = uni;
  // inti semburan: pilar lumpur yang bergolak
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.9, 1, 96, 80, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.DoubleSide,
    vertexShader: /* glsl */`${NOISE} uniform float uT,uL,uJet; varying vec3 vN, vW;
      vec3 f(vec3 p){ float a=atan(p.z,p.x), h=p.y*max(uJet,0.)*6.;
        float n = vn(vec2(a*3., h*1.3-uT*9.))*.8 + vn(vec2(a*8., h*3.-uT*15.))*.35;
        float k = (1.-smoothstep(.72,1.,p.y))*min(uJet*1.4,1.);
        return vec3(p.x*(.35+n)*k, uL+1.2+h+(vn(vec2(a*5.,uT*4.))-.5)*p.y*2.2, p.z*(.35+n)*k); }
      void main(){ vec3 p=position; vec3 c=f(p);
        float a=atan(p.z,p.x), r=length(p.xz);
        vec3 ta=f(vec3(cos(a+.04)*r,p.y,sin(a+.04)*r))-c, tb=f(vec3(p.x,p.y+.015,p.z))-c;
        vN=normalize(cross(tb,ta)+1e-5); vW=c; gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`,
    fragmentShader: m.fragmentShader,
  }));
  col.frustumCulled = false; mesh.add(col);
  return mesh;
}

/* ---------- debu cahaya / burung ---------- */
export function makeMotes() {
  const R = rng(9), N = 700, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) p.set([(R() - 0.5) * 140, R() * 34, (R() - 0.5) * 140], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: shared(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT; varying float vA; void main(){ vec3 p=position; p.x+=sin(uT*.21+p.z)*2.; p.y+=sin(uT*.33+p.x)*1.2;
      vec4 mv=viewMatrix*vec4(p,1.); gl_PointSize=clamp(90./-mv.z,1.,7.); vA=smoothstep(2.,12.,-mv.z)*(.5+.5*sin(uT*1.4+position.x*9.)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uSunCol; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uSunCol*.6, smoothstep(1.,0.,r)*vA*.35); }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

/* ---------- jejak kampung di bawah lumpur ---------- */
export function makeGhost(footprints, places) {
  const pts = [];
  const house = (x, z, w, d, h, roof, y) => {
    const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    for (let i = 0; i < 4; i++) { const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
      pts.push(x + ax, y, z + az, x + bx, y, z + bz, x + ax, y + h, z + az, x + bx, y + h, z + bz, x + ax, y, z + az, x + ax, y + h, z + az); }
    for (const sx of [-w / 2, w / 2]) pts.push(x + sx, y + h, z - d / 2, x + sx, y + h + roof, z, x + sx, y + h + roof, z, x + sx, y + h, z + d / 2);
    pts.push(x - w / 2, y + h + roof, z, x + w / 2, y + h + roof, z);
  };
  const Y = 4.6;
  footprints.filter(([x, z]) => Math.hypot(x, z) < 100 && z < 49).forEach(([x, z]) => house(x, z, 5.6, 4.6, 2.4, 1.7, Y));
  house(places.school.x, places.school.z - 2, 18, 6.4, 3.6, 2.3, Y); house(places.house.x, places.house.z, 8.4, 6, 3.3, 1.9, Y);
  house(places.mosque.x, places.mosque.z, 10, 10, 4.2, 4, Y); house(places.factory.x, places.factory.z, 20, 11, 6, 2, Y);
  for (let x = -90; x < 90; x += 6) pts.push(x, Y, 29, x + 3.5, Y, 29, x, Y, 33, x + 3.5, Y, 33);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const uni = { uA: { value: 0 }, uT: U.uT };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uA,uT; varying vec3 vP; void main(){ float wave=smoothstep(0.,1.,uA*2.2 - length(vP.xz)/90.);
      float pulse=.75+.25*sin(uT*2.2-length(vP.xz)*.18); gl_FragColor=vec4(vec3(2.6,1.55,.62)*pulse, wave*uA*.85); }`,
  });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 8; o.userData.u = uni; return o;
}

/* ---------- diorama penampang bawah tanah ---------- */
export const CUT_Y = -600;
export function makeCutaway() {
  const g = new THREE.Group(); g.position.y = CUT_Y;
  const uni = { uT: U.uT, uBore: { value: 0 }, uQuake: { value: 0 }, uFlow: { value: 0 } };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(40, 56).translate(0, -28, 0), new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      ${NOISE} uniform float uT,uBore,uQuake,uFlow; varying vec2 vP;
      float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
      void main(){
        vec2 p=vP;
        float y = -p.y + (fbm(vec2(p.x*.12, p.y*.05))-.5)*3.4 + sin(p.x*.17)*.9;
        vec3 c;
        if(y<3.5) c=vec3(.16,.11,.065); else if(y<13.) c=vec3(.34,.255,.15);
        else if(y<30.) c=vec3(.115,.125,.135); else if(y<41.) c=vec3(.215,.13,.09); else c=vec3(.36,.34,.27);
        float grain = fbm(p*1.6);
        c *= .72 + .6*grain;
        c *= .88 + .2*step(.5, fract(y*.62 + fbm(p*.3)));
        if(y>13.&&y<30.) c += vec3(.02,.028,.035)*fbm(p*vec2(.3,1.4)+vec2(uT*.04,0.));
        if(y>41.) c *= 1.-.45*step(.72,vn(p*1.1));
        for(float b=0.; b<4.; b++){ float yy = b<.5?3.5 : b<1.5?13. : b<2.5?30. : 41.; c = mix(c, vec3(.02), 1.-smoothstep(.0,.22,abs(y-yy))); }
        // sesar
        float fl = seg(p, vec2(17.,-6.), vec2(1.,-54.)) + (vn(p*.8)-.5)*.6;
        c = mix(c, vec3(.015), 1.-smoothstep(.05,.3,fl));
        c += vec3(.9,.16,.08)*exp(-fl*fl*.9)*uQuake*(1.+.5*sin(uT*16.));
        // gelombang gempa dari barat daya
        float d = length(p-vec2(-34.,-40.));
        float ring = pow(.5+.5*sin(d*1.05 - uT*9.),10.);
        c += vec3(1.5,.5,.18)*ring*uQuake*exp(-max(d-16.,0.)/32.);
        // tekanan di sekitar ujung sumur
        float bd = length(p-vec2(-6.,-43.));
        c += vec3(1.7,.95,.25)*uBore*(exp(-bd*bd/22.)*(.7+.3*sin(uT*6.)) + exp(-pow(bd-mod(uT*7.,14.),2.))*.35*exp(-bd/10.));
        // saluran lumpur naik
        float cx = 4.5 + sin(p.y*.19)*2.2 + (vn(vec2(p.y*.5, 3.))-.5)*1.2;
        float w = mix(.55, 2.2, smoothstep(-6.,-24., p.y))*(1.-smoothstep(-29.,-34.,p.y));
        float head = -30. + uFlow*31.;
        float inside = (1.-smoothstep(w*.6, w*1.25, abs(p.x-cx))) * step(p.y, head) * step(-32., p.y);
        vec3 mud = vec3(.20,.135,.08)*(.6+.9*fbm(vec2(p.x*1.4, p.y*.8 - uT*3.5))) + vec3(.55,.3,.12)*pow(vn(vec2(p.x*2., p.y*1.3-uT*7.)),4.);
        c = mix(c, mud, inside*step(.01,uFlow));
        c *= .55 + .75*smoothstep(-56.,-2.,p.y);
        c *= 1.-.5*smoothstep(12.,20.,abs(p.x));
        gl_FragColor=vec4(c*1.35,1.);
      }`,
  }));
  g.add(face);
  const soil = new THREE.MeshBasicMaterial({ color: '#1d150e' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(40, 55.9, 14).translate(0, -28, -7.1), soil); g.add(body);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(40, 14).rotateX(-Math.PI / 2).translate(0, 0.06, -7), new THREE.MeshStandardMaterial({ color: '#46602a', roughness: 0.9 })); g.add(top);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6.4, 48).rotateX(-Math.PI / 2).translate(4.5, 0.14, -4.5), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.18, metalness: 0.3 })); g.add(pool);
  const pipeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3) });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 43, 10), pipeM); pipe.position.set(-6, -21.5, 0.3); g.add(pipe);
  for (const y of [-4, -12, -20, -28]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 10), pipeM); c.position.set(-6, y, 0.3); g.add(c); }
  const bit = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 8).rotateX(Math.PI), pipeM); bit.position.set(-6, -43.6, 0.3); g.add(bit);
  g.userData.u = uni; return g;
}

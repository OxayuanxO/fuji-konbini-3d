// 天空、星月、雲與富士山
import * as THREE from 'three';
import { U, noise3, rnd, rr, clamp, smooth } from './kit.js';

export const SKY = {
  uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
  uCloud: { value: new THREE.Color() }, uCloudSh: { value: new THREE.Color() }, uCov: { value: .2 }, uPuff: { value: .5 },
  uGlow: { value: new THREE.Color() }, uSunVis: { value: new THREE.Vector3(0, .2, -1) }, uStar: { value: 0 },
};
export const FUJI = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uHazeAmt: { value: .8 }, uAlp: { value: 0 } };

export const SKY_GLSL = /* glsl */`
uniform vec3 uZen,uMid,uHor,uGlow,uSunVis;
vec3 skyGrad(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.30,y)); c=mix(c,uZen,smoothstep(.20,.74,y));
  float s=max(dot(d,uSunVis),0.); c+=uGlow*(pow(s,5.)*.35+pow(s,40.)*.6)*(1.-smoothstep(.0,.75,y)*.6);
  return c;
}`;

export function makeSky() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8200, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...SKY, uTime: U.uTime, uNoise: U.uNoise },
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: SKY_GLSL + /* glsl */`
      varying vec3 vD; uniform sampler2D uNoise; uniform float uTime,uCov; uniform vec3 uCloud;
      void main(){ vec3 d=normalize(vD); vec3 c=skyGrad(d);
        if(d.y>.02){ vec2 p=d.xz/(d.y+.16); vec2 t=vec2(uTime*.0011,uTime*.0003);
          vec2 q=vec2(p.x*.11+p.y*.03,p.y*.20)+t; float w=texture2D(uNoise,q*.6+7.3).g;
          float n=texture2D(uNoise,q+w*.05).r*.62+texture2D(uNoise,q*3.1+t*2.+w*.1).g*.28+texture2D(uNoise,q*8.).b*.1;
          float a=smoothstep(1.-uCov-.18,1.-uCov+.42,n)*smoothstep(.03,.32,d.y);
          c=mix(c,uCloud,a*.8); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float dn=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor.rgb+=(dn-.5)/255.;
      }` }));
  dome.renderOrder = -20; dome.frustumCulled = false; g.add(dome);

  const n = 1700, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, y = Math.pow(rnd(), .8) * .98 + .03, r = Math.sqrt(1 - Math.min(y * y, .999)); p.set([Math.cos(a) * r * 8000, y * 8000, Math.sin(a) * r * 8000], i * 3); s.set([Math.pow(rnd(), 5) * 2.7 + 1.15, rnd() * 6.28], i * 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const px = { value: 1 };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uStar: SKY.uStar, uPx: px },
    vertexShader: `attribute vec2 aS; uniform float uTime,uPx; varying float vA; void main(){ vA=.55+.45*sin(uTime*1.3+aS.y*9.); vA*=smoothstep(.04,.3,position.y/8000.)*min(aS.x,1.6)*.85; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=aS.x*uPx*1.25; }`,
    fragmentShader: `uniform float uStar; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.86,.92,1.)*(1.-smoothstep(.15,.5,d))*vA*uStar,1.); }` }));
  stars.renderOrder = -19; stars.frustumCulled = false; g.add(stars);

  // 月亮（置於山頂左上，不遮擋主角）
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uStar: SKY.uStar, uNoise: U.uNoise },
    vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform float uStar; uniform sampler2D uNoise; void main(){ float r=length(v)*6.; float d=1.-smoothstep(.93,1.,r); vec2 q=v*6.; float cr=smoothstep(.42,.7,texture2D(uNoise,q*.22+.3).r);
      vec3 c=vec3(1.,.97,.88)*d*(1.25-.45*cr)*(.75+.25*sqrt(max(1.-r*r,0.))); c+=vec3(.55,.68,1.)*exp(-max(r-1.,0.)*1.7)*.16*(1.-smoothstep(3.5,6.,r)); gl_FragColor=vec4(c*uStar*uStar,1.); }` }));
  const ma = -.44, me = .62; moon.position.set(Math.sin(ma) * Math.cos(me) * 7600, Math.sin(me) * 7600, -Math.cos(ma) * Math.cos(me) * 7600); moon.lookAt(0, 0, 0); moon.renderOrder = -18; g.add(moon);
  return { group: g, px };
}

/* 富士山：極座標高度場。幾何在縱深方向壓縮，法線仍取真實比例，因此近景照明正確又能保持巨大仰角 */
export function makeFuji(hq) {
  const H = 1900, R = 7100, SQ = .34, r0 = 215, nT = hq ? 900 : 480, nR = hq ? 300 : 170, span = 1.95;
  const N = nT * nR, tp = new Float32Array(N * 3), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), aux = new Float32Array(N * 4), K = 2.6, eK = Math.exp(-K);
  const F = [4.2, 9.5, 21, 46], A = [.46, .29, .16, .09];
  for (let j = 0; j < nR; j++) {
    const r = R * Math.pow(j / (nR - 1), 1.95), e = Math.max(0, (r - r0) / (R - r0));
    for (let i = 0; i < nT; i++) {
      const th = -span + 2 * span * i / (nT - 1), sx = Math.sin(th), cz = Math.cos(th);
      let p = (Math.exp(-K * e) - eK) / (1 - eK), g = 0;
      const tw = th + noise3(sx * 2, cz * 2, r / R * 5) * .10 * smooth(.02, .3, e), sx2 = Math.sin(tw), cz2 = Math.cos(tw);
      for (let k = 0; k < 4; k++) g += A[k] * (1 - Math.min(1, Math.abs(noise3(sx2 * F[k] + k * 31, cz2 * F[k], r / R * (3 + k * 5) + k * 7)) * 2.3));
      const amp = .062 * smooth(0, .07, e) * (1 - .55 * smooth(.3, .9, e));
      // 山頂火口緣：右側劍峰較高、左肩略高、中央微凹
      const rim = Math.exp(-Math.pow(Math.max(0, r - r0) / 330, 1.3)) * Math.min(1, r / r0);
      p += rim * (.020 * Math.exp(-Math.pow((th - .98) / .34, 2)) + .013 * Math.exp(-Math.pow((th + .85) / .42, 2)) + .010 * noise3(th * 5.5, 3.3, r * .004) + .007 * noise3(th * 15, 1.3, r * .01) - .004);
      p += .010 * noise3(sx * r * .004, cz * r * .004, 2.2) * smooth(.02, .2, e) + .006 * noise3(sx * r * .013, cz * r * .013, 5.2) * smooth(.01, .1, e);
      // 中腹寄生火山隆起，讓兩側稜線不完全對稱
      p += .014 * Math.exp(-(Math.pow((sx * r + 2150) / 520, 2) + Math.pow((cz * r - 700) / 900, 2)));
      const y = (p + (g - .42) * amp) * H, o = (j * nT + i) * 3;
      tp[o] = pos[o] = sx * r; tp[o + 1] = pos[o + 1] = y; tp[o + 2] = cz * r; pos[o + 2] = cz * r * SQ;
      aux.set([y / H, g, th, r / R], (j * nT + i) * 4);
    }
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j < nR; j++) for (let i = 0; i < nT; i++) {
    const at = (jj, ii) => (clamp(jj, 0, nR - 1) * nT + clamp(ii, 0, nT - 1)) * 3, l = at(j, i - 1), rt = at(j, i + 1), u = at(j - 1, i), d = at(j + 1, i);
    a.set(tp[rt] - tp[l], tp[rt + 1] - tp[l + 1], tp[rt + 2] - tp[l + 2]); b.set(tp[d] - tp[u], tp[d + 1] - tp[u + 1], tp[d + 2] - tp[u + 2]);
    b.cross(a).normalize(); if (b.y < 0) b.negate(); if (j < 2) b.set(0, 1, 0); nor.set([b.x, b.y, b.z], (j * nT + i) * 3);
  }
  const idx = new Uint32Array((nT - 1) * (nR - 1) * 6); let q = 0;
  for (let j = 0; j < nR - 1; j++) for (let i = 0; i < nT - 1; i++) { const v = j * nT + i; idx.set([v, v + nT, v + 1, v + 1, v + nT, v + nT + 1], q); q += 6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aux', new THREE.BufferAttribute(aux, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { ...FUJI, uNoise: U.uNoise },
    vertexShader: `attribute vec4 aux; varying vec3 vN; varying vec4 vA; void main(){ vN=normal; vA=aux; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      varying vec3 vN; varying vec4 vA; uniform sampler2D uNoise; uniform vec3 uSun,uSunCol,uAmb,uHaze; uniform float uHazeAmt,uAlp;
      float streak(vec2 p){ return texture2D(uNoise,vec2(p.x*2.1,p.y*1.6)).g*.5+texture2D(uNoise,vec2(p.x*6.3+.2,p.y*4.)).g*.32+texture2D(uNoise,vec2(p.x*15.,p.y*11.)).g*.18; }
      void main(){
        float h=vA.x,g=vA.y,th=vA.z,r=vA.w; vec2 p=vec2(th,r);
        float n=streak(p), e=.0035, dn=streak(p+vec2(e,0.))-n, dr=streak(p+vec2(0.,e))-n;
        vec2 xz=vec2(sin(th),cos(th))*r; float iso=texture2D(uNoise,xz*9.).r, iso2=texture2D(uNoise,xz*31.).g*.6+texture2D(uNoise,xz*83.).b*.4;
        vec3 T=vec3(cos(th),0.,-sin(th)), O=vec3(sin(th),0.,cos(th));
        float hi=smoothstep(.15,.5,h);
        vec3 N=normalize(vN-T*dn*(1.6+2.6*hi)-O*dr*1.2);
        // 積雪：溝谷較厚、稜線露岩，雪線呈放射狀參差
        float s=h+(.42-g)*.36+(n-.5)*.36+(iso-.5)*.06;
        float snow=smoothstep(.315,.40,s)*smoothstep(.235,.33,h);
        // 雪線以下殘留在溝谷的雪痕
        float vein=smoothstep(.58,.70,(1.-g)*.55+n*.55)*smoothstep(.25,.35,h)*(1.-smoothstep(.35,.5,h)); snow=max(snow,vein*.75);
        float rock=smoothstep(.62,.76,g*.46+n*.40+iso2*.10+(1.-N.y)*.26)*(1.-smoothstep(.52,.86,h)*.9);
        snow*=1.-rock*.70; snow=clamp(snow,0.,1.);
        vec3 rockC=mix(vec3(.105,.095,.115),vec3(.20,.165,.165),iso2);
        vec3 forest=mix(vec3(.022,.050,.052),vec3(.060,.100,.070),iso2*.6+iso*.4);
        vec3 ground=mix(forest,rockC,smoothstep(.26,.40,h+(n-.5)*.18));
        vec3 alb=mix(ground,mix(vec3(.90,.935,.985),vec3(.97,.98,1.),smoothstep(.5,.9,h)),snow);
        N.z=max(N.z,.10); N=normalize(N); float nl=dot(N,uSun); float d=max(nl,0.); d=mix(d,smoothstep(-.12,1.,nl),.35*snow);
        d*=mix(1.,smoothstep(.42,.98,h),uAlp); vec3 c=alb*(uSunCol*d+uAmb*(.62+.38*N.y));
        float hz=uHazeAmt*exp(-max(h,0.)*3.4); c=mix(c,uHaze,clamp(hz,0.,1.));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.position.set(0, -20, -3000); m.renderOrder = -15; m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix(); return m;
}

/* 山腰薄雲：緩慢飄動 */
export function makePuffs() {
  const g = new THREE.Group(), list = [];
  const defs = [[-290, 118, 300, 46, .9], [250, 104, 340, 44, 1], [-60, 84, 420, 34, .8], [430, 168, 240, 40, .7], [-470, 176, 260, 46, .8], [90, 128, 220, 24, .55]];
  defs.forEach(([x, y, w, h, o], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uNoise: U.uNoise, uTime: U.uTime, uCloud: SKY.uCloud, uCloudSh: SKY.uCloudSh, uPuff: SKY.uPuff, uO: { value: o }, uS: { value: i * 1.37 } },
      vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */`varying vec2 v; uniform sampler2D uNoise; uniform float uTime,uPuff,uO,uS; uniform vec3 uCloud,uCloudSh;
        void main(){ vec2 q=vec2(v.x*.34,v.y*.075)+uS; float t=uTime*.0016;
          float n=texture2D(uNoise,q+vec2(t,0.)).r*.55+texture2D(uNoise,q*2.6+vec2(t*2.2,t)).g*.3+texture2D(uNoise,q*7.+vec2(t*3.,0.)).g*.15;
          float m=(1.-smoothstep(.15,1.,abs(v.x)))*(1.-smoothstep(.1,1.,abs(v.y+.12)));
          float a=smoothstep(.30,.95,n*.85+m*.62-.22)*smoothstep(0.,.25,m);
          vec3 c=mix(uCloudSh,uCloud,smoothstep(-.7,.5,v.y+(n-.5)*1.4));
          gl_FragColor=vec4(c,a*uPuff*uO);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.position.set(x, y, -505 - i * 4); m.renderOrder = -10 + i; m.userData = { x, sp: rr(.35, .8) }; g.add(m); list.push(m);
  });
  return { group: g, tick(t) { for (const m of list) { m.position.x = ((m.userData.x + t * m.userData.sp + 720) % 1440 + 1440) % 1440 - 720; } } };
}

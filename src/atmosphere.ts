import * as T from "three";
import { hash, point } from "./world";
import { Batch } from "./art";

// Opaque sky drawn behind the world. All noise runs on a coarse vertex grid.
const clock = { value: 0 };
const sky = new T.ShaderMaterial({
  uniforms: {
    clock,
    offset: { value: new T.Vector2() },
    extent: { value: new T.Vector2() },
  },
  depthWrite: false,
  vertexShader: `
  uniform float clock;
  uniform vec2 offset,extent;
  varying vec3 tint;
  void main(){
    vec2 p=offset+position.xy*extent;
    float n=sin(p.x+clock*.09+sin(p.y*1.4))*.22+cos(p.y*1.66+clock*.084)*.19+sin(p.x*2.7+p.y*3.6+clock*.07)*.09;
    float v=smoothstep(-.36,.46,n);
    tint=mix(vec3(.41,.63,.75),vec3(.94,.93,.82),v*.78+uv.y*.2);
    gl_Position=vec4(position.xy,.99999,1.);
  }`,
  fragmentShader: `varying vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`,
});
const vapour = new T.ShaderMaterial({
  uniforms: { clock, opening: { value: 0 } },
  vertexShader: `
    uniform float clock,opening;
    varying vec3 tint;
    void main(){
      float phase=instanceMatrix[3].x*7.+instanceMatrix[3].z*2.;
      vec3 p=position*mix(1.,opening,instanceColor.r);
      p.y+=.08*sin(phase+clock*.54);
      float light=.44+.52*dot(normal,normalize(vec3(-.5,1.,.25)));
      tint=mix(vec3(.32,.54,.71),vec3(.99,.96,.88),light);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
  fragmentShader: sky.fragmentShader,
});
const puff = new T.IcosahedronGeometry(0.77);
export class CloudBank extends T.Group {
  private bank?: T.InstancedMesh;
  private start = 0;
  private backdrop = new T.Mesh(new T.PlaneGeometry(2, 2, 60, 40), sky);
  constructor() {
    super();
    this.backdrop.frustumCulled = false;
    this.backdrop.renderOrder = 100;
    this.add(this.backdrop);
  }
  // Use only the contour of the known set. Never sample the world beyond it.
  rebuild(seen: Set<string>, previous: number, time: number) {
    if (this.bank) {
      this.remove(this.bank);
      this.bank.dispose();
    }
    const edge = new Set<string>(),
      fresh: string[] = [];
    let index = 0;
    for (const id of seen) {
      if (index++ >= previous && previous > 0 && fresh.length < 64)
        fresh.push(id);
      const { x, z } = point(id);
      for (const next of [
        x - 1 + "," + z,
        x + 1 + "," + z,
        x + "," + (z - 1),
        x + "," + (z + 1),
      ])
        if (!seen.has(next)) edge.add(next);
    }
    this.start = time;
    const bank = new T.InstancedMesh(puff, vapour, edge.size + fresh.length);
    const m = new T.Object3D(),
      flag = new T.Color();
    let i = 0;
    const add = (id: string, opening: boolean) => {
      const { x, z } = point(id),
        r = hash(26, x, z);
      m.position.set(
        x + 0.12 * Math.sin(67 * r),
        -0.13 + r * 0.1,
        z + 0.14 * Math.cos(74 * r),
      );
      m.scale.set(1.04 + r * 0.52, 0.48 + r * 0.75, 1.25);
      m.rotation.y = r * 6;
      m.updateMatrix();
      bank.setMatrixAt(i, m.matrix);
      bank.setColorAt(i++, flag.setRGB(Number(opening), 0, 0));
    };
    for (const id of edge) add(id, false);
    for (const id of fresh) add(id, true);
    bank.userData.edgeCount = edge.size;
    this.bank = bank;
    this.add(bank);
  }
  update(
    time: number,
    still: boolean,
    x: number,
    z: number,
    w: number,
    h: number,
  ) {
    clock.value = still ? 0 : time;
    sky.uniforms.offset.value.set((2 * x - z) * 0.11, (-x - 2 * z) * 0.09);
    sky.uniforms.extent.value.set(
      Math.min(w, 44) * 0.13,
      Math.min(h, 30) * 0.15,
    );
    const u = still ? 1 : Math.min(1, Math.max(0, (time - this.start) / 0.83));
    vapour.uniforms.opening.value = 1 - u * u * (3 - 2 * u);
    if (u === 1 && this.bank) this.bank.count = this.bank.userData.edgeCount;
  }
}

// Only the title has a distant mountain range, outside the playable world.
export function skyline() {
  const b = new Batch();
  for (let i = -6; i <= 6; i++) {
    const r = hash(22, i, 0);
    b.x = i * 3.1 - 10;
    b.z = -16 - i * 1.55;
    b.part(
      "rock",
      i % 2 ? 0x77816e : 0x867663,
      0,
      -1.8,
      0,
      4 + r * 3,
      4 + 4 * r,
      5,
      0.23 * r,
      r * 4,
    );
    b.part("rock", 0x809547, 0, -1.6, 4, 6, 3.6 + r * 2, 5, 0.16, r);
  }
  return b.finish();
}

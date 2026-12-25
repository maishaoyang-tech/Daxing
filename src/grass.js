import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function mulberry32(seed) {
  return function () {
    let a = seed += 0x6D2B79F5;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function createGrass() {
  const rand = mulberry32(20261225);
  const group = new THREE.Group();
  const bladeA = new THREE.BufferGeometry();
  bladeA.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0, 0.5, 0, 0,
    -0.34, 0.56, 0, 0.34, 0.56, 0,
    0, 1, 0,
  ], 3));
  bladeA.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  bladeA.computeVertexNormals();
  const bladeB = bladeA.clone().rotateY(Math.PI / 2);
  const geometry = mergeGeometries([bladeA, bladeB]);
  const windTime = { value: 0 };
  const material = new THREE.MeshBasicMaterial({
    color: 0xFFFFFF,
    side: THREE.DoubleSide,
    vertexColors: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        float bladeTip = clamp(position.y, 0.0, 1.0);
        vec4 instanceOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float swayX = sin(uWindTime * 0.85 + instanceOrigin.x * 1.7 + instanceOrigin.z * 1.15);
        float swayZ = cos(uWindTime * 0.63 + instanceOrigin.z * 1.45 + instanceOrigin.x * 0.6);
        transformed.x += swayX * 0.42 * bladeTip * bladeTip;
        transformed.z += swayZ * 0.20 * bladeTip * bladeTip;
      `);
  };
  material.customProgramCacheKey = () => 'yongding-grass-wind-v2';

  const count = 6000;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const colors = new Float32Array(count * 3);
  const palette = [0x6E8E4B, 0x7E9D56, 0x8DA965, 0x9AB574, 0x607F44];
  const color = new THREE.Color();
  let placed = 0;
  while (placed < count) {
    const r = Math.sqrt(rand()) * 2.30;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x + 0.16) < 0.17 && Math.abs(z - 0.02) < 0.15) continue;
    const h = 0.030 + Math.pow(rand(), 1.6) * 0.090;
    const w = 0.006 + rand() * 0.010;
    dummy.position.set(x, 0.001, z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.12);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.setHex(palette[Math.floor(rand() * palette.length)]);
    color.offsetHSL((rand() - 0.5) * 0.025, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.05);
    colors[placed * 3] = color.r;
    colors[placed * 3 + 1] = color.g;
    colors[placed * 3 + 2] = color.b;
    placed++;
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  group.add(mesh);
  return {
    group, mesh, count,
    setTime(t) { windTime.value = t; },
  };
}

export function createGroundTexture() {
  const rand = mulberry32(81426);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9CAC88';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const green = 92 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgba(${70 + Math.floor(rand() * 35)},${green},${55 + Math.floor(rand() * 30)},${0.05 + rand() * 0.10})`;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 1 + rand() * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(160, 160);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

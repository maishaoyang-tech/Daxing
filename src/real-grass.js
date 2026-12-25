import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function mulberry32(seed) {
  return function () {
    let a = seed += 0x6D2B79F5;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export async function loadRealGrass() {
  const gltf = await new GLTFLoader().loadAsync('./models/grass-clump.glb');
  gltf.scene.updateMatrixWorld(true);
  const source = [];
  gltf.scene.traverse((obj) => {
    if (obj.isMesh) source.push({ geometry: obj.geometry.clone().applyMatrix4(obj.matrixWorld), material: obj.material });
  });
  const group = new THREE.Group();
  const rand = mulberry32(99217);
  const count = 300;
  const dummy = new THREE.Object3D();
  const matrices = [];
  while (matrices.length < count) {
    const r = Math.sqrt(rand()) * 2.45;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x + 0.16) < 0.17 && Math.abs(z - 0.02) < 0.15) continue;
    const scale = 0.72 + rand() * 0.65;
    dummy.position.set(x, 0.001, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scale, 0.78 + rand() * 0.55, scale);
    dummy.updateMatrix();
    matrices.push(dummy.matrix.clone());
  }
  const windTime = { value: 0 };
  for (const item of source) {
    const material = item.material.clone();
    material.side = THREE.DoubleSide;
    material.roughness = 0.9;
    material.metalness = 0;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
        .replace('#include <begin_vertex>', `
          vec3 transformed = vec3(position);
          float bladeTip = clamp(position.y / 0.155, 0.0, 1.0);
          vec4 instanceOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          transformed.x += sin(uWindTime * 0.85 + instanceOrigin.x * 1.7 + instanceOrigin.z * 1.15) * 0.018 * bladeTip * bladeTip;
          transformed.z += cos(uWindTime * 0.63 + instanceOrigin.z * 1.45 + instanceOrigin.x * 0.6) * 0.012 * bladeTip * bladeTip;
        `);
    };
    material.customProgramCacheKey = () => 'blender-grass-wind-v1';
    const mesh = new THREE.InstancedMesh(item.geometry, material, count);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  }
  return {
    group,
    count: count * 64,
    kind: 'Blender立体草丛',
    setTime(t) { windTime.value = t; },
  };
}

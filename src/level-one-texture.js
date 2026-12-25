import * as THREE from 'three';

export function createLevelOneTexture(panel) {
  const file = panel === 'base' ? 'level1-base.png' : 'level1-raised.png';
  const texture = new THREE.TextureLoader().load(`./textures/${file}`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

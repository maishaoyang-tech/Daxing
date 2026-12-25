import * as THREE from 'three';
import { createSignTexture } from './textures.js';
import { createLevelOneTexture } from './level-one-texture.js';
import { RHINO_SIGNS } from './rhino-profiles.js';
import {
  roundedPolygon, extruded, box, cylinder, hollowTube, tubeBetween,
  addEdgeStrips, triangularGusset, lineBetween, outlinePoints, raisedShapes, shapeFromPoints,
} from './geometry.js';

export const SIGN_DATA = {
  human: {
    name: '人行导视牌', width: RHINO_SIGNS.human.width, totalH: RHINO_SIGNS.human.totalH, displayWidth: 0.4, displayH: 2, baseH: 0, frameD: 0.03,
    flat: 0.039, raised: 0.049, support: 0.036,
    formula: '2后盖＋3净空＋30内架＋1隔离＋3面板＝39mm；凸板区49mm',
    section: '主构件试排：140×30×4mm 闭口钢构件',
  },
  vehicle: {
    name: '车行导视牌', width: RHINO_SIGNS.vehicle.width, totalH: RHINO_SIGNS.vehicle.totalH, displayWidth: 0.5, displayH: 2, baseH: 0, frameD: 0.035,
    flat: 0.044, raised: 0.054, support: 0.041,
    formula: '2后盖＋3净空＋35内架＋1隔离＋3面板＝44mm；凸板区54mm',
    section: '主构件试排：140×35×4mm 闭口钢构件',
  },
  level1: {
    name: '一级导览牌', width: RHINO_SIGNS.level1.width, totalH: RHINO_SIGNS.level1.totalH, displayWidth: 1.5, displayH: 1.8, baseH: 0, frameD: 0.035,
    flat: 0.044, raised: 0.054, support: 0.041,
    formula: '一级牌按B内架工艺类比：平面44mm／凸板区54mm，结构另核',
    section: 'B内架工艺类比｜按Rhino实测轮廓，结构另核',
  },
};

export const SCHEME_DATA = {
  A: {
    human: {
      frameD: 0.020, flat: 0.024, raised: 0.034, support: 0.021,
      formula: '20整板＋1隔离＋3面板＝24mm；凸板区34mm',
      section: '20mm Q235B 整板试排｜按Rhino实际轮廓复核',
    },
    vehicle: {
      frameD: 0.025, flat: 0.029, raised: 0.039, support: 0.026,
      formula: '25整板＋1隔离＋3面板＝29mm；凸板区39mm',
      section: '25mm Q235B 整板试排｜按Rhino实际轮廓复核',
    },
    level1: {
      frameD: 0.025, flat: 0.029, raised: 0.039, support: 0.026,
      formula: '一级牌按A整板工艺类比：平面29mm／凸板区39mm，结构另核',
      section: 'A整板工艺类比｜大板重量与柱脚须专项复核',
    },
  },
  B: {
    human: SIGN_DATA.human,
    vehicle: SIGN_DATA.vehicle,
    level1: SIGN_DATA.level1,
  },
};

const MAT = {
  steel: new THREE.MeshStandardMaterial({ color: 0x30464A, roughness: 0.54, metalness: 0.55 }),
  steelEdge: new THREE.MeshStandardMaterial({ color: 0x1E3437, roughness: 0.5, metalness: 0.65 }),
  plateWhite: new THREE.MeshStandardMaterial({ color: 0xC7D2CD, roughness: 0.48, metalness: 0.48 }),
  rear: new THREE.MeshStandardMaterial({ color: 0xE8EDE7, roughness: 0.55, metalness: 0.25 }),
  shell: new THREE.MeshStandardMaterial({ color: 0xE1E8E1, roughness: 0.52, metalness: 0.3 }),
  isolation: new THREE.MeshStandardMaterial({ color: 0xE8B84D, roughness: 0.55, metalness: 0.15 }),
  seat: new THREE.MeshStandardMaterial({ color: 0x507580, roughness: 0.48, metalness: 0.5 }),
  bolt: new THREE.MeshStandardMaterial({ color: 0xC2CEC8, roughness: 0.32, metalness: 0.85 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xBFC7C0, roughness: 0.95, transparent: true, opacity: 0.72 }),
  grout: new THREE.MeshStandardMaterial({ color: 0xD4B98A, roughness: 0.9 }),
  rebar: new THREE.MeshStandardMaterial({ color: 0x6F7D78, roughness: 0.7, metalness: 0.5 }),
  midSideHuman: new THREE.MeshStandardMaterial({ color: 0x07533F, roughness: 0.48, metalness: 0.22 }),
  lowerSideHuman: new THREE.MeshStandardMaterial({ color: 0xD8ED91, roughness: 0.48, metalness: 0.22 }),
  greenSide: new THREE.MeshStandardMaterial({ color: 0x76AD45, roughness: 0.48, metalness: 0.22 }),
};

function textureMaterial(texture) {
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.46, metalness: 0.18 });
}

const coloredSides = new Map();
function coloredSide(color) {
  if (!coloredSides.has(color)) {
    coloredSides.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.22 }));
  }
  return coloredSides.get(color);
}

function addBolt(group, x, y, z, length = 0.055, radius = 0.003) {
  const shaft = cylinder(radius, length, MAT.bolt, 'z');
  shaft.position.set(x, y, z);
  group.add(shaft);
  const nut = cylinder(radius * 1.8, 0.003, MAT.steelEdge, 'z');
  nut.position.set(x, y, z - length / 2 + 0.004);
  group.add(nut);
}

function buildFrame(type, data) {
  const group = new THREE.Group();
  const w = data.width / 2;
  const bodyH = data.totalH - data.baseH;
  const d = data.frameD;
  const baseW = RHINO_SIGNS[type].baseWidth / 2;
  const leftX = type === 'level1' ? 0 : -baseW + 0.075;
  const rightX = baseW - 0.035;
  if (type === 'level1') {
    const main = hollowTube(0.14, d, 1.56, 0.004, MAT.steel);
    main.position.set(0, 0.84, 0);
    group.add(main);
    const leftRail = hollowTube(0.05, d, 1.17, 0.003, MAT.steel);
    leftRail.position.set(-0.42, 0.865, 0);
    group.add(leftRail);
    const rightRail = hollowTube(0.05, d, 0.73, 0.003, MAT.steel);
    rightRail.position.set(0.28, 1.085, 0);
    group.add(rightRail);
    for (const y of [0.80, 1.10, 1.40]) {
      const brace = hollowTube(0.035, d, 0.70, 0.003, MAT.steel);
      brace.rotation.z = Math.PI / 2;
      brace.position.set(-0.07, y, 0);
      group.add(brace);
    }
    const low = hollowTube(0.035, d, 0.42, 0.003, MAT.steel);
    low.rotation.z = Math.PI / 2;
    low.position.set(-0.21, 0.30, 0);
    group.add(low);
    return group;
  }
  const bottom = type === 'human' ? 0.14 : 0.03;
  const mainTop = type === 'human'
    ? bodyH - 0.40 + ((leftX + w) / data.width) * 0.40 - 0.05
    : bodyH - 0.06;
  const mainLength = mainTop - bottom;
  const main = hollowTube(0.14, d, mainLength, 0.004, MAT.steel);
  main.position.set(leftX, bottom + mainLength / 2, 0);
  group.add(main);

  if (type === 'human') {
    const rightStart = 0.70;
    const rightTop = bodyH - 0.05;
    const right = hollowTube(0.025, d, rightTop - rightStart, 0.0025, MAT.steel);
    right.position.set(rightX, (rightTop + rightStart) / 2, 0);
    group.add(right);
    group.add(tubeBetween([leftX, bodyH - 0.47], [rightX, bodyH - 0.10], 0.055, d, 0.003, MAT.steel));
    for (const y of [0.75, 1.03, 1.42]) {
      const brace = hollowTube(0.025, d, rightX - leftX, 0.0025, MAT.steel);
      brace.rotation.z = Math.PI / 2;
      brace.position.set((leftX + rightX) / 2, y, 0);
      group.add(brace);
      group.add(box(0.035, 0.048, 0.004, MAT.steelEdge, rightX, y, 0));
      addBolt(group, rightX, y, 0, 0.009, 0.003);
    }
  } else {
    const right = hollowTube(0.028, d, 0.86, 0.0025, MAT.steel);
    right.position.set(rightX, 1.22, 0);
    group.add(right);
    for (const y of [0.92, 1.24, 1.55]) {
      const brace = hollowTube(0.028, d, rightX - leftX, 0.0025, MAT.steel);
      brace.rotation.z = Math.PI / 2;
      brace.position.set((leftX + rightX) / 2, y, 0);
      group.add(brace);
    }
    group.add(tubeBetween([leftX, 0.69], [w - 0.07, 0.30], 0.035, d, 0.003, MAT.steel));
    const low = hollowTube(0.028, d, w - 0.07 - leftX, 0.0025, MAT.steel);
    low.rotation.z = Math.PI / 2;
    low.position.set((leftX + w - 0.07) / 2, 0.30, 0);
    group.add(low);
    for (const [x, y] of [[rightX, 1.55], [w - 0.07, 0.30], [leftX, 0.69]]) {
      group.add(box(0.04, 0.045, 0.004, MAT.steelEdge, x, y, 0));
      addBolt(group, x, y, 0, 0.009, 0.003);
    }
  }
  return group;
}

function connectorPositions(type) {
  return Object.values(RHINO_SIGNS[type].raised).flatMap((panel) => panel.connectors);
}

function buildBase(type, data, scheme = 'B') {
  const base = new THREE.Group();
  const hardware = new THREE.Group();
  const cover = new THREE.Group();
  const foundation = new THREE.Group();
  const support = new THREE.Group();
  const leftX = type === 'level1' ? 0 : -RHINO_SIGNS[type].baseWidth / 2 + 0.075;
  const plateW = type === 'human' ? 0.25 : type === 'vehicle' ? 0.28 : 0.34;
  const plateD = 0.18;

  const extensionLength = Math.max(0.06, data.baseH - 0.07 + 0.03);
  const extension = scheme === 'A'
    ? box(0.14, extensionLength, data.frameD, MAT.plateWhite)
    : hollowTube(0.14, data.frameD, extensionLength, 0.004, MAT.steel);
  extension.position.set(leftX, 0.07 + extensionLength / 2, scheme === 'A' ? data.frameD / 2 : 0.02);
  hardware.add(extension);
  hardware.add(box(plateW, 0.012, plateD, MAT.steelEdge, leftX, 0.065, 0.02));
  hardware.add(box(plateW * 0.92, 0.018, plateD * 0.92, MAT.grout, leftX, 0.05, 0.02));
  for (const sign of [-1, 1]) {
    const gusset = triangularGusset(0.075, 0.09, 0.006, MAT.steel);
    gusset.position.set(leftX + sign * 0.07, 0.072, -0.02);
    if (sign < 0) gusset.scale.x = -1;
    hardware.add(gusset);
  }
  for (const dx of [-plateW * 0.36, plateW * 0.36]) {
    for (const dz of [-plateD * 0.32, plateD * 0.32]) {
      const bolt = cylinder(0.006, 0.52, MAT.bolt, 'y');
      bolt.position.set(leftX + dx, -0.15, 0.02 + dz);
      hardware.add(bolt);
      const nut = cylinder(0.011, 0.012, MAT.bolt, 'y');
      nut.position.set(leftX + dx, 0.085, 0.02 + dz);
      hardware.add(nut);
    }
  }

  if (data.baseH > 0) {
    const wallT = 0.003;
    const coverW = 0.17;
    const coverD = data.frameD + 0.026;
    const coverZ = 0.02;
    const topLeft = data.baseH + 0.005;
    const topRight = data.baseH + (type === 'human' ? 0.035 : 0.025);
    const sleeveFace = roundedPolygon([
      [leftX - coverW / 2, -0.005], [leftX + coverW / 2, -0.005],
      [leftX + coverW / 2, topRight], [leftX - coverW / 2, topLeft],
    ], 0.008);
    const sleeveFront = extruded(sleeveFace, wallT, MAT.rear);
    sleeveFront.position.z = coverZ + coverD / 2;
    cover.add(sleeveFront);
    const sleeveBack = extruded(sleeveFace, wallT, MAT.rear);
    sleeveBack.position.z = coverZ - coverD / 2 - wallT;
    cover.add(sleeveBack);
    cover.add(box(coverW + 0.012, 0.08, 0.002, MAT.rear, leftX, data.baseH + 0.02, data.flat - 0.002));
    cover.add(box(wallT, data.baseH, coverD, MAT.rear, leftX - coverW / 2, data.baseH / 2, coverZ));
    cover.add(box(wallT, data.baseH, coverD, MAT.rear, leftX + coverW / 2, data.baseH / 2, coverZ));
  }

  const footingWidth = type === 'level1' ? 0.90 : 0.64;
  const foot = RHINO_SIGNS[type].supportFoot;
  if (foot) support.add(box(foot.width, foot.height, foot.depth, MAT.rear, foot.x, foot.height / 2, 0.02));
  const footing = box(footingWidth, 0.58, 0.48, MAT.concrete, leftX, -0.26, 0.02);
  foundation.add(footing);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(footing.geometry),
    new THREE.LineBasicMaterial({ color: 0x87978E, transparent: true, opacity: 0.85 }),
  );
  edges.position.copy(footing.position);
  foundation.add(edges);
  for (const z of [-0.15, 0.15]) {
    for (const y of [-0.46, -0.10]) {
      const bar = cylinder(0.005, 0.52, MAT.rebar, 'x');
      bar.position.set(leftX, y, z);
      foundation.add(bar);
    }
  }
  for (const x of [-0.22, 0.22]) {
    for (const y of [-0.46, -0.10]) {
      const bar = cylinder(0.005, 0.38, MAT.rebar, 'z');
      bar.position.set(leftX + x, y, 0.02);
      foundation.add(bar);
    }
  }
  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.62, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xA9B4A4, transparent: true, opacity: 0.12, roughness: 1, depthWrite: false }),
  );
  soil.position.set(leftX, -0.29, 0.02);
  foundation.add(soil);
  foundation.visible = false;
  hardware.visible = false;
  cover.visible = false;
  base.add(hardware, cover, foundation, support);
  return { group: base, hardware, cover, foundation, support };
}

function makeAnchor(group, name, position) {
  const anchor = new THREE.Object3D();
  anchor.name = name;
  anchor.position.set(...position);
  group.add(anchor);
  return anchor;
}

export function createSign(type, scheme = 'B') {
  const data = { ...SIGN_DATA[type], ...SCHEME_DATA[scheme][type], scheme };
  const { width, totalH, baseH, frameD, flat, raised, support } = data;
  const bodyH = totalH - baseH;
  const root = new THREE.Group();
  root.name = data.name;
  const body = new THREE.Group();
  body.position.y = baseH;
  root.add(body);

  const layers = {
    rear: new THREE.Group(), frame: new THREE.Group(), isolation: new THREE.Group(),
    face: new THREE.Group(), connectors: new THREE.Group(), raised: new THREE.Group(),
    shell: new THREE.Group(), base: new THREE.Group(), dimensions: new THREE.Group(),
  };
  Object.values(layers).forEach((g) => body.add(g));
  root.add(layers.base);
  root.add(layers.dimensions);

  const points = outlinePoints(type).map(([x, y]) => [x, y]);
  const outline = shapeFromPoints(points);
  const lockPoints = connectorPositions(type);
  if (scheme === 'B') {
    const rear = extruded(outline, 0.002, MAT.rear, width, bodyH);
    rear.position.z = 0;
    layers.rear.add(rear);
    for (const [x, y] of lockPoints) {
      const screw = cylinder(0.004, 0.003, MAT.bolt, 'z');
      screw.position.set(x, y, -0.002);
      layers.rear.add(screw);
    }
    addEdgeStrips(layers.shell, points, support / 2 + 0.001, support - 0.002, 0.006, MAT.shell);
  }
  const framePart = scheme === 'A'
    ? extruded(outline, frameD, MAT.plateWhite, width, bodyH)
    : buildFrame(type, data);
  layers.frame.add(framePart);
  framePart.position.z = scheme === 'B' ? 0.005 + frameD / 2 : 0;

  for (const [x, y] of lockPoints) {
    layers.isolation.add(box(0.025, 0.025, 0.001, MAT.isolation, x, y, support - 0.0005));
  }

  const baseTexture = type === 'level1' ? createLevelOneTexture('base') : createSignTexture(type, 'base', width, bodyH);
  const faceMat = textureMaterial(baseTexture);
  const faceSide = type === 'level1' ? MAT.rear : MAT.greenSide;
  const face = extruded(outline, 0.003, [faceMat, faceSide], width, bodyH);
  face.position.z = support;
  layers.face.add(face);

  const shapes = raisedShapes(type, width, bodyH);
  for (const panel of ['mid', 'lower']) {
    if (!shapes[panel]) continue;
    const texture = type === 'level1' ? createLevelOneTexture(panel) : createSignTexture(type, panel, width, bodyH);
    const side = coloredSide(RHINO_SIGNS[type].raised[panel].color);
    const mesh = extruded(shapes[panel], 0.004, [textureMaterial(texture), side], width, bodyH);
    mesh.position.z = flat + 0.006;
    mesh.name = panel === 'mid' ? '中部可拆凸板' : '下部可拆凸板';
    layers.raised.add(mesh);
  }

  for (const [x, y] of lockPoints) {
    layers.connectors.add(box(0.035, 0.035, 0.006, MAT.seat, x, y, flat + 0.003));
    addBolt(layers.connectors, x, y, raised / 2, raised - 0.004, 0.0028);
    if (scheme === 'A') {
      const backNut = cylinder(0.0055, 0.003, MAT.steelEdge, 'z');
      backNut.position.set(x, y, -0.002);
      layers.frame.add(backNut);
    }
  }

  const baseParts = buildBase(type, data, scheme);
  layers.base.add(baseParts.group);

  const w = width / 2;
  layers.dimensions.add(lineBetween([-w - 0.11, 0, 0], [-w - 0.11, totalH, 0]));
  layers.dimensions.add(lineBetween([-w - 0.14, 0, 0], [-w - 0.08, 0, 0]));
  layers.dimensions.add(lineBetween([-w - 0.14, totalH, 0], [-w - 0.08, totalH, 0]));
  layers.dimensions.add(lineBetween([-w, totalH + 0.07, 0], [w, totalH + 0.07, 0]));
  layers.dimensions.add(lineBetween([-w, totalH + 0.04, 0], [-w, totalH + 0.10, 0]));
  layers.dimensions.add(lineBetween([w, totalH + 0.04, 0], [w, totalH + 0.10, 0]));

  const nodePanel = RHINO_SIGNS[type].raised.mid || RHINO_SIGNS[type].raised.lower;
  const nodePoint = nodePanel.connectors[nodePanel.connectors.length - 1];
  const mainX = type === 'level1' ? 0 : -RHINO_SIGNS[type].baseWidth / 2 + 0.075;
  const anchors = {
    frame: makeAnchor(layers.frame, scheme === 'A' ? '整板承重' : '内骨架', [mainX, 1.10, frameD / 2 + 0.01]),
    rear: makeAnchor(scheme === 'A' ? layers.frame : layers.rear, scheme === 'A' ? '整板背面背锁' : '后盖与净空', [0.02, 1.52, 0]),
    face: makeAnchor(layers.face, '满覆薄面板', [w * 0.45, 1.45, support + 0.003]),
    raised: makeAnchor(layers.raised, '凸板背锁', [nodePoint[0], nodePoint[1], raised]),
    base: makeAnchor(layers.base, '柱脚基础', [mainX, 0.07, 0.02]),
  };
  const dimensionAnchors = {
    height: makeAnchor(layers.dimensions, '总高', [-w - 0.15, totalH / 2, 0]),
    width: makeAnchor(layers.dimensions, '总宽', [0, totalH + 0.10, 0]),
  };

  let explosion = 0;
  let foundationMode = false;
  function setExplosion(value) {
    explosion = THREE.MathUtils.clamp(value, 0, 1);
    layers.rear.position.z = -0.30 * explosion;
    layers.shell.position.z = -0.08 * explosion;
    layers.frame.position.z = 0;
    layers.isolation.position.z = 0.13 * explosion;
    layers.face.position.z = 0.30 * explosion;
    layers.connectors.position.z = 0.48 * explosion;
    layers.raised.position.z = 0.68 * explosion;
  }
  function setFoundationMode(active) {
    foundationMode = active;
    baseParts.foundation.visible = active;
    baseParts.cover.visible = false;
    baseParts.hardware.visible = active;
    baseParts.support.visible = !active;
    baseParts.cover.position.x = 0;
  }
  function setStep(step) {
    const s = Number(step);
    if (s === 0) {
      for (const name of ['frame', 'rear', 'shell', 'isolation', 'face', 'connectors', 'raised', 'base']) {
        layers[name].visible = true;
      }
      setExplosion(0);
      return;
    }
    layers.frame.visible = s >= 1;
    layers.rear.visible = s >= 2;
    layers.shell.visible = s >= 2;
    layers.isolation.visible = s >= 2;
    layers.face.visible = s >= 3;
    layers.connectors.visible = s >= 4;
    layers.raised.visible = s >= 4;
    layers.base.visible = true;
    baseParts.hardware.visible = true;
    setExplosion(0.48);
  }
  function setLayer(name, visible) {
    if (name === 'base') layers.base.visible = visible;
    else if (layers[name]) layers[name].visible = visible;
  }
  function setFoundationVisible(visible) {
    baseParts.foundation.visible = visible;
  }

  const exteriorBox = new THREE.Box3().setFromObject(layers.face);
  exteriorBox.expandByObject(layers.raised);
  exteriorBox.expandByObject(baseParts.support);
  const exteriorSize = exteriorBox.getSize(new THREE.Vector3());

  return {
    root, data, bodyH, layers, anchors, dimensionAnchors, baseParts, nodePoint, exteriorSize,
    setExplosion, setFoundationMode, setStep, setLayer, setFoundationVisible,
    get explosion() { return explosion; },
    get foundationMode() { return foundationMode; },
  };
}

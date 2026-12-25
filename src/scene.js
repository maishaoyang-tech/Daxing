import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSign, SIGN_DATA } from './model.js';
import { createGrass, createGroundTexture } from './grass.js';
import { loadRealGrass } from './real-grass.js';

const container = document.getElementById('canvas-container');
const hotspotLayer = document.getElementById('hotspot-layer');
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const PPT_EXPORT = params.has('ppt');
if (PPT_EXPORT) document.body.classList.add('ppt-export');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: PPT_EXPORT });
if (PPT_EXPORT) renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xDFE6DF);
scene.fog = new THREE.Fog(0xDFE6DF, 12, 42);
const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.35;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI * 0.88;

scene.add(new THREE.HemisphereLight(0xF5FAF2, 0x738176, 2.0));
const key = new THREE.DirectionalLight(0xFFF6E7, 3.0);
key.position.set(3.5, 6, 4.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -3; key.shadow.camera.right = 3;
key.shadow.camera.top = 4; key.shadow.camera.bottom = -2;
key.shadow.camera.near = 0.1; key.shadow.camera.far = 15;
key.shadow.bias = -0.00025;
scene.add(key);
const fill = new THREE.DirectionalLight(0xDCEAF2, 1.1);
fill.position.set(-4, 2.5, -3);
scene.add(fill);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(80, 96).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: createGroundTexture(), roughness: 1 }),
);
ground.receiveShadow = true;
ground.position.y = -0.008;
scene.add(ground);
const grid = new THREE.GridHelper(20, 40, 0xB5C3B8, 0xC9D3CA);
grid.position.y = -0.004;
grid.material.transparent = true;
grid.material.opacity = 0.28;
grid.visible = false;
scene.add(grid);

const distant = new THREE.Group();
for (let i = 0; i < 10; i++) {
  const a = i / 10 * Math.PI * 2;
  const h = 0.5 + (i % 3) * 0.28;
  const mass = new THREE.Mesh(
    new THREE.BoxGeometry(1.4 + (i % 2) * 0.5, h, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xCCD6CD, roughness: 1 }),
  );
  mass.position.set(Math.cos(a) * 17, h / 2, Math.sin(a) * 17);
  distant.add(mass);
}
distant.visible = false;
scene.add(distant);

let grass = createGrass();
scene.add(grass.group);
const clock = new THREE.Clock();
let windTime = 0;

const models = {
  A: { human: createSign('human', 'A'), vehicle: createSign('vehicle', 'A'), level1: createSign('level1', 'A') },
  B: { human: createSign('human', 'B'), vehicle: createSign('vehicle', 'B'), level1: createSign('level1', 'B') },
};
Object.values(models).forEach((group) => Object.values(group).forEach((m) => {
  scene.add(m.root); m.root.visible = false;
}));
let currentScheme = 'B';
let currentType = 'human';
let current = models.B.human;
current.root.visible = true;
let mode = 'complete';
let currentStep = 0;
let activeInfo = 'overview';

const INFO = {
  overview: {
    eyebrow: '一句话理解', title: '里面是钢龙骨，外面是薄铝板',
    text: '你的理解基本对。钢内架把力传到柱脚；3mm铝面板只负责外观，4mm七巧板凸板单独背锁，可以逐块拆换。',
    note: '<strong>注意</strong> 3mm背部净空是空的，不是一块板，也不能在这3mm里塞螺母。',
  },
  frame: {
    eyebrow: '01 受力层', title: '钢内架才是“骨头”',
    text: '主构件沿牌宽做到140mm宽、4mm壁厚，用厚度方向的30/35mm控制整牌薄度。人行保留窄支脚，车行V口另加斜撑，最后都连续传到柱脚。',
    note: '<strong>别直接下料</strong> 140×30×4与140×35×4只是R02试排截面，强度、挠度、扭转和焊缝仍须结构复核。',
  },
  rear: {
    eyebrow: '02 检修层', title: '2mm后盖拆开，手从内架空格操作',
    text: '后盖与内架之间只留3mm净空。螺母不塞在这条缝里，而是退到内架的空格；拆下后盖后，从背面操作背锁螺钉，孔位避开封闭主构件。',
    note: '<strong>关键</strong> “3mm净空”是装配关系，不是一块3mm材料。背面紧固件外露处做同色防拆处理。',
  },
  face: {
    eyebrow: '03 外观层', title: '3mm铝面板满覆，正面不压白边',
    text: '5052-H32铝板从正面盖到外缘，白色侧壳向内收。面板另有背部连接，并留热胀滑移量；它不是承重钢板。',
    note: '<strong>表面</strong> 铝材前处理后做户外耐候喷粉。薄面板、凸板侧边同色，板角倒钝。',
  },
  raised: {
    eyebrow: '04 可拆连接', title: '凸板高10mm，但必须从背面锁住',
    text: '4mm铝凸板＋6mm连接座与隔离件，形成10mm凸出量。螺钉穿隔离套和让位孔，接入补强座；另设防脱件，每块凸板都能单独更换。',
    note: '<strong>不是粘板</strong> 节点模式已隐去遮挡的面板和凸板。胶粘不能承担连接安全；首件要实测扳手空间、连接座抗拔、板面焊印和排水。',
  },
  base: {
    eyebrow: '05 柱脚基础', title: '主柱焊底板，四锚栓固定，护罩遮检修',
    text: '内架主柱接钢底板并设加劲板，底板下用无收缩灌浆找平。锚栓埋入独立钢筋混凝土基础，外面用可拆护罩遮住底板与螺母。',
    note: '<strong>尺寸待核</strong> 模型只表达连接关系。锚栓、底板、基础长宽深和配筋，必须由结构专业签认。',
  },
};

const A_INFO = {
  overview: {
    eyebrow: '方案 A｜一句话理解', title: '没有龙骨，一整块白色钢板承重',
    text: '方案A把承重和背板合成一件：20/25mm Q235B钢板按牌体外形切割，表面做白色防腐；正面仍是1mm隔离、3mm铝面板和10mm可拆凸板。',
    note: '<strong>更薄但更重</strong> 板重、挠度与运输吊装条件须按Rhino实际轮廓重新计算；20/25mm不是已验证承重厚度。',
  },
  frame: {
    eyebrow: 'A01 整板受力', title: '钢板就是背板，也是承重构件',
    text: '整板外形与牌体一致，左侧承重带连续到柱脚，再与底板厂焊。人行窄支脚要核净宽，车行V口做圆滑内角，避免在缺口处削弱受力路径。',
    note: '<strong>必须复核</strong> 两米独立落地时，20/25mm仅用于比选。需核强度、挠度、扭转、焊缝、运输吊装和柱脚加劲。',
  },
  rear: {
    eyebrow: 'A02 背面背锁', title: '没有后盖，也没有3mm净空',
    text: '方案A是实心整板，不需要拆后盖。背锁螺钉直接穿过白色钢板和隔离套，接入凸板补强座；背面紧固件外露处做同色防拆处理。',
    note: '<strong>与B不同</strong> B要拆2mm后盖，从内架空格操作；A直接在整板背面操作，但同样要复核孔边净距和防脱。',
  },
  base: {
    eyebrow: 'A05 整板柱脚', title: '整板连续下接底板，再锚固到基础',
    text: '白色承重钢板不切到半路，而是连续下接钢底板并厂焊，柱脚按需要局部加劲。底板下无收缩灌浆，锚栓与螺母最后藏进可拆护罩。',
    note: '<strong>尺寸待核</strong> 整板厚度、底板厚度、加劲、锚栓和基础配筋均须结构签认；不能直接固定在种植土或薄找平层。',
  },
};

function getInfo(key) {
  if (currentScheme === 'A' && currentType === 'level1' && key === 'overview') {
    return {
      eyebrow: '一级导览｜A整板', title: '按Rhino原模型，没有内部龙骨',
      text: '一级导览沿用A整板工艺：25mm Q235B整板承重，前面是1mm隔离、3mm铝面板和10mm可拆凸板；展示尺寸为1500×1800mm，板面保留净色，后续另行更新图文。',
      note: '<strong>不能直接套二级数据</strong> 一级牌为大尺寸异形板，整板重量、挠度、柱脚和基础必须按Rhino实际轮廓重新计算。',
    };
  }
  return (currentScheme === 'A' && A_INFO[key]) || INFO[key] || INFO.overview;
}

const STEP_INFO = {
  1: ['先焊内骨架', '先完成主柱、横撑、耳板和柱脚焊接，校平后再做防腐。人行注意窄支脚，车行注意V口斜撑。'],
  2: ['装后盖、侧壳和隔离垫套', '白色侧壳内收，2mm后盖可拆；黄色是钢铝之间的1mm隔离垫套，避免直接接触。'],
  3: ['盖上3mm满覆铝面板', '面板从正面盖到外缘，所以正面看不到白边。背部连接留热胀滑移量。'],
  4: ['凸板背锁并设防脱', '先装补强座与6mm连接层，再装4mm凸板；从背面锁紧并检查防脱，不靠胶粘。'],
  5: ['柱脚锚固，最后装护罩', '底板用锚栓固定到独立基础，无收缩灌浆找平，检查无误后装回可拆护罩。'],
};

const $ = (id) => document.getElementById(id);
function setExplain(key) {
  activeInfo = key;
  const item = getInfo(key);
  $('explain-eyebrow').textContent = item.eyebrow;
  $('explain-title').textContent = item.title;
  $('explain-text').textContent = item.text;
  $('plain-note').innerHTML = item.note;
  document.querySelectorAll('.hotspot').forEach((el) => el.classList.toggle('active', el.dataset.info === key));
}

function updateFormula() {
  const d = current.data;
  const rows = currentScheme === 'A' ? [
    ['#C7D2CD', 'Q235B整板承重', `${d.frameD * 1000}mm`], ['#E8B84D', '前隔离垫套', '1mm'],
    ['#76AD45', '满覆铝面板', '3mm'], ['#507580', '凸板连接座＋隔离', '6mm'],
    ['#76AD45', '可拆铝凸板', '4mm'],
  ] : [
    ['#E8EDE7', '铝后盖', '2mm'], ['#B8C4BC', '背部净空（空）', '3mm'],
    ['#30464A', '闭口钢内架', `${d.frameD * 1000}mm`], ['#E8B84D', '前隔离垫套', '1mm'],
    ['#76AD45', '满覆铝面板', '3mm'], ['#507580', '凸板连接座＋隔离', '6mm'],
    ['#76AD45', '可拆铝凸板', '4mm'],
  ];
  $('layer-formula').innerHTML = rows.map(([c, name, mm]) =>
    `<div class="formula-row"><i style="background:${c}"></i><span>${name}</span><b>${mm}</b></div>`).join('') +
    `<div class="formula-row"><i></i><span><strong>平面 / 凸板区总厚</strong></span><b>${d.flat * 1000} / ${d.raised * 1000}mm</b></div>`;
}

function updateTypeUI() {
  const d = current.data;
  $('flat-value').innerHTML = `${d.flat * 1000}<small>mm</small>`;
  $('raised-value').innerHTML = `${d.raised * 1000}<small>mm</small>`;
  $('dimension-note').textContent = `总宽 ${d.displayWidth * 1000}mm · 总高 ${d.displayH * 1000}mm`;
  $('model-name').textContent = `${currentScheme} ${currentScheme === 'A' ? '整板' : '内架'}｜${d.name}`;
  $('model-section').textContent = d.section.replace('主构件试排：', '');
  $('frame-layer-label').innerHTML = currentScheme === 'A' ? '白色承重整板 <small>Q235B</small>' : '闭口钢内架 <small>Q235B</small>';
  $('step1-label').innerHTML = currentScheme === 'A' ? '整板切割并焊接柱脚<small>承重带连续到柱脚</small>' : '先焊内骨架<small>主柱连续到柱脚</small>';
  $('step2-label').innerHTML = currentScheme === 'A' ? '整板防腐＋隔离垫套<small>无后盖、无背部净空</small>' : '后盖、侧壳、隔离垫套<small>钢铝之间做绝缘</small>';
  for (const name of ['rear', 'shell']) {
    document.querySelector(`[data-layer="${name}"]`).closest('label').style.display = currentScheme === 'A' ? 'none' : '';
  }
  document.querySelectorAll('[data-scheme]').forEach((b) => b.classList.toggle('active', b.dataset.scheme === currentScheme));
  document.querySelectorAll('[data-type]').forEach((b) => b.classList.toggle('active', b.dataset.type === currentType));
  updateFormula();
}

function setCamera(preset = 'perspective') {
  const d = current.data;
  const targetY = d.totalH * 0.49;
  const target = new THREE.Vector3(0, targetY, 0.02);
  let position = new THREE.Vector3(1.35, 1.45, 3.85);
  if (preset === 'front') position.set(0, targetY, 4.1);
  if (preset === 'side') position.set(4.3, targetY, 0.025);
  if (preset === 'back') position.set(0, targetY, -4.1);
  if (preset === 'node') {
    const connector = current.nodePoint;
    target.set(connector[0], connector[1], 0.16);
    position.set(connector[0] + 0.28, connector[1] + 0.10, currentScheme === 'A' ? 0.45 : -0.45);
  }
  if (preset === 'foundation') {
    target.set(current.anchors.base.position.x, 0.02, 0.02);
    position.set(0.85, 0.38, 1.10);
  }
  if (preset === 'steps') position.set(2.60, 1.65, 4.30);
  camera.position.copy(position);
  controls.target.copy(target);
  if (mode === 'complete') grass.group.visible = !(currentType === 'human' && ['front', 'side', 'back'].includes(preset));
  camera.lookAt(target);
  controls.update();
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === preset));
  if (preset === 'back') setExplain('rear');
}

function resetLayers() {
  for (const name of ['raised', 'face', 'isolation', 'frame', 'rear', 'shell', 'base']) {
    current.setLayer(name, true);
    const input = document.querySelector(`[data-layer="${name}"]`);
    if (input) input.checked = true;
  }
  current.layers.dimensions.visible = true;
}

function updateExplodeUI(value) {
  $('explode-range').value = Math.round(value * 100);
  $('explode-output').textContent = `${Math.round(value * 100)}%`;
}

function setMode(next, options = {}) {
  mode = next;
  if (next !== 'steps') currentStep = 0;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === next));
  document.querySelectorAll('[data-step]').forEach((b) => b.classList.remove('active'));
  resetLayers();
  current.setStep(0);
  current.setFoundationMode(false);
  ground.visible = true;
  grid.visible = false;
  grass.group.visible = next !== 'foundation';
  current.layers.dimensions.visible = next !== 'foundation' && next !== 'node';
  if (next === 'complete') {
    current.setExplosion(0); updateExplodeUI(0);
    for (const name of currentScheme === 'B' ? ['frame', 'isolation', 'connectors'] : ['isolation', 'connectors']) {
      current.setLayer(name, false);
      const input = document.querySelector(`[data-layer="${name}"]`);
      if (input) input.checked = false;
    }
    setCamera('perspective'); setExplain('overview');
    $('status-text').textContent = '完整装配状态';
  }
  if (next === 'explode') {
    const value = options.value ?? 0.64;
    current.setExplosion(value); updateExplodeUI(value); setCamera('steps'); setExplain('overview');
    $('status-text').textContent = '各层沿厚度方向拆开';
  }
  if (next === 'node') {
    current.setExplosion(0.48); updateExplodeUI(0.48);
    for (const name of ['rear', 'shell', 'face', 'raised']) {
      current.setLayer(name, false);
      const input = document.querySelector(`[data-layer="${name}"]`);
      if (input) input.checked = false;
    }
    setCamera('node'); setExplain('raised');
    $('status-text').textContent = '隐去遮挡面板，直接看背锁与补强座';
  }
  if (next === 'foundation') {
    current.setExplosion(0); updateExplodeUI(0); current.setFoundationMode(true);
    ground.visible = false; grid.visible = false;
    setCamera('foundation'); setExplain('base');
    $('status-text').textContent = '柱脚剖切：基础尺寸待结构复核';
  }
  if (next === 'steps') {
    currentStep = options.step || 1;
    setStep(currentStep);
  }
  $('mode-label').textContent = { complete: '完整外观', explode: '爆炸拆解', steps: '逐层装配', node: '背锁节点', foundation: '柱脚基础' }[next];
}

function setStep(step) {
  mode = 'steps'; currentStep = step;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === 'steps'));
  document.querySelectorAll('[data-step]').forEach((b) => b.classList.toggle('active', Number(b.dataset.step) === step));
  $('mode-label').textContent = `装配 ${step} / 5`;
  current.setFoundationMode(false);
  current.layers.dimensions.visible = false;
  ground.visible = true; grid.visible = false;
  grass.group.visible = step !== 5;
  if (step === 5) {
    current.setStep(0);
    current.setFoundationMode(true);
    ground.visible = false; grid.visible = false;
    setCamera('foundation'); setExplain('base');
  } else {
    current.setStep(step); updateExplodeUI(0.48); setCamera('steps');
    const stepCopy = currentScheme === 'A' && step === 1
      ? ['整板切割并焊接柱脚', '按实际轮廓切割Q235B整板，保留左侧连续承重带，厂焊底板与局部加劲，校平后做白色防腐。']
      : currentScheme === 'A' && step === 2
        ? ['整板防腐与隔离垫套', '方案A没有后盖和3mm净空。整板完成白色防腐后，在钢铝接触位置设置1mm隔离垫套。']
        : STEP_INFO[step];
    const [title, text] = stepCopy;
    $('explain-eyebrow').textContent = `装配步骤 0${step}`;
    $('explain-title').textContent = title;
    $('explain-text').textContent = text;
    $('plain-note').innerHTML = step === 2
      ? (currentScheme === 'A'
        ? '<strong>A与B的区别</strong> 方案A没有后盖和背部净空；黄色1mm隔离垫套位于整板与铝面板之间。'
        : '<strong>这里最容易看错</strong> 后盖与内架间的3mm是空，不是材料；黄色才是1mm隔离垫套。')
      : '<strong>工厂首件</strong> 每一步都要保留隐蔽照片，先试装、试拆，再确认批量下料。';
  }
  $('status-text').textContent = `装配步骤 ${step} / 5`;
}

function switchType(type) {
  current.root.visible = false;
  currentType = type;
  current = models[currentScheme][type];
  current.root.visible = true;
  updateTypeUI();
  setMode('complete');
  buildOverlays();
}

function switchScheme(scheme) {
  current.root.visible = false;
  currentScheme = scheme;
  current = models[currentScheme][currentType];
  current.root.visible = true;
  updateTypeUI();
  setMode('complete');
  buildOverlays();
}

const hotspotDefinitions = [
  ['frame', '1'], ['rear', '2'], ['raised', '3'], ['base', '4'],
];
let overlayItems = [];
function buildOverlays() {
  hotspotLayer.innerHTML = '';
  overlayItems = [];
  for (const [key, number] of hotspotDefinitions) {
    const button = document.createElement('button');
    button.className = `hotspot${activeInfo === key ? ' active' : ''}`;
    button.textContent = number;
    button.dataset.info = key;
    button.title = getInfo(key).title;
    button.setAttribute('aria-label', getInfo(key).title);
    button.addEventListener('click', () => {
      setExplain(key);
      if (key === 'base') setMode('foundation');
      else if (key === 'raised') setMode('node');
    });
    hotspotLayer.appendChild(button);
    overlayItems.push({ el: button, anchor: current.anchors[key], kind: 'hotspot' });
  }
  for (const [key, label] of [['height', `H ${current.data.displayH * 1000}`], ['width', `W ${current.data.displayWidth * 1000}`]]) {
    const el = document.createElement('div');
    el.className = 'dimension-label';
    el.textContent = label;
    hotspotLayer.appendChild(el);
    overlayItems.push({ el, anchor: current.dimensionAnchors[key], kind: 'dimension' });
  }
}

const projected = new THREE.Vector3();
function updateOverlays() {
  const rect = container.getBoundingClientRect();
  for (const item of overlayItems) {
    item.anchor.getWorldPosition(projected);
    projected.project(camera);
    const visible = projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 1.05 && Math.abs(projected.y) < 1.05 &&
      (item.kind === 'hotspot' ? mode !== 'complete' : current.layers.dimensions.visible);
    item.el.style.display = visible ? '' : 'none';
    if (visible) {
      item.el.style.left = `${(projected.x * 0.5 + 0.5) * rect.width}px`;
      item.el.style.top = `${(-projected.y * 0.5 + 0.5) * rect.height}px`;
    }
  }
}

function resize() {
  const w = Math.max(1, container.clientWidth);
  const h = Math.max(1, container.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  draw();
}
new ResizeObserver(resize).observe(container);

function draw() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!CAPTURE) {
    windTime += dt;
    grass.setTime(windTime);
  }
  controls.update();
  renderer.render(scene, camera);
  updateOverlays();
  window.__APP_STATS__ = {
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    models: 6,
    currentScheme, currentType, mode, step: currentStep,
    grassBlades: grass.count,
    grassKind: grass.kind || '程序草叶',
    grassVisible: grass.group.visible,
    baseHardwareVisible: current.baseParts.hardware.visible,
    baseCoverVisible: current.baseParts.cover.visible,
    supportVisible: current.baseParts.support.visible,
    foundationVisible: current.baseParts.foundation.visible,
    groundVisible: ground.visible,
    flatMm: current.data.flat * 1000,
    raisedMm: current.data.raised * 1000,
    exteriorWidthMm: current.exteriorSize.x * 1000,
    exteriorHeightMm: current.exteriorSize.y * 1000,
    layerVisibility: Object.fromEntries(['raised', 'face', 'isolation', 'frame', 'rear', 'shell', 'base'].map((name) => [name, current.layers[name].visible])),
    windTime: Number(windTime.toFixed(2)),
    explosion: current.explosion,
  };
}

document.querySelectorAll('[data-scheme]').forEach((b) => b.addEventListener('click', () => switchScheme(b.dataset.scheme)));
document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => switchType(b.dataset.type)));
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setCamera(b.dataset.view)));
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => setStep(Number(b.dataset.step))));
document.querySelectorAll('[data-layer]').forEach((input) => input.addEventListener('change', () => {
  current.setLayer(input.dataset.layer, input.checked);
  if (INFO[input.dataset.layer]) setExplain(input.dataset.layer);
}));
$('explode-range').addEventListener('input', (event) => {
  const value = Number(event.target.value) / 100;
  if (mode !== 'steps') {
    if (mode !== 'explode') setMode('explode', { value });
    current.setExplosion(value);
  } else current.setExplosion(value);
  updateExplodeUI(value);
});
$('reset-button').addEventListener('click', () => setMode('complete'));
$('assemble-reset').addEventListener('click', () => setMode('complete'));

window.__SET_STATE__ = ({ scheme, type, mode: nextMode, step, explode, view } = {}) => {
  if (scheme && scheme !== currentScheme) switchScheme(scheme);
  if (type && type !== currentType) switchType(type);
  if (nextMode) setMode(nextMode, { step, value: explode });
  if (step) setStep(step);
  if (typeof explode === 'number') { current.setExplosion(explode); updateExplodeUI(explode); }
  if (view) setCamera(view);
  draw();
  return window.__APP_STATS__;
};
window.__PPT_SET_STATE__ = ({ scheme = 'B', type = 'human', explode = 0.72, position, target } = {}) => {
  window.__SET_STATE__({ scheme, type, mode: 'explode', explode });
  scene.background = null;
  scene.fog = null;
  ground.visible = false;
  grass.group.visible = false;
  grid.visible = false;
  current.layers.dimensions.visible = false;
  hotspotLayer.style.display = 'none';
  if (position) camera.position.fromArray(position);
  if (target) controls.target.fromArray(target);
  controls.update();
  resize();
  draw();
  return window.__APP_STATS__;
};
window.__seek = (t) => {
  windTime = Number.isFinite(Number(t)) ? Number(t) : 0;
  grass.setTime(windTime);
  clock.getDelta();
  draw();
};
window.__play = () => {};
window.__SCENE_ERROR__ = null;
window.addEventListener('error', (event) => { window.__SCENE_ERROR__ = event.message; });

updateTypeUI();
setMode('complete');
buildOverlays();
resize();
renderer.setAnimationLoop(() => { if (!CAPTURE) draw(); });
draw();
async function initGrass() {
  try {
    const realGrass = await loadRealGrass();
    scene.remove(grass.group);
    grass = realGrass;
    scene.add(grass.group);
  } catch (error) {
    console.warn('立体草丛加载失败，保留备用草坪。', error);
  }
  setMode(mode);
  draw();
  window.__SCENE_READY__ = true;
}
initGrass();

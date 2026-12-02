import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  DNA_CONSTANTS,
  type BaseCode,
  type BasePairModel,
  type ChemicalComponentInfo,
  type FullSpiralModel,
  type GeneLocus,
  type PhosphodiesterLinkageSpec,
  type RingPolygon,
  type Vec3,
  buildFullSpiralModel,
  computeBaseHitboxSpec,
  computeExplodedOffsets,
  computeHBondHitboxSpec,
  getChemicalComponentInfo,
  getPhosphodiesterComponentInfo,
  getPhosphodiesterLinkageSpec,
  isCoreLocusPhosphodiesterInterval,
} from './chemistry';
import { createDnaMaterials, type DnaMaterialLibrary } from './materials';

export type CameraPresetId = 'full' | 'majorGroove' | 'crossSection' | 'backbone';

export interface LayerVisibility {
  ribbons: boolean;
  backboneAtoms: boolean;
  sugars: boolean;
  bases: boolean;
  hydrogenBonds: boolean;
  hydrationShell: boolean;
}

export interface HoverPayload {
  info: ChemicalComponentInfo;
  x: number;
  y: number;
  pinned?: boolean;
}

export type PolarityLabelId = 'A-3' | 'A-5' | 'B-5' | 'B-3';

export interface PolarityLabelState {
  id: PolarityLabelId;
  strand: 'A' | 'B';
  end: '5' | '3';
  visible: boolean;
  anchorX: number;
  anchorY: number;
  badgeX: number;
  badgeY: number;
  arrowDeg: number;
  depthOpacity: number;
}

interface StrandCurveSample {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  outward: THREE.Vector3;
}

export interface DnaSceneOptions {
  container: HTMLElement;
  initialLocus: GeneLocus;
  onSelectBasePair: (index: number) => void;
  onHoverComponent: (hover: HoverPayload | null) => void;
  onSelectPhosphodiester?: (spec: PhosphodiesterLinkageSpec | null) => void;
  onPolarityUpdate?: (labels: PolarityLabelState[]) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

const SCALE = DNA_CONSTANTS.ANGSTROM_TO_UNIT;

// Pre-allocated module-scope scratch objects (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _pWorld = new THREE.Vector3();
const _pAxis = new THREE.Vector3();
const _pAxisUp = new THREE.Vector3();
const _pEdge = new THREE.Vector3();
const _pOut = new THREE.Vector3();
const _pTip = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function toSceneVec(v: Vec3, target = new THREE.Vector3()): THREE.Vector3 {
  return target.set(v.x * SCALE, v.y * SCALE, v.z * SCALE);
}

function buildBakedRingGeometry(
  ring: RingPolygon,
  thickness: number,
  bevel: number,
): THREE.BufferGeometry {
  const pts = ring.vertices.map((v) => toSceneVec(v));
  const origin = new THREE.Vector3();
  const u = new THREE.Vector3();
  const n = new THREE.Vector3();

  if (ring.kind === 'sugar' && pts.length === 5) {
    // Vertices are [C1', C2', C3', C4', O4']; derive plane from the 4 ring-base atoms
    // (C1', O4', C4', C3') via Newell's quad normal so C2'-endo pucker does not tilt the plate.
    origin.copy(pts[0]).add(pts[2]).add(pts[3]).add(pts[4]).multiplyScalar(0.25);
    const diag1 = pts[3].clone().sub(pts[0]); // C1' -> C4'
    const diag2 = pts[2].clone().sub(pts[4]); // O4' -> C3'
    n.crossVectors(diag1, diag2);
    if (n.lengthSq() < 1e-6) n.set(0, 1, 0);
    else n.normalize();

    u.copy(pts[0]).sub(origin);
    u.addScaledVector(n, -u.dot(n));
    if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
    else u.normalize();
  } else {
    for (const p of pts) origin.add(p);
    origin.divideScalar(pts.length);

    u.copy(pts[0]).sub(origin).normalize();
    const edge2 = pts[1].clone().sub(origin);
    n.crossVectors(u, edge2).normalize();
    if (n.lengthSq() < 0.001) n.set(0, 1, 0);
  }

  const vAxis = new THREE.Vector3().crossVectors(n, u).normalize();

  const shape = new THREE.Shape();
  pts.forEach((p, idx) => {
    const rel = p.clone().sub(origin);
    const px = rel.dot(u) * 0.94;
    const py = rel.dot(vAxis) * 0.94;
    if (idx === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geom.translate(0, 0, -thickness * 0.5);

  const basis = new THREE.Matrix4().makeBasis(u, vAxis, n);
  const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
  const transform = new THREE.Matrix4().compose(origin, quat, new THREE.Vector3(1, 1, 1));
  geom.applyMatrix4(transform);
  return geom;
}

function buildChamferedRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  options: {
    tubularSegments?: number;
    radialSegments?: number;
    halfWidth?: number;
    halfThickness?: number;
    exponent?: number;
  } = {},
): THREE.BufferGeometry {
  const tubularSegments = options.tubularSegments ?? 320;
  const radialSegments = options.radialSegments ?? 16;
  const halfWidth = options.halfWidth ?? 0.145;
  const halfThickness = options.halfThickness ?? 0.058;
  const exponent = options.exponent ?? 2.6;

  const coordExp = 2 / exponent;
  const normalExp = 2 - coordExp;

  const vertexCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const R = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const norm = new THREE.Vector3();

  // Precompute closed superellipse profile offsets & outward normals in local (B, N) plane
  const localX = new Float32Array(radialSegments + 1);
  const localY = new Float32Array(radialSegments + 1);
  const localNx = new Float32Array(radialSegments + 1);
  const localNy = new Float32Array(radialSegments + 1);

  for (let j = 0; j <= radialSegments; j++) {
    const theta = (j / radialSegments) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const absC = Math.abs(cosT);
    const absS = Math.abs(sinT);

    localX[j] = Math.sign(cosT) * Math.pow(absC, coordExp) * halfWidth;
    localY[j] = Math.sign(sinT) * Math.pow(absS, coordExp) * halfThickness;

    const nx = Math.sign(cosT) * Math.pow(absC, normalExp) / halfWidth;
    const ny = Math.sign(sinT) * Math.pow(absS, normalExp) / halfThickness;
    const nLen = Math.hypot(nx, ny) || 1;
    localNx[j] = nx / nLen;
    localNy[j] = ny / nLen;
  }

  let vOffset = 0;
  let uvOffset = 0;

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    curve.getTangentAt(u, T).normalize();

    // Radial-locked frame along Y-axis helix: prevents Frenet precession and sudden flips
    R.set(P.x, 0, P.z);
    if (R.lengthSq() < 1e-8) {
      R.set(1, 0, 0);
    } else {
      R.normalize();
    }

    N.copy(R).addScaledVector(T, -R.dot(T));
    if (N.lengthSq() < 1e-8) {
      N.set(0, 0, 1);
    } else {
      N.normalize();
    }

    B.crossVectors(T, N).normalize();

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;

      vertex
        .copy(P)
        .addScaledVector(B, localX[j])
        .addScaledVector(N, localY[j]);
      positions[vOffset] = vertex.x;
      positions[vOffset + 1] = vertex.y;
      positions[vOffset + 2] = vertex.z;

      norm
        .copy(B)
        .multiplyScalar(localNx[j])
        .addScaledVector(N, localNy[j])
        .normalize();
      normals[vOffset] = norm.x;
      normals[vOffset + 1] = norm.y;
      normals[vOffset + 2] = norm.z;

      uvs[uvOffset] = u;
      uvs[uvOffset + 1] = v;

      vOffset += 3;
      uvOffset += 2;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const v00 = i * stride + j;
      const v10 = (i + 1) * stride + j;
      const v11 = (i + 1) * stride + (j + 1);
      const v01 = i * stride + (j + 1);

      indices.push(v00, v10, v01);
      indices.push(v10, v11, v01);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();
  return geometry;
}

export class DnaHelixScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private materials: DnaMaterialLibrary;
  private isSoftwareGl: boolean;

  private helixRoot = new THREE.Group();
  private ribbonGroup = new THREE.Group();
  private backboneAtomGroup = new THREE.Group();
  private sugarGroup = new THREE.Group();
  private baseGroup = new THREE.Group();
  private hBondGroup = new THREE.Group();
  private hydrationGroup = new THREE.Group();

  private selectionRingMesh: THREE.Mesh;
  private hoverMarkerMesh: THREE.Mesh;
  private hoveredHitbox: THREE.Object3D | null = null;
  private isPinnedHover = false;

  private counterIonMesh: THREE.InstancedMesh;
  private counterIonStates: Array<{
    angle: number;
    radius: number;
    y: number;
    speed: number;
    bobPhase: number;
    size: number;
  }> = [];

  private currentModel: FullSpiralModel;
  private dynamicDisposables: THREE.BufferGeometry[] = [];
  private sharedSphereGeo: THREE.SphereGeometry;
  private sharedCylinderGeo: THREE.CylinderGeometry;
  private sharedDashGeo: THREE.CapsuleGeometry;
  private sharedChevronGeo: THREE.ConeGeometry;
  private sharedPhosphateHitGeo: THREE.SphereGeometry;
  private sharedPhosphodiesterHitGeo: THREE.CylinderGeometry;
  private sharedSugarHitGeo: THREE.SphereGeometry;
  private sharedBaseHitGeo: THREE.BoxGeometry;
  private sharedHBondHitGeo: THREE.BoxGeometry;
  private sharedProxyMat: THREE.MeshBasicMaterial;
  private componentHitboxes: THREE.Mesh[] = [];

  private phosphodiesterHighlightGroup = new THREE.Group();
  private highlightO3Mat: THREE.MeshBasicMaterial;
  private highlightPMat: THREE.MeshBasicMaterial;
  private highlightO5Mat: THREE.MeshBasicMaterial;
  private highlightBondO3PMat: THREE.MeshBasicMaterial;
  private highlightBondPO5Mat: THREE.MeshBasicMaterial;
  private highlightO3Mesh: THREE.Mesh;
  private highlightPMesh: THREE.Mesh;
  private highlightO5Mesh: THREE.Mesh;
  private highlightBondO3PMesh: THREE.Mesh;
  private highlightBondPO5Mesh: THREE.Mesh;
  private selectedPhosphodiester: PhosphodiesterLinkageSpec | null = null;
  private hoveredPhosphodiester: PhosphodiesterLinkageSpec | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private pointerDownType = 'mouse';
  private activePointers = new Set<number>();
  private isMultiTouchGesture = false;
  private isPointerDragging = false;

  private lastTickTimeMs = 0;
  private frameId = 0;
  private isDisposed = false;

  private isPlaying = true;
  private speedMultiplier = 1.0;
  private targetExplode = 0.0;
  private currentExplode = 0.0;
  private selectedBpIndex = 6;
  private cameraTransitionActive = false;
  private elapsedMotion = 0;

  private onSelectBasePair: (index: number) => void;
  private onHoverComponent: (hover: HoverPayload | null) => void;
  private onSelectPhosphodiester?: (spec: PhosphodiesterLinkageSpec | null) => void;
  private onPolarityUpdate?: (labels: PolarityLabelState[]) => void;
  private onContextLostCb: () => void;
  private onContextRestoredCb: () => void;
  private resizeObserver: ResizeObserver;

  private strandASamples: StrandCurveSample[] = [];
  private strandBSamples: StrandCurveSample[] = [];
  private polarityStates: PolarityLabelState[] = [
    { id: 'A-3', strand: 'A', end: '3', visible: false, anchorX: 0, anchorY: 0, badgeX: 0, badgeY: 0, arrowDeg: -90, depthOpacity: 1 },
    { id: 'A-5', strand: 'A', end: '5', visible: false, anchorX: 0, anchorY: 0, badgeX: 0, badgeY: 0, arrowDeg: 90, depthOpacity: 1 },
    { id: 'B-5', strand: 'B', end: '5', visible: false, anchorX: 0, anchorY: 0, badgeX: 0, badgeY: 0, arrowDeg: -90, depthOpacity: 1 },
    { id: 'B-3', strand: 'B', end: '3', visible: false, anchorX: 0, anchorY: 0, badgeX: 0, badgeY: 0, arrowDeg: 90, depthOpacity: 1 },
  ];
  private polaritySideSign: Record<PolarityLabelId, number> = {
    'A-3': 1,
    'A-5': -1,
    'B-5': -1,
    'B-3': 1,
  };
  private lastUiRectCheckMs = -1000;
  private cachedSafeTop = 112;
  private cachedSafeBottom = 860;
  private cachedDockRect: { left: number; top: number; right: number; bottom: number } | null = null;

  constructor(options: DnaSceneOptions) {
    this.container = options.container;
    this.onSelectBasePair = options.onSelectBasePair;
    this.onHoverComponent = options.onHoverComponent;
    this.onSelectPhosphodiester = options.onSelectPhosphodiester;
    this.onPolarityUpdate = options.onPolarityUpdate;
    this.onContextLostCb = options.onContextLost;
    this.onContextRestoredCb = options.onContextRestored;

    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071426);
    this.scene.fog = new THREE.FogExp2(0x071426, 0.017);

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 180);
    this.camera.position.set(0.6, 0.4, aspect < 0.75 ? 25.2 : 24.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = aspect < 0.75 ? 0.85 : 1.0;
    this.controls.zoomSpeed = 0.9;
    this.controls.panSpeed = 0.85;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 32;
    this.controls.enablePan = true;
    this.controls.target.set(0, 0, 0);

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmremGenerator.dispose();

    this.setupLighting();
    this.materials = createDnaMaterials(this.renderer, this.isSoftwareGl);

    // Shared primitive geometries (balanced sphere detail for mobile GPU efficiency)
    this.sharedSphereGeo = new THREE.SphereGeometry(1, 16, 12);
    this.sharedCylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
    this.sharedDashGeo = new THREE.CapsuleGeometry(0.021, 0.048, 4, 8);
    this.sharedChevronGeo = new THREE.ConeGeometry(0.12, 0.27, 16);

    // Shared invisible hit-box geometries (layer 1)
    this.sharedPhosphateHitGeo = new THREE.SphereGeometry(0.21, 10, 8);
    this.sharedPhosphodiesterHitGeo = new THREE.CylinderGeometry(0.19, 0.19, 1, 8, 1);
    this.sharedSugarHitGeo = new THREE.SphereGeometry(0.34, 10, 8);
    this.sharedBaseHitGeo = new THREE.BoxGeometry(1, 1, 1);
    this.sharedHBondHitGeo = new THREE.BoxGeometry(1, 1, 1);
    this.sharedProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    // Dedicated 3-part visual distinction for 3'-O -- P -- O-5' phosphodiester linkage
    this.highlightO3Mat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.highlightPMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.highlightO5Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.highlightBondO3PMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    this.highlightBondPO5Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });

    this.highlightO3Mesh = new THREE.Mesh(this.sharedSphereGeo, this.highlightO3Mat);
    this.highlightPMesh = new THREE.Mesh(this.sharedSphereGeo, this.highlightPMat);
    this.highlightO5Mesh = new THREE.Mesh(this.sharedSphereGeo, this.highlightO5Mat);
    this.highlightBondO3PMesh = new THREE.Mesh(this.sharedCylinderGeo, this.highlightBondO3PMat);
    this.highlightBondPO5Mesh = new THREE.Mesh(this.sharedCylinderGeo, this.highlightBondPO5Mat);
    for (const m of [
      this.highlightO3Mesh,
      this.highlightPMesh,
      this.highlightO5Mesh,
      this.highlightBondO3PMesh,
      this.highlightBondPO5Mesh,
    ]) {
      m.renderOrder = 6;
    }
    this.phosphodiesterHighlightGroup.add(
      this.highlightBondO3PMesh,
      this.highlightBondPO5Mesh,
      this.highlightO3Mesh,
      this.highlightPMesh,
      this.highlightO5Mesh,
    );
    this.phosphodiesterHighlightGroup.visible = false;

    // Delicate 3D torus caliper ring around active base pair
    const ringGeo = new THREE.TorusGeometry(2.74, 0.016, 10, 96);
    ringGeo.rotateX(Math.PI / 2);
    this.selectionRingMesh = new THREE.Mesh(ringGeo, this.materials.selectionRing);
    this.selectionRingMesh.renderOrder = 5;
    this.selectionRingMesh.visible = false;

    // 3D hover highlight halo sphere
    const hoverGeo = new THREE.SphereGeometry(0.42, 20, 16);
    this.hoverMarkerMesh = new THREE.Mesh(hoverGeo, this.materials.hoverMarker);
    this.hoverMarkerMesh.visible = false;
    this.hoverMarkerMesh.renderOrder = 6;
    this.scene.add(this.hoverMarkerMesh);

    this.helixRoot.add(
      this.baseGroup,
      this.hBondGroup,
      this.sugarGroup,
      this.backboneAtomGroup,
      this.phosphodiesterHighlightGroup,
      this.ribbonGroup,
      this.hydrationGroup,
      this.selectionRingMesh,
    );
    this.helixRoot.rotation.z = THREE.MathUtils.degToRad(11);
    this.scene.add(this.helixRoot);

    const ionCount = 150;
    this.counterIonMesh = new THREE.InstancedMesh(
      this.sharedSphereGeo,
      this.materials.counterIon,
      ionCount,
    );
    this.counterIonMesh.frustumCulled = false;
    for (let i = 0; i < ionCount; i++) {
      this.counterIonStates.push({
        angle: (i * 2.39996) % (Math.PI * 2),
        radius: 3.4 + ((i * 19) % 100) * 0.075,
        y: -18.0 + ((i * 37) % 100) * 0.36,
        speed: 0.08 + ((i * 13) % 10) * 0.02,
        bobPhase: i * 0.6,
        size: 0.024 + ((i * 7) % 5) * 0.008,
      });
    }
    this.scene.add(this.counterIonMesh);

    this.currentModel = buildFullSpiralModel(options.initialLocus, 18);
    this.rebuildHelixGeometry(this.currentModel);
    this.updateSelectionRing();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTickTimeMs = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x161b26, 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.25);
    keyLight.position.set(9, 13, 10);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 38;
      keyLight.shadow.camera.left = -9.5;
      keyLight.shadow.camera.right = 9.5;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.radius = 2.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.022;
    }
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.68);
    fillLight.position.set(-10, -5, 7);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.3);
    rimLight.position.set(-5, 9, -13);
    this.scene.add(rimLight);
  }

  private clearDynamicGroups(): void {
    const groups = [
      this.ribbonGroup,
      this.backboneAtomGroup,
      this.sugarGroup,
      this.baseGroup,
      this.hBondGroup,
      this.hydrationGroup,
    ];
    for (const g of groups) {
      while (g.children.length > 0) {
        const child = g.children[0];
        g.remove(child);
        if (child instanceof THREE.InstancedMesh) {
          child.dispose();
        }
      }
    }
    for (const geo of this.dynamicDisposables) {
      geo.dispose();
    }
    this.dynamicDisposables = [];
    this.componentHitboxes = [];
    this.strandASamples = [];
    this.strandBSamples = [];
    this.hoveredHitbox = null;
    this.isPinnedHover = false;
    this.hoverMarkerMesh.visible = false;
  }

  private addInstancedSpheres(
    parent: THREE.Group,
    items: Array<{ pos: Vec3; radius: number }>,
    material: THREE.Material,
  ): void {
    if (items.length === 0) return;
    const mesh = new THREE.InstancedMesh(this.sharedSphereGeo, material, items.length);
    mesh.frustumCulled = false;
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = true;
    for (let i = 0; i < items.length; i++) {
      toSceneVec(items[i].pos, _v1);
      _scale.setScalar(items[i].radius);
      _mat4.compose(_v1, _quat.identity(), _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  private addInstancedBonds(
    parent: THREE.Group,
    bonds: Array<{ from: Vec3; to: Vec3; radius: number }>,
    material: THREE.Material,
  ): void {
    if (bonds.length === 0) return;
    const mesh = new THREE.InstancedMesh(this.sharedCylinderGeo, material, bonds.length);
    mesh.frustumCulled = false;
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = true;
    for (let i = 0; i < bonds.length; i++) {
      toSceneVec(bonds[i].from, _v1);
      toSceneVec(bonds[i].to, _v2);
      _dir.subVectors(_v2, _v1);
      const len = _dir.length();
      if (len < 0.0001) continue;
      _dir.divideScalar(len);
      _quat.setFromUnitVectors(_up, _dir);
      _v1.addScaledVector(_dir, len * 0.5);
      _scale.set(bonds[i].radius, len, bonds[i].radius);
      _mat4.compose(_v1, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  private registerHitbox(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    position: THREE.Vector3,
    info: ChemicalComponentInfo,
    haloRadius: number,
    orientation?: THREE.Quaternion,
    scale?: THREE.Vector3,
    phosphodiesterSpec?: PhosphodiesterLinkageSpec,
  ): void {
    const hitbox = new THREE.Mesh(geometry, this.sharedProxyMat);
    hitbox.position.copy(position);
    if (orientation) {
      hitbox.quaternion.copy(orientation);
    }
    if (scale) {
      hitbox.scale.copy(scale);
    }
    hitbox.layers.set(1);
    hitbox.userData.componentInfo = info;
    hitbox.userData.bpIndex = info.basePairIndex;
    hitbox.userData.haloRadius = haloRadius;
    if (phosphodiesterSpec) {
      hitbox.userData.phosphodiesterSpec = phosphodiesterSpec;
    }
    parent.add(hitbox);
    this.componentHitboxes.push(hitbox);
  }

  private rebuildHelixGeometry(model: FullSpiralModel): void {
    this.clearDynamicGroups();

    const backboneAtomsByEl: Record<'P' | 'O', Array<{ pos: Vec3; radius: number }>> = {
      P: [],
      O: [],
    };
    const sugarAtomsC: Array<{ pos: Vec3; radius: number }> = [];
    const sugarAtomsO: Array<{ pos: Vec3; radius: number }> = [];

    const baseAtomsByCode: Record<BaseCode, Array<{ pos: Vec3; radius: number }>> = {
      A: [],
      T: [],
      G: [],
      C: [],
    };
    const baseMethylAtoms: Array<{ pos: Vec3; radius: number }> = [];

    const backboneBonds: Array<{ from: Vec3; to: Vec3; radius: number }> = [];
    const phosphodiesterBonds: Array<{ from: Vec3; to: Vec3; radius: number }> = [];
    const sugarBonds: Array<{ from: Vec3; to: Vec3; radius: number }> = [];
    const glycosidicBonds: Array<{ from: Vec3; to: Vec3; radius: number }> = [];
    const baseBondsByCode: Record<BaseCode, Array<{ from: Vec3; to: Vec3; radius: number }>> = {
      A: [],
      T: [],
      G: [],
      C: [],
    };

    const hBondDashPositions: Array<{ pos: THREE.Vector3; quat: THREE.Quaternion }> = [];
    const sugarRingGeos: THREE.BufferGeometry[] = [];
    const baseRingGeosByCode: Record<BaseCode, THREE.BufferGeometry[]> = {
      A: [],
      T: [],
      G: [],
      C: [],
    };

    const pushDoubleBondPair = (
      target: Array<{ from: Vec3; to: Vec3; radius: number }>,
      from: Vec3,
      to: Vec3,
      planeNormal: THREE.Vector3,
      offsetA: number,
      radius: number,
    ): void => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dz = to.z - from.z;
      const bVec = new THREE.Vector3(dx, dy, dz);
      if (bVec.lengthSq() < 1e-6) return;
      bVec.normalize();
      const perp = new THREE.Vector3().crossVectors(bVec, planeNormal);
      if (perp.lengthSq() < 1e-5) {
        perp.crossVectors(bVec, new THREE.Vector3(1, 0, 0));
      }
      perp.normalize().multiplyScalar(offsetA);
      target.push(
        {
          from: { x: from.x + perp.x, y: from.y + perp.y, z: from.z + perp.z },
          to: { x: to.x + perp.x, y: to.y + perp.y, z: to.z + perp.z },
          radius,
        },
        {
          from: { x: from.x - perp.x, y: from.y - perp.y, z: from.z - perp.z },
          to: { x: to.x - perp.x, y: to.y - perp.y, z: to.z - perp.z },
          radius,
        },
      );
    };

    for (const bp of model.basePairs) {
      // 1. Register Phosphate Hitboxes (Strand A & Strand B)
      const pPosA = toSceneVec(bp.strandAPhosphate, new THREE.Vector3());
      const pPosB = toSceneVec(bp.strandBPhosphate, new THREE.Vector3());
      this.registerHitbox(
        this.backboneAtomGroup,
        this.sharedPhosphateHitGeo,
        pPosA,
        getChemicalComponentInfo(bp, 'phosphate', 'A'),
        0.38,
      );
      this.registerHitbox(
        this.backboneAtomGroup,
        this.sharedPhosphateHitGeo,
        pPosB,
        getChemicalComponentInfo(bp, 'phosphate', 'B'),
        0.38,
      );

      // 2. Register Sugar Hitboxes (at each furanose ring centroid)
      const sugarRings = bp.rings.filter((r) => r.kind === 'sugar');
      for (const sRing of sugarRings) {
        const centroid = new THREE.Vector3();
        for (const v of sRing.vertices) {
          centroid.add(toSceneVec(v, _v1));
        }
        centroid.divideScalar(sRing.vertices.length);
        this.registerHitbox(
          this.sugarGroup,
          this.sharedSugarHitGeo,
          centroid,
          getChemicalComponentInfo(bp, 'sugar', sRing.strand),
          0.35,
        );
      }

      // 3. Register Base Hitboxes (oriented bounding boxes covering all base atoms incl. T-CH3)
      const baseHitA = computeBaseHitboxSpec(bp, 'A');
      const baseHitB = computeBaseHitboxSpec(bp, 'B');
      const hbHit = computeHBondHitboxSpec(bp);

      const pairAxis = toSceneVec(baseHitA.pairAxis, new THREE.Vector3()).normalize();
      const normalAxis = toSceneVec(baseHitA.normalAxis, new THREE.Vector3()).normalize();
      const majorAxis = toSceneVec(baseHitA.majorAxis, new THREE.Vector3()).normalize();
      const pairBasis = new THREE.Matrix4().makeBasis(pairAxis, normalAxis, majorAxis);
      const pairQuat = new THREE.Quaternion().setFromRotationMatrix(pairBasis);

      this.registerHitbox(
        this.baseGroup,
        this.sharedBaseHitGeo,
        toSceneVec(baseHitA.center, new THREE.Vector3()),
        getChemicalComponentInfo(bp, 'base', 'A'),
        0.46,
        pairQuat,
        new THREE.Vector3(baseHitA.size.x * SCALE, baseHitA.size.y * SCALE, baseHitA.size.z * SCALE),
      );
      this.registerHitbox(
        this.baseGroup,
        this.sharedBaseHitGeo,
        toSceneVec(baseHitB.center, new THREE.Vector3()),
        getChemicalComponentInfo(bp, 'base', 'B'),
        0.46,
        pairQuat,
        new THREE.Vector3(baseHitB.size.x * SCALE, baseHitB.size.y * SCALE, baseHitB.size.z * SCALE),
      );

      // 4. Register Watson-Crick Hydrogen Bond Hitbox spanning the inter-strand H-bridge core
      this.registerHitbox(
        this.hBondGroup,
        this.sharedHBondHitGeo,
        toSceneVec(hbHit.center, new THREE.Vector3()),
        getChemicalComponentInfo(bp, 'hbond', 'pair'),
        0.44,
        pairQuat,
        new THREE.Vector3(hbHit.size.x * SCALE, hbHit.size.y * SCALE, hbHit.size.z * SCALE),
      );

      // Classify atoms by layer & color-coded base
      for (const atom of bp.atoms) {
        if (atom.layer === 'backbone') {
          if (atom.element === 'P') {
            backboneAtomsByEl.P.push({ pos: atom.position, radius: 0.155 });
          } else {
            backboneAtomsByEl.O.push({ pos: atom.position, radius: 0.094 });
          }
        } else if (atom.layer === 'sugar') {
          if (atom.element === 'O') {
            sugarAtomsO.push({ pos: atom.position, radius: 0.09 });
          } else {
            sugarAtomsC.push({ pos: atom.position, radius: 0.084 });
          }
        } else {
          if (atom.element === 'CH3') {
            baseMethylAtoms.push({ pos: atom.position, radius: 0.128 });
          } else {
            const code = atom.baseCode ?? 'A';
            const radius = atom.element === 'N' || atom.element === 'O' ? 0.088 : 0.078;
            baseAtomsByCode[code].push({ pos: atom.position, radius });
          }
        }
      }

      // Classify covalent bonds (true split parallel double-bonds for order === 2)
      for (const bond of bp.covalentBonds) {
        if (bond.layer === 'backbone') {
          if (bond.order === 2) {
            pushDoubleBondPair(backboneBonds, bond.from, bond.to, _up, 0.145, 0.023);
          } else {
            backboneBonds.push({ from: bond.from, to: bond.to, radius: 0.036 });
          }
        } else if (bond.layer === 'sugar') {
          sugarBonds.push({ from: bond.from, to: bond.to, radius: 0.034 });
        } else if (bond.layer === 'glycosidic') {
          glycosidicBonds.push({ from: bond.from, to: bond.to, radius: 0.042 });
        } else {
          const code = bond.strand === 'B' ? bp.strandBBase : bp.strandABase;
          if (bond.order === 2) {
            pushDoubleBondPair(baseBondsByCode[code], bond.from, bond.to, normalAxis, 0.132, 0.02);
          } else {
            baseBondsByCode[code].push({ from: bond.from, to: bond.to, radius: 0.03 });
          }
        }
      }

      // Rings: sleek beveled furanose & aromatic plates so ring bonds pop in 3D relief
      for (const ring of bp.rings) {
        if (ring.kind === 'sugar') {
          sugarRingGeos.push(buildBakedRingGeometry(ring, 0.026, 0.006));
        } else {
          const code = ring.baseCode ?? 'A';
          baseRingGeosByCode[code].push(buildBakedRingGeometry(ring, 0.03, 0.007));
        }
      }

      // Watson-Crick Hydrogen Bonds (5 crisp rounded dashes per bridge)
      for (const hb of bp.hydrogenBonds) {
        const start = toSceneVec(hb.from, new THREE.Vector3());
        const end = toSceneVec(hb.to, new THREE.Vector3());
        const diff = end.clone().sub(start);
        const len = diff.length();
        if (len < 0.01) continue;
        const unit = diff.clone().divideScalar(len);
        const q = new THREE.Quaternion().setFromUnitVectors(_up, unit);
        const dashSteps = [0.18, 0.34, 0.5, 0.66, 0.82];
        for (const t of dashSteps) {
          hBondDashPositions.push({
            pos: start.clone().addScaledVector(diff, t),
            quat: q.clone(),
          });
        }
      }
    }

    if (sugarRingGeos.length > 0) {
      const mergedSugar = mergeGeometries(sugarRingGeos, false);
      for (const g of sugarRingGeos) g.dispose();
      if (mergedSugar) {
        this.dynamicDisposables.push(mergedSugar);
        const sugarMesh = new THREE.Mesh(mergedSugar, this.materials.sugarPlate);
        sugarMesh.castShadow = !this.isSoftwareGl;
        sugarMesh.receiveShadow = true;
        this.sugarGroup.add(sugarMesh);
      }
    }

    (['A', 'T', 'G', 'C'] as const).forEach((code) => {
      const geos = baseRingGeosByCode[code];
      if (geos.length > 0) {
        const mergedBase = mergeGeometries(geos, false);
        for (const g of geos) g.dispose();
        if (mergedBase) {
          this.dynamicDisposables.push(mergedBase);
          const baseMesh = new THREE.Mesh(mergedBase, this.materials.basePlateMaterials[code]);
          baseMesh.castShadow = !this.isSoftwareGl;
          baseMesh.receiveShadow = true;
          this.baseGroup.add(baseMesh);
        }
      }
    });

    for (const link of model.phosphodiesterLinks) {
      phosphodiesterBonds.push({ from: link.from, to: link.to, radius: 0.048 });
    }

    // Register clickable/hoverable hitboxes for genuine inter-nucleotide O3'--P phosphodiester
    // linkages within the 22-bp locus (excluding artificial extension ends & 22 -> 1 wraps)
    for (let i = 0; i < model.basePairs.length - 1; i++) {
      if (!isCoreLocusPhosphodiesterInterval(model, i)) continue;
      const bpCurr = model.basePairs[i];
      const bpNext = model.basePairs[i + 1];
      const strandPairs: Array<{ from: BasePairModel; to: BasePairModel; strand: 'A' | 'B' }> = [
        { from: bpCurr, to: bpNext, strand: 'A' },
        { from: bpNext, to: bpCurr, strand: 'B' },
      ];
      for (const pair of strandPairs) {
        const spec = getPhosphodiesterLinkageSpec(pair.from, pair.to, pair.strand, i);
        const start = toSceneVec(spec.o3PrimePos, _v1);
        const end = toSceneVec(spec.phosphatePos, _v2);
        _dir.subVectors(end, start);
        const len = _dir.length();
        if (len < 0.01) continue;
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_up, _dir);
        const mid = start.clone().addScaledVector(_dir, len * 0.36);
        const boxScale = new THREE.Vector3(1, Math.max(0.22, len * 0.65), 1);
        this.registerHitbox(
          this.backboneAtomGroup,
          this.sharedPhosphodiesterHitGeo,
          mid,
          getPhosphodiesterComponentInfo(spec),
          0.32,
          _quat.clone(),
          boxScale,
          spec,
        );
      }
    }

    // Phosphate Backbone layer (Gold P + Crimson O + Gold Ester/Phosphodiester Bonds)
    this.addInstancedSpheres(this.backboneAtomGroup, backboneAtomsByEl.P, this.materials.atomMaterials.P);
    this.addInstancedSpheres(this.backboneAtomGroup, backboneAtomsByEl.O, this.materials.atomMaterials.O);
    this.addInstancedBonds(this.backboneAtomGroup, backboneBonds, this.materials.covalentBond);
    this.addInstancedBonds(
      this.backboneAtomGroup,
      phosphodiesterBonds,
      this.materials.phosphodiesterBond,
    );

    // 2'-Deoxyribose Sugar layer (Pearl-Ivory C + Crimson O4' + Pearl Bonds)
    this.addInstancedSpheres(this.sugarGroup, sugarAtomsC, this.materials.sugarAtomC);
    this.addInstancedSpheres(this.sugarGroup, sugarAtomsO, this.materials.atomMaterials.O);
    this.addInstancedBonds(this.sugarGroup, sugarBonds, this.materials.sugarBond);

    // Color-coded Nitrogenous Bases (A Emerald, T Orange, G Blue, C Violet + White CH3)
    (['A', 'T', 'G', 'C'] as const).forEach((code) => {
      this.addInstancedSpheres(
        this.baseGroup,
        baseAtomsByCode[code],
        this.materials.baseAtomMaterials[code],
      );
      this.addInstancedBonds(
        this.baseGroup,
        baseBondsByCode[code],
        this.materials.baseBondMaterials[code],
      );
    });
    this.addInstancedSpheres(this.baseGroup, baseMethylAtoms, this.materials.atomMaterials.CH3);
    this.addInstancedBonds(this.baseGroup, glycosidicBonds, this.materials.glycosidicBond);

    if (hBondDashPositions.length > 0) {
      const dashMesh = new THREE.InstancedMesh(
        this.sharedDashGeo,
        this.materials.hydrogenBondDash,
        hBondDashPositions.length,
      );
      dashMesh.frustumCulled = false;
      _scale.setScalar(1);
      hBondDashPositions.forEach((d, idx) => {
        _mat4.compose(d.pos, d.quat, _scale);
        dashMesh.setMatrixAt(idx, _mat4);
      });
      dashMesh.instanceMatrix.needsUpdate = true;
      dashMesh.computeBoundingSphere();
      this.hBondGroup.add(dashMesh);
    }

    this.buildStrandRibbonAndHydration(
      model.strandABackbonePath,
      this.materials.ribbonStrandA,
      this.materials.hydrationShellA,
      false,
    );
    this.buildStrandRibbonAndHydration(
      model.strandBBackbonePath,
      this.materials.ribbonStrandB,
      this.materials.hydrationShellB,
      true,
    );
  }

  private buildStrandRibbonAndHydration(
    phosphatePath: Vec3[],
    ribbonMat: THREE.Material,
    hydrationMat: THREE.Material,
    reversePolarity: boolean,
  ): void {
    const curvePts = phosphatePath.map((p) => {
      const v = toSceneVec(p);
      v.x *= 1.07;
      v.z *= 1.07;
      return v;
    });
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.4);

    const ribbonGeo = buildChamferedRibbonGeometry(curve, {
      tubularSegments: 320,
      radialSegments: 16,
      halfWidth: 0.145,
      halfThickness: 0.058,
      exponent: 2.6,
    });
    this.dynamicDisposables.push(ribbonGeo);
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.castShadow = !this.isSoftwareGl;
    ribbonMesh.receiveShadow = true;
    this.ribbonGroup.add(ribbonMesh);

    const collarCount = 14;
    const chevrons = new THREE.InstancedMesh(this.sharedChevronGeo, ribbonMat, collarCount);
    chevrons.frustumCulled = false;
    chevrons.castShadow = !this.isSoftwareGl;
    _scale.set(1.15, 1.15, 1.15);
    for (let i = 0; i < collarCount; i++) {
      const t = (i + 0.5) / collarCount;
      const pos = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      if (reversePolarity) tan.negate();
      _quat.setFromUnitVectors(_up, tan);
      _mat4.compose(pos, _quat, _scale);
      chevrons.setMatrixAt(i, _mat4);
    }
    chevrons.instanceMatrix.needsUpdate = true;
    chevrons.computeBoundingSphere();
    this.ribbonGroup.add(chevrons);

    const shellGeo = new THREE.TubeGeometry(curve, 200, 0.34, 14, false);
    this.dynamicDisposables.push(shellGeo);
    const shellMesh = new THREE.Mesh(shellGeo, hydrationMat);
    shellMesh.renderOrder = 3;
    this.hydrationGroup.add(shellMesh);

    const sampleCount = 116;
    const samples: StrandCurveSample[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const u = 0.02 + (i / (sampleCount - 1)) * 0.96;
      const pos = curve.getPointAt(u);
      const tangent = curve.getTangentAt(u).normalize();
      const outward = new THREE.Vector3(pos.x, 0, pos.z);
      if (outward.lengthSq() < 1e-6) outward.set(1, 0, 0);
      else outward.normalize();
      samples.push({ pos, tangent, outward });
    }
    if (reversePolarity) {
      this.strandBSamples = samples;
    } else {
      this.strandASamples = samples;
    }
  }

  private updateSelectionRing(): void {
    const bp: BasePairModel | undefined =
      this.currentModel.basePairs[this.currentModel.coreStartIndex + this.selectedBpIndex];
    if (!bp) return;
    this.selectionRingMesh.position.set(0, bp.centerY * SCALE, 0);
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerCancel);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      this.isMultiTouchGesture = true;
    } else {
      this.isMultiTouchGesture = false;
    }
    this.isPointerDragging = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.pointerDownType = e.pointerType || 'mouse';
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.isPointerDragging = false;
      this.isMultiTouchGesture = false;
    }
  };

  private updatePhosphodiesterHighlight(spec: PhosphodiesterLinkageSpec | null): void {
    if (!spec || !this.backboneAtomGroup.visible) {
      this.phosphodiesterHighlightGroup.visible = false;
      return;
    }

    const o3 = toSceneVec(spec.o3PrimePos, _v1);
    const p = toSceneVec(spec.phosphatePos, _v2);
    const o5 = toSceneVec(spec.o5PrimePos, _pTip);

    this.highlightO3Mesh.position.copy(o3);
    this.highlightO3Mesh.scale.setScalar(0.175);

    this.highlightPMesh.position.copy(p);
    this.highlightPMesh.scale.setScalar(0.245);

    this.highlightO5Mesh.position.copy(o5);
    this.highlightO5Mesh.scale.setScalar(0.175);

    const placeBondSleeve = (mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) => {
      _dir.subVectors(to, from);
      const len = _dir.length();
      if (len < 1e-4) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      _dir.divideScalar(len);
      _quat.setFromUnitVectors(_up, _dir);
      mesh.position.copy(from).addScaledVector(_dir, len * 0.5);
      mesh.quaternion.copy(_quat);
      mesh.scale.set(0.088, len, 0.088);
    };

    placeBondSleeve(this.highlightBondO3PMesh, o3, p);
    placeBondSleeve(this.highlightBondPO5Mesh, p, o5);
    this.phosphodiesterHighlightGroup.visible = true;
  }

  public clearSelectedPhosphodiester(): void {
    this.selectedPhosphodiester = null;
    this.updatePhosphodiesterHighlight(this.hoveredPhosphodiester);
  }

  private activateHoverHitbox(
    hitbox: THREE.Object3D,
    info: ChemicalComponentInfo,
    clientX: number,
    clientY: number,
    pinned: boolean,
  ): void {
    this.hoveredHitbox = hitbox;
    this.isPinnedHover = pinned;
    const pdeSpec = hitbox.userData.phosphodiesterSpec as PhosphodiesterLinkageSpec | undefined;
    this.hoveredPhosphodiester = pdeSpec ?? null;
    this.updatePhosphodiesterHighlight(this.hoveredPhosphodiester ?? this.selectedPhosphodiester);

    const r = (hitbox.userData.haloRadius as number) || 0.4;
    this.hoverMarkerMesh.scale.setScalar(r / 0.42);
    this.materials.hoverMarker.color.set(info.accentHex);
    this.helixRoot.updateMatrixWorld(true);
    hitbox.getWorldPosition(_v1);
    this.hoverMarkerMesh.position.copy(_v1);
    this.hoverMarkerMesh.visible = true;
    this.renderer.domElement.style.cursor = 'pointer';
    this.onHoverComponent({ info, x: clientX, y: clientY, pinned });
  }

  public clearActiveHover(): void {
    this.hoveredHitbox = null;
    this.hoveredPhosphodiester = null;
    this.isPinnedHover = false;
    this.hoverMarkerMesh.visible = false;
    this.updatePhosphodiesterHighlight(this.selectedPhosphodiester);
    this.renderer.domElement.style.cursor = 'grab';
    this.onHoverComponent(null);
  }

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    const wasMultiTouch = this.isMultiTouchGesture;
    if (this.activePointers.size === 0) {
      this.isPointerDragging = false;
      this.isMultiTouchGesture = false;
    }
    if (wasMultiTouch) return;

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    const isTouch =
      e.pointerType === 'touch' ||
      e.pointerType === 'pen' ||
      this.pointerDownType === 'touch' ||
      this.pointerDownType === 'pen';
    const tapRadiusSq = isTouch ? 225 : 36;
    if (dx * dx + dy * dy > tapRadiusSq) return;

    const hit = isTouch
      ? this.raycastTouchHitboxes(e.clientX, e.clientY)
      : this.raycastHitboxes(e.clientX, e.clientY);

    if (hit) {
      const idx = hit.object.userData.bpIndex;
      if (typeof idx === 'number') {
        this.setSelectedBasePair(idx);
        this.onSelectBasePair(idx);
      }
      const pdeSpec = hit.object.userData.phosphodiesterSpec as PhosphodiesterLinkageSpec | undefined;
      if (pdeSpec) {
        this.selectedPhosphodiester = pdeSpec;
        this.hoveredPhosphodiester = pdeSpec;
        this.hoveredHitbox = null;
        this.isPinnedHover = false;
        this.hoverMarkerMesh.visible = false;
        this.updatePhosphodiesterHighlight(pdeSpec);
        this.onHoverComponent(null);
        this.onSelectPhosphodiester?.(pdeSpec);
        return;
      }

      if (this.selectedPhosphodiester) {
        this.selectedPhosphodiester = null;
        this.onSelectPhosphodiester?.(null);
        this.updatePhosphodiesterHighlight(null);
      }
      const info = hit.object.userData.componentInfo as ChemicalComponentInfo | undefined;
      if (info) {
        this.activateHoverHitbox(hit.object, info, e.clientX, e.clientY, isTouch);
      }
    } else {
      if (this.isPinnedHover) {
        this.clearActiveHover();
      }
      if (this.selectedPhosphodiester) {
        this.selectedPhosphodiester = null;
        this.onSelectPhosphodiester?.(null);
        this.updatePhosphodiesterHighlight(this.hoveredPhosphodiester);
      }
    }
  };

  private raycastTouchHitboxes(clientX: number, clientY: number): THREE.Intersection | null {
    const offsets: Array<[number, number]> = [
      [0, 0],
      [14, 0],
      [-14, 0],
      [0, 14],
      [0, -14],
      [10, 10],
      [-10, -10],
      [10, -10],
      [-10, 10],
      [22, 0],
      [-22, 0],
      [0, 22],
      [0, -22],
    ];
    for (const [ox, oy] of offsets) {
      const hit = this.raycastHitboxes(clientX + ox, clientY + oy);
      if (hit) return hit;
    }
    return null;
  }

  private raycastHitboxes(clientX: number, clientY: number): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.componentHitboxes, false);
    for (const hit of hits) {
      if (hit.object.parent?.visible !== false) {
        return hit;
      }
    }
    return null;
  }

  private lastHoverCheck = 0;
  private handlePointerMove = (e: PointerEvent): void => {
    // Touch/pen interactions use tap-to-inspect on pointerup so scrolling/pinching never flickers
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      return;
    }

    if (this.isPointerDragging) {
      if (this.hoveredHitbox && !this.isPinnedHover) {
        this.clearActiveHover();
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    const hit = this.raycastHitboxes(e.clientX, e.clientY);
    if (hit) {
      const info = hit.object.userData.componentInfo as ChemicalComponentInfo | undefined;
      if (info) {
        this.activateHoverHitbox(hit.object, info, e.clientX, e.clientY, false);
        return;
      }
    }

    if (this.hoveredHitbox && !this.isPinnedHover) {
      this.clearActiveHover();
    } else if (!this.hoveredHitbox) {
      this.renderer.domElement.style.cursor = 'grab';
    }
  };

  private handlePointerLeave = (): void => {
    this.isPointerDragging = false;
    if (this.hoveredHitbox && !this.isPinnedHover) {
      this.clearActiveHover();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextLostCb();
  };

  private handleContextRestored = (): void => {
    this.onContextRestoredCb();
  };

  public handleResize(): void {
    if (this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.controls.rotateSpeed = aspect < 0.75 ? 0.85 : 1.0;
    this.renderer.setSize(width, height);
    this.lastUiRectCheckMs = -1000;
  }

  public setLocus(locus: GeneLocus): void {
    this.currentModel = buildFullSpiralModel(locus, 18);
    this.selectedPhosphodiester = null;
    this.hoveredPhosphodiester = null;
    this.updatePhosphodiesterHighlight(null);
    this.onSelectPhosphodiester?.(null);
    this.rebuildHelixGeometry(this.currentModel);
    if (this.selectedBpIndex >= this.currentModel.coreCount) {
      this.selectedBpIndex = 0;
    }
    this.updateSelectionRing();
    this.onHoverComponent(null);
  }

  public setSelectedBasePair(index: number): void {
    this.selectedBpIndex = Math.max(0, Math.min(this.currentModel.coreCount - 1, index));
    this.updateSelectionRing();
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setSpeedMultiplier(speed: number): void {
    this.speedMultiplier = speed;
  }

  public setExplodeFactor(factor: number): void {
    this.targetExplode = Math.max(0, Math.min(1, factor));
  }

  public setLayerVisibility(vis: LayerVisibility): void {
    this.ribbonGroup.visible = vis.ribbons;
    this.backboneAtomGroup.visible = vis.backboneAtoms;
    this.sugarGroup.visible = vis.sugars;
    this.baseGroup.visible = vis.bases;
    this.hBondGroup.visible = vis.hydrogenBonds;
    this.hydrationGroup.visible = vis.hydrationShell;

    if (!vis.backboneAtoms) {
      this.phosphodiesterHighlightGroup.visible = false;
    } else {
      this.updatePhosphodiesterHighlight(this.hoveredPhosphodiester ?? this.selectedPhosphodiester);
    }

    if (this.hoveredHitbox && this.hoveredHitbox.parent?.visible === false) {
      this.hoveredHitbox = null;
      this.hoveredPhosphodiester = null;
      this.hoverMarkerMesh.visible = false;
      this.onHoverComponent(null);
    }
  }

  public setCameraPreset(preset: CameraPresetId): void {
    const aspect = this.camera.aspect || 1.6;
    const portrait = aspect < 0.75;
    const activeBp =
      this.currentModel.basePairs[this.currentModel.coreStartIndex + this.selectedBpIndex];
    const focusY = activeBp ? THREE.MathUtils.clamp(activeBp.centerY * SCALE, -3.8, 3.8) : 0;

    if (preset === 'full') {
      _camGoalPos.set(0.6, 0.4, portrait ? 25.2 : 24.5);
      _camGoalTarget.set(0, 0, 0);
    } else if (preset === 'majorGroove') {
      const m = portrait ? 1.42 : 1.0;
      const grooveDir = activeBp
        ? toSceneVec(activeBp.majorGrooveDir, _v1).normalize()
        : _v1.set(0.65, 0, 0.76);
      grooveDir.applyAxisAngle(_up, this.helixRoot.rotation.y);
      _camGoalPos.set(
        grooveDir.x * 8.2 * m,
        focusY + 1.6,
        grooveDir.z * 8.2 * m,
      );
      _camGoalTarget.set(0, focusY, 0);
    } else if (preset === 'crossSection') {
      const m = portrait ? 1.2 : 1.0;
      _camGoalPos.set(0.2, 16.5 * m, 2.2 * m);
      _camGoalTarget.set(0, 0, 0);
    } else if (preset === 'backbone') {
      const m = portrait ? 1.42 : 1.0;
      const pDir = activeBp
        ? toSceneVec(activeBp.strandAPhosphate, _v1).setY(0).normalize()
        : _v1.set(-0.72, 0, 0.69);
      pDir.applyAxisAngle(_up, this.helixRoot.rotation.y);
      _camGoalPos.set(
        pDir.x * 7.2 * m,
        focusY + 0.6,
        pDir.z * 7.2 * m,
      );
      _camGoalTarget.set(pDir.x * 1.15, focusY, pDir.z * 1.15);
    }
    this.cameraTransitionActive = true;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.isDisposed) return;

    const nowMs = performance.now();
    const rawDelta = Math.max(0.001, (nowMs - this.lastTickTimeMs) / 1000);
    this.lastTickTimeMs = nowMs;
    const delta = Math.min(rawDelta, 0.1);

    if (this.isPlaying) {
      this.elapsedMotion += delta * this.speedMultiplier;
      this.helixRoot.rotation.y += delta * 0.42 * this.speedMultiplier;
      this.helixRoot.rotation.x = Math.sin(this.elapsedMotion * 0.55) * 0.05;
      this.helixRoot.position.y = Math.sin(this.elapsedMotion * 0.85) * 0.14;
    }

    this.materials.hydrogenBondDash.emissiveIntensity =
      0.86 + Math.sin(this.elapsedMotion * 2.4) * 0.22;

    this.currentExplode = THREE.MathUtils.damp(
      this.currentExplode,
      this.targetExplode,
      6.5,
      delta,
    );
    const offsets = computeExplodedOffsets(this.currentExplode);
    const ribbonScale = 1 + offsets.ribbonRadialOffset * 0.28;
    const backboneScale = 1 + offsets.backboneRadialOffset * 0.28;
    const sugarScale = 1 + offsets.sugarRadialOffset * 0.28;

    const ringPulse = 1 + Math.sin(this.elapsedMotion * 2.8) * 0.02;
    this.selectionRingMesh.scale.set(ringPulse * sugarScale, 1, ringPulse * sugarScale);

    this.ribbonGroup.scale.set(ribbonScale, 1, ribbonScale);
    this.backboneAtomGroup.scale.set(backboneScale, 1, backboneScale);
    this.phosphodiesterHighlightGroup.scale.set(backboneScale, 1, backboneScale);
    this.sugarGroup.scale.set(sugarScale, 1, sugarScale);
    this.hydrationGroup.scale.set(offsets.hydrationScale, 1, offsets.hydrationScale);

    // Keep hover halo anchored onto the moving 3D component hit-box
    if (this.hoveredHitbox && this.hoveredHitbox.parent?.visible !== false) {
      this.helixRoot.updateMatrixWorld(true);
      this.hoveredHitbox.getWorldPosition(_v1);
      this.hoverMarkerMesh.position.copy(_v1);
    }

    _quat.identity();
    for (let i = 0; i < this.counterIonStates.length; i++) {
      const ion = this.counterIonStates[i];
      if (this.isPlaying) {
        ion.angle += delta * ion.speed * this.speedMultiplier;
      }
      const yBob = ion.y + Math.sin(this.elapsedMotion * 0.9 + ion.bobPhase) * 0.22;
      _v1.set(
        Math.cos(ion.angle) * ion.radius,
        yBob,
        Math.sin(ion.angle) * ion.radius,
      );
      _scale.setScalar(ion.size);
      _mat4.compose(_v1, _quat, _scale);
      this.counterIonMesh.setMatrixAt(i, _mat4);
    }
    this.counterIonMesh.instanceMatrix.needsUpdate = true;

    if (this.cameraTransitionActive) {
      const alpha = 1 - Math.exp(-5.5 * delta);
      this.camera.position.lerp(_camGoalPos, alpha);
      this.controls.target.lerp(_camGoalTarget, alpha);
      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.03 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.03
      ) {
        this.camera.position.copy(_camGoalPos);
        this.controls.target.copy(_camGoalTarget);
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.updatePolarityLabels(nowMs);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private refreshUiExclusionRects(nowMs: number, width: number, height: number): void {
    if (nowMs - this.lastUiRectCheckMs < 140) return;
    this.lastUiRectCheckMs = nowMs;

    const headerEl = document.querySelector('header');
    const footerEl = document.querySelector('footer');
    const dockEl = document.querySelector('aside[aria-label="Helix controls"]');

    this.cachedSafeTop = headerEl
      ? Math.min(height * 0.35, Math.max(48, headerEl.getBoundingClientRect().bottom + 4))
      : 110;
    this.cachedSafeBottom = footerEl
      ? Math.max(height * 0.65, footerEl.getBoundingClientRect().top - 4)
      : height - 32;

    if (dockEl) {
      const r = dockEl.getBoundingClientRect();
      this.cachedDockRect = {
        left: r.left - 10,
        top: r.top - 10,
        right: r.right + 10,
        bottom: r.bottom + 10,
      };
    } else {
      this.cachedDockRect = null;
    }
  }

  private projectWorldToScreen(
    world: THREE.Vector3,
    width: number,
    height: number,
    out: { x: number; y: number; z: number },
  ): void {
    _v2.copy(world).project(this.camera);
    out.x = (_v2.x * 0.5 + 0.5) * width;
    out.y = (-_v2.y * 0.5 + 0.5) * height;
    out.z = _v2.z;
  }

  private updatePolarityLabels(nowMs: number): void {
    if (!this.onPolarityUpdate) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;

    const backboneVisible = this.ribbonGroup.visible || this.backboneAtomGroup.visible;
    if (!backboneVisible || this.strandASamples.length === 0 || this.strandBSamples.length === 0) {
      for (const s of this.polarityStates) s.visible = false;
      this.onPolarityUpdate(this.polarityStates);
      return;
    }

    this.refreshUiExclusionRects(nowMs, width, height);
    this.helixRoot.updateMatrixWorld(true);
    this.camera.updateMatrixWorld();

    _camFwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    _camRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();

    const safeTop = this.cachedSafeTop;
    const safeBottom = this.cachedSafeBottom;
    const ribbonScale = this.ribbonGroup.scale.x;

    // Strand A: 5' (-Y) -> 3' (+Y) upward; Strand B: 5' (+Y) -> 3' (-Y) downward
    const specs: Array<{
      id: PolarityLabelId;
      strand: 'A' | 'B';
      end: '5' | '3';
      samples: StrandCurveSample[];
      preferredY: number;
      isUpper: boolean;
      endDirSign: 1 | -1;
    }> = [
      { id: 'A-3', strand: 'A', end: '3', samples: this.strandASamples, preferredY: 5.5, isUpper: true, endDirSign: 1 },
      { id: 'A-5', strand: 'A', end: '5', samples: this.strandASamples, preferredY: -5.5, isUpper: false, endDirSign: -1 },
      { id: 'B-5', strand: 'B', end: '5', samples: this.strandBSamples, preferredY: 6.3, isUpper: true, endDirSign: 1 },
      { id: 'B-3', strand: 'B', end: '3', samples: this.strandBSamples, preferredY: -4.7, isUpper: false, endDirSign: -1 },
    ];

    const projTmp = { x: 0, y: 0, z: 0 };
    const axisProj = { x: 0, y: 0, z: 0 };
    const axisUpProj = { x: 0, y: 0, z: 0 };
    const edgeProj = { x: 0, y: 0, z: 0 };
    const badgeProj = { x: 0, y: 0, z: 0 };
    const tipProj = { x: 0, y: 0, z: 0 };

    const badgeHalfW = 25;
    const badgeHalfH = 12;

    for (let idx = 0; idx < specs.length; idx++) {
      const spec = specs[idx];
      const state = this.polarityStates[idx];
      const samples = spec.samples;

      // Pick preferred sample closest to preferredY
      let bestIdx = 0;
      let bestPrefDist = Infinity;
      for (let i = 0; i < samples.length; i++) {
        const d = Math.abs(samples[i].pos.y - spec.preferredY);
        if (d < bestPrefDist) {
          bestPrefDist = d;
          bestIdx = i;
        }
      }

      let chosen = samples[bestIdx];
      _pWorld.copy(chosen.pos).applyMatrix4(this.ribbonGroup.matrixWorld);
      this.projectWorldToScreen(_pWorld, width, height, projTmp);

      const inSafeBounds = (p: { x: number; y: number; z: number }, world: THREE.Vector3): boolean => {
        if (
          p.z < -1 ||
          p.z > 0.995 ||
          p.x < 18 ||
          p.x > width - 18 ||
          p.y < safeTop + 14 ||
          p.y > safeBottom - 14
        ) {
          return false;
        }
        const camDist = this.camera.position.distanceTo(world);
        if (camDist < 4.2) return false;

        const dock = this.cachedDockRect;
        if (
          dock &&
          p.x >= dock.left - 8 &&
          p.x <= dock.right + 8 &&
          p.y >= dock.top - 10 &&
          p.y <= dock.bottom + 8
        ) {
          return false;
        }
        return true;
      };

      const isNearAxial = Math.abs(_camFwd.dot(_pAxisUp.set(0, 1, 0).applyQuaternion(this.helixRoot.quaternion))) > 0.78;
      if (isNearAxial || !inSafeBounds(projTmp, _pWorld)) {
        // Fallback smoothly to visible, unobstructed portion of this strand
        const targetScreenY = isNearAxial
          ? height * 0.5 + (spec.isUpper ? -60 : 60)
          : spec.isUpper
            ? safeTop + 38
            : safeBottom - 38;
        let fallbackIdx = -1;
        let fallbackScore = Infinity;
        for (let i = 0; i < samples.length; i++) {
          if (isNearAxial && Math.abs(samples[i].pos.y) > 4.5) continue;
          _pWorld.copy(samples[i].pos).applyMatrix4(this.ribbonGroup.matrixWorld);
          this.projectWorldToScreen(_pWorld, width, height, projTmp);
          if (!inSafeBounds(projTmp, _pWorld)) continue;
          const score = Math.abs(projTmp.y - targetScreenY);
          if (score < fallbackScore) {
            fallbackScore = score;
            fallbackIdx = i;
          }
        }
        if (fallbackIdx < 0) {
          state.visible = false;
          continue;
        }
        chosen = samples[fallbackIdx];
        _pWorld.copy(chosen.pos).applyMatrix4(this.ribbonGroup.matrixWorld);
        this.projectWorldToScreen(_pWorld, width, height, projTmp);
      }

      state.visible = true;
      state.anchorX = projTmp.x;
      state.anchorY = projTmp.y;

      // Project helix axis at same Y + axis +1Y + helix outer silhouette edge
      _pAxis.set(0, chosen.pos.y, 0).applyMatrix4(this.ribbonGroup.matrixWorld);
      this.projectWorldToScreen(_pAxis, width, height, axisProj);

      _pAxisUp.set(0, chosen.pos.y + 1, 0).applyMatrix4(this.ribbonGroup.matrixWorld);
      this.projectWorldToScreen(_pAxisUp, width, height, axisUpProj);

      _pEdge.copy(_pAxis).addScaledVector(_camRight, 2.58 * ribbonScale);
      this.projectWorldToScreen(_pEdge, width, height, edgeProj);
      const helixRadiusPx = Math.max(28, Math.hypot(edgeProj.x - axisProj.x, edgeProj.y - axisProj.y));

      // World outward direction from axis to strand
      _pOut.subVectors(_pWorld, _pAxis);
      const outLen = _pOut.length();
      if (outLen > 1e-5) _pOut.divideScalar(outLen);
      else _pOut.set(1, 0, 0);

      // Gentle depth cue while keeping back-side labels crisp and readable
      const relDepth = _v1.subVectors(_pWorld, _pAxis).dot(_camFwd);
      state.depthOpacity = relDepth > 0.25 ? 0.82 : relDepth > -0.25 ? 0.9 : 0.98;

      // Raw outward 3D offset projection
      _v1.copy(_pWorld).addScaledVector(_pOut, 1.08);
      this.projectWorldToScreen(_v1, width, height, badgeProj);

      let bx = badgeProj.x;
      let by = badgeProj.y;

      // Keep badge cleanly outside DNA silhouette in side views without long cross-helix wires
      const axDx = axisUpProj.x - axisProj.x;
      const axDy = axisUpProj.y - axisProj.y;
      const axLen = Math.hypot(axDx, axDy);
      if (!isNearAxial && axLen > 12) {
        const uAxX = axDx / axLen;
        const uAxY = axDy / axLen;
        const perpX = -uAxY;
        const perpY = uAxX;

        const anchorLat = (projTmp.x - axisProj.x) * perpX + (projTmp.y - axisProj.y) * perpY;
        if (anchorLat > 3) this.polaritySideSign[spec.id] = 1;
        else if (anchorLat < -3) this.polaritySideSign[spec.id] = -1;
        const sideSign = this.polaritySideSign[spec.id];

        const vBx = bx - axisProj.x;
        const vBy = by - axisProj.y;
        const along = vBx * uAxX + vBy * uAxY;
        const lat = vBx * perpX + vBy * perpY;

        const desiredLat = Math.min(
          helixRadiusPx + badgeHalfW + 14,
          Math.abs(anchorLat) + 115,
        );

        if (Math.abs(lat) < desiredLat || Math.sign(lat || sideSign) !== sideSign) {
          const targetLat = sideSign * desiredLat;
          bx = axisProj.x + uAxX * along + perpX * targetLat;
          by = axisProj.y + uAxY * along + perpY * targetLat;
        }
      } else {
        // Axial / top-down view: push radially outward from ring center
        const rDx = bx - axisProj.x;
        const rDy = by - axisProj.y;
        const rLen = Math.hypot(rDx, rDy);
        const minRadial = Math.min(helixRadiusPx + 34, 210);
        if (rLen < minRadial) {
          const nx = rLen > 0.5 ? rDx / rLen : spec.strand === 'A' ? 1 : -1;
          const ny = rLen > 0.5 ? rDy / rLen : 0;
          bx = axisProj.x + nx * minRadial;
          by = axisProj.y + ny * minRadial;
        }
      }

      // Compute 2D tangent arrow direction pointing toward the 5' or 3' terminus
      _pTip
        .copy(chosen.pos)
        .addScaledVector(chosen.tangent, 0.55 * spec.endDirSign)
        .applyMatrix4(this.ribbonGroup.matrixWorld);
      this.projectWorldToScreen(_pTip, width, height, tipProj);
      const tDx = tipProj.x - projTmp.x;
      const tDy = tipProj.y - projTmp.y;
      if (Math.hypot(tDx, tDy) > 0.5) {
        state.arrowDeg = Math.atan2(tDy, tDx) * (180 / Math.PI);
      }

      // Clamp to safe viewport (clearing header & footer)
      bx = THREE.MathUtils.clamp(bx, badgeHalfW + 10, width - badgeHalfW - 10);
      by = THREE.MathUtils.clamp(by, safeTop + badgeHalfH + 6, safeBottom - badgeHalfH - 6);

      // Avoid overlapping ControlDock
      const dock = this.cachedDockRect;
      if (
        dock &&
        bx + badgeHalfW > dock.left &&
        bx - badgeHalfW < dock.right &&
        by + badgeHalfH > dock.top &&
        by - badgeHalfH < dock.bottom
      ) {
        const pushLeftX = dock.left - badgeHalfW;
        const pushUpY = dock.top - badgeHalfH;
        const distLeft = Math.abs(bx - pushLeftX);
        const distUp = Math.abs(by - pushUpY);
        if (distLeft <= distUp && pushLeftX >= badgeHalfW + 10) {
          bx = pushLeftX;
        } else if (pushUpY >= safeTop + badgeHalfH + 6) {
          by = pushUpY;
        } else if (pushLeftX >= badgeHalfW + 10) {
          bx = pushLeftX;
        }
      }

      state.badgeX = bx;
      state.badgeY = by;
    }

    // Resolve badge-to-badge overlaps cleanly
    for (let i = 0; i < this.polarityStates.length; i++) {
      const a = this.polarityStates[i];
      if (!a.visible) continue;
      for (let j = i + 1; j < this.polarityStates.length; j++) {
        const b = this.polarityStates[j];
        if (!b.visible) continue;
        const dx = Math.abs(a.badgeX - b.badgeX);
        const dy = Math.abs(a.badgeY - b.badgeY);
        if (dx < 56 && dy < 30) {
          const push = (32 - dy) * 0.5;
          if (a.badgeY <= b.badgeY) {
            a.badgeY = Math.max(safeTop + badgeHalfH + 6, a.badgeY - push);
            b.badgeY = Math.min(safeBottom - badgeHalfH - 6, b.badgeY + push);
          } else {
            b.badgeY = Math.max(safeTop + badgeHalfH + 6, b.badgeY - push);
            a.badgeY = Math.min(safeBottom - badgeHalfH - 6, a.badgeY + push);
          }
        }
      }
    }

    this.onPolarityUpdate(this.polarityStates);
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearDynamicGroups();
    this.sharedSphereGeo.dispose();
    this.sharedCylinderGeo.dispose();
    this.sharedDashGeo.dispose();
    this.sharedChevronGeo.dispose();
    this.sharedPhosphateHitGeo.dispose();
    this.sharedPhosphodiesterHitGeo.dispose();
    this.sharedSugarHitGeo.dispose();
    this.sharedBaseHitGeo.dispose();
    this.sharedHBondHitGeo.dispose();
    this.sharedProxyMat.dispose();
    this.highlightO3Mat.dispose();
    this.highlightPMat.dispose();
    this.highlightO5Mat.dispose();
    this.highlightBondO3PMat.dispose();
    this.highlightBondPO5Mat.dispose();
    this.selectionRingMesh.geometry.dispose();
    this.hoverMarkerMesh.geometry.dispose();
    this.counterIonMesh.dispose();
    this.scene.environment?.dispose();
    this.materials.dispose();
    this.controls.dispose();
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

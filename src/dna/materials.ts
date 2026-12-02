import * as THREE from 'three';
import type { BaseCode, ElementSymbol } from './chemistry';

export interface DnaMaterialLibrary {
  atomMaterials: Record<ElementSymbol, THREE.MeshPhysicalMaterial>;
  baseAtomMaterials: Record<BaseCode, THREE.MeshPhysicalMaterial>;
  baseBondMaterials: Record<BaseCode, THREE.MeshStandardMaterial>;
  sugarBond: THREE.MeshStandardMaterial;
  sugarAtomC: THREE.MeshPhysicalMaterial;
  covalentBond: THREE.MeshStandardMaterial;
  phosphodiesterBond: THREE.MeshStandardMaterial;
  glycosidicBond: THREE.MeshStandardMaterial;
  hydrogenBondDash: THREE.MeshStandardMaterial;
  sugarPlate: THREE.MeshPhysicalMaterial;
  basePlateMaterials: Record<BaseCode, THREE.MeshPhysicalMaterial>;
  ribbonStrandA: THREE.MeshPhysicalMaterial;
  ribbonStrandB: THREE.MeshPhysicalMaterial;
  hydrationShellA: THREE.MeshPhysicalMaterial;
  hydrationShellB: THREE.MeshPhysicalMaterial;
  counterIon: THREE.MeshStandardMaterial;
  selectionRing: THREE.MeshBasicMaterial;
  hoverMarker: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function applyAxialFade(
  mat: THREE.Material,
  fadeStart: number,
  fadeEnd: number,
  cavityAoStrength = 0.0,
  fresnelEdge = false,
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFadeStart = { value: fadeStart };
    shader.uniforms.uFadeEnd = { value: fadeEnd };
    shader.uniforms.uCavityAo = { value: cavityAoStrength };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vHelixWorldY;\nvarying float vHelixRadius;',
      )
      .replace(
        '#include <project_vertex>',
        `vec4 helixPos = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          helixPos = instanceMatrix * helixPos;
        #endif
        vHelixRadius = length(helixPos.xz);
        vHelixWorldY = (modelMatrix * helixPos).y;
        #include <project_vertex>`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vHelixWorldY;\nvarying float vHelixRadius;\nuniform float uFadeStart;\nuniform float uFadeEnd;\nuniform float uCavityAo;',
      )
      .replace(
        '#include <alphamap_fragment>',
        `#include <alphamap_fragment>
        float aoFactor = mix(1.0 - uCavityAo, 1.0, smoothstep(0.15, 2.35, vHelixRadius));
        diffuseColor.rgb *= aoFactor;
        ${
          fresnelEdge
            ? `float fresnelTerm = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 3.4);
        diffuseColor.a *= mix(0.08, 0.85, fresnelTerm);`
            : ''
        }
        diffuseColor.a *= (1.0 - smoothstep(uFadeStart, uFadeEnd, abs(vHelixWorldY)));`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        float endFade = smoothstep(uFadeStart, uFadeEnd, abs(vHelixWorldY));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.02745, 0.07843, 0.14902), endFade);
        gl_FragColor.a *= (1.0 - endFade);`,
      );
  };
  mat.customProgramCacheKey = () =>
    `axial-world-fade-${fadeStart}-${fadeEnd}-ao-${cavityAoStrength}-fr-${fresnelEdge ? 1 : 0}-bg-071426`;
}

function createMicroGrainBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const streak = 116 + Math.floor(Math.sin(y * 0.37) * 14 + ((y * 17) % 19));
    ctx.fillStyle = `rgb(${streak},${streak},${streak})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const v = 105 + ((i * 29) % 45);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createHexGridRoughnessTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#686868';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let y = 0; y <= size; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function createDnaMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): DnaMaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const bumpTex = createMicroGrainBumpTexture();
  bumpTex.anisotropy = maxAniso;

  const roughTex = createHexGridRoughnessTexture();
  roughTex.anisotropy = maxAniso;

  // Phosphate Backbone & CPK Elements (glossy sculpted atoms vs satin covalent sticks)
  const atomMaterials: Record<ElementSymbol, THREE.MeshPhysicalMaterial> = {
    P: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b, // Warm Gold Phosphorus
      emissive: 0x78350f,
      emissiveIntensity: 0.14,
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    }),
    O: new THREE.MeshPhysicalMaterial({
      color: 0xe11d48, // Crimson Oxygen
      emissive: 0x4c0519,
      emissiveIntensity: 0.1,
      metalness: 0.1,
      roughness: 0.24,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    }),
    N: new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    }),
    C: new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.22,
      roughness: 0.36,
      clearcoat: 0.35,
    }),
    CH3: new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc, // Crisp Platinum-White Thymine Methyl
      emissive: 0x334155,
      emissiveIntensity: 0.12,
      metalness: 0.32,
      roughness: 0.2,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    }),
  };

  // Distinct color-coded Nitrogenous Base atoms & ring bonds
  const baseAtomMaterials: Record<BaseCode, THREE.MeshPhysicalMaterial> = {
    A: new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      emissive: 0x064e3b,
      emissiveIntensity: 0.12,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
    T: new THREE.MeshPhysicalMaterial({
      color: 0xfb923c,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.12,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
    G: new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.12,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
    C: new THREE.MeshPhysicalMaterial({
      color: 0xc084fc,
      emissive: 0x581c87,
      emissiveIntensity: 0.12,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    }),
  };

  // Matte-satin covalent bonds for clear contrast against glossy atom spheres
  const baseBondMaterials: Record<BaseCode, THREE.MeshStandardMaterial> = {
    A: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x064e3b,
      emissiveIntensity: 0.1,
      metalness: 0.18,
      roughness: 0.44,
    }),
    T: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.1,
      metalness: 0.18,
      roughness: 0.44,
    }),
    G: new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.1,
      metalness: 0.18,
      roughness: 0.44,
    }),
    C: new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x581c87,
      emissiveIntensity: 0.1,
      metalness: 0.18,
      roughness: 0.44,
    }),
  };

  // Distinct Pearl-Ivory 2'-Deoxyribose Sugar materials
  const sugarAtomC = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    emissive: 0x1e293b,
    emissiveIntensity: 0.08,
    metalness: 0.12,
    roughness: 0.24,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
  });

  const sugarBond = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.18,
    roughness: 0.46,
    bumpMap: bumpTex,
    bumpScale: 0.008,
  });

  const sugarPlate = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    emissive: 0x334155,
    emissiveIntensity: 0.08,
    metalness: 0.06,
    roughness: 0.3,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
  });

  // Phosphate Backbone Ester & Phosphodiester Bonds (distinct Gold/Amber)
  const covalentBond = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.42,
    roughness: 0.36,
    bumpMap: bumpTex,
    bumpScale: 0.008,
  });

  const phosphodiesterBond = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
    metalness: 0.65,
    roughness: 0.26,
    bumpMap: bumpTex,
    bumpScale: 0.01,
  });

  const glycosidicBond = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.25,
    roughness: 0.42,
  });

  // Watson-Crick Hydrogen Bonds (exclusive Electric Cyan, crisp & restrained glow)
  const hydrogenBondDash = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.92,
    metalness: 0.06,
    roughness: 0.24,
    transparent: true,
    opacity: 0.92,
  });

  const basePlateMaterials: Record<BaseCode, THREE.MeshPhysicalMaterial> = {
    A: new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x064e3b,
      emissiveIntensity: 0.14,
      metalness: 0.1,
      roughness: 0.34,
      clearcoat: 0.62,
      roughnessMap: roughTex,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide,
    }),
    T: new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.14,
      metalness: 0.1,
      roughness: 0.34,
      clearcoat: 0.62,
      roughnessMap: roughTex,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide,
    }),
    G: new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.14,
      metalness: 0.1,
      roughness: 0.34,
      clearcoat: 0.64,
      roughnessMap: roughTex,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide,
    }),
    C: new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x581c87,
      emissiveIntensity: 0.14,
      metalness: 0.1,
      roughness: 0.34,
      clearcoat: 0.64,
      roughnessMap: roughTex,
      transparent: true,
      opacity: 0.66,
      side: THREE.DoubleSide,
    }),
  };

  // Phosphate Backbone Ribbons: Distinct Satin Gold (5'->3') & Warm Rose-Bronze (3'->5')
  const ribbonStrandA = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
    metalness: 0.72,
    roughness: 0.24,
    anisotropy: 0.8,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    bumpMap: bumpTex,
    bumpScale: 0.012,
  });

  const ribbonStrandB = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    emissive: 0x881337,
    emissiveIntensity: 0.14,
    metalness: 0.7,
    roughness: 0.26,
    anisotropy: 0.8,
    clearcoat: 0.7,
    clearcoatRoughness: 0.14,
    bumpMap: bumpTex,
    bumpScale: 0.012,
  });

  // Zero-pass Fresnel hydration boundary (avoids expensive mobile transmission render pass)
  const hydrationShellA = new THREE.MeshPhysicalMaterial({
    color: 0x6495c2,
    metalness: 0.0,
    roughness: 0.14,
    clearcoat: 0.12,
    ior: 1.33,
    transparent: true,
    opacity: isSoftwareGl ? 0.015 : 0.018,
    depthWrite: false,
  });

  const hydrationShellB = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    metalness: 0.0,
    roughness: 0.14,
    clearcoat: 0.12,
    ior: 1.33,
    transparent: true,
    opacity: isSoftwareGl ? 0.015 : 0.018,
    depthWrite: false,
  });

  const counterIon = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    metalness: 0.2,
    roughness: 0.28,
    transparent: true,
    opacity: 0.55,
  });

  const selectionRing = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const hoverMarker = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const cavityMaterials: THREE.Material[] = [
    ...Object.values(atomMaterials),
    ...Object.values(baseAtomMaterials),
    ...Object.values(baseBondMaterials),
    sugarAtomC,
    sugarBond,
    covalentBond,
    phosphodiesterBond,
    glycosidicBond,
    sugarPlate,
    ...Object.values(basePlateMaterials),
  ];
  for (const mat of cavityMaterials) {
    applyAxialFade(mat, 14.0, 22.0, 0.2);
  }

  applyAxialFade(hydrogenBondDash, 14.0, 22.0, 0.0);
  applyAxialFade(ribbonStrandA, 14.0, 22.0, 0.0);
  applyAxialFade(ribbonStrandB, 14.0, 22.0, 0.0);
  applyAxialFade(hydrationShellA, 14.0, 22.0, 0.0, true);
  applyAxialFade(hydrationShellB, 14.0, 22.0, 0.0, true);

  const helixMaterials: THREE.Material[] = [
    ...cavityMaterials,
    hydrogenBondDash,
    ribbonStrandA,
    ribbonStrandB,
    hydrationShellA,
    hydrationShellB,
  ];

  const allMaterials: THREE.Material[] = [
    ...helixMaterials,
    counterIon,
    selectionRing,
    hoverMarker,
  ];

  return {
    atomMaterials,
    baseAtomMaterials,
    baseBondMaterials,
    sugarAtomC,
    sugarBond,
    covalentBond,
    phosphodiesterBond,
    glycosidicBond,
    hydrogenBondDash,
    sugarPlate,
    basePlateMaterials,
    ribbonStrandA,
    ribbonStrandB,
    hydrationShellA,
    hydrationShellB,
    counterIon,
    selectionRing,
    hoverMarker,
    dispose: () => {
      bumpTex.dispose();
      roughTex.dispose();
      for (const mat of allMaterials) {
        mat.dispose();
      }
    },
  };
}

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MascotMood } from './mascotTypes';

export interface Mascot3DProps {
  mood?: MascotMood;
  width?: number;
  height?: number;
  className?: string;
  trackPointer?: boolean;
  /** Direction mascot faces while running: -1 = left, 1 = right */
  runDirection?: -1 | 0 | 1;
  /** When true (and not celebrating/sad/running), eyes hide and countdown renders on faceplate */
  timerActive?: boolean;
  timerSeconds?: number;
  timerTotal?: number;
  onClick?: (e: React.MouseEvent) => void;
}

// Detect software WebGL once (never from userAgent) to pace frames safely
let cachedSoftwareGl: boolean | null = null;
function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Sculpts a seamless one-piece clay-vinyl bean body with a rounded dome head
 * and two chubby stubby legs separated by a soft inverted arch at the base.
 * Pivoted so the soles sit flush at y = 0.
 */
function createSculptedBodyGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 56, 44);
  const pos = geo.attributes.position;

  let minY = Infinity;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const hipFullness = 1 + 0.11 * smoothstep(0.35, -0.55, uy);
    let x = ux * 0.96 * hipFullness;
    let y = uy * 1.06;
    let z = uz * 0.84 * hipFullness;

    // Gentle flattening across the front face region so the cream faceplate nests cleanly
    if (uz > 0.25 && uy > -0.25 && uy < 0.65) {
      const frontWeight = smoothstep(0.25, 0.85, uz) * (1 - Math.abs(uy - 0.18) / 0.55);
      z -= Math.max(0, frontWeight) * 0.06;
    }

    // Carve the cute inverted-U leg arch at the bottom center
    if (uy < -0.3) {
      const bottomMask = smoothstep(-0.3, -0.96, uy);
      const centerMask = Math.exp(-Math.pow(ux / 0.34, 2));
      y += bottomMask * centerMask * 0.44;
      z *= 1 - bottomMask * centerMask * 0.22;

      const legSideMask = smoothstep(0.18, 0.72, Math.abs(ux)) * bottomMask;
      x += Math.sign(ux) * legSideMask * 0.04;
      y -= legSideMask * 0.08;
    }

    // Softly flatten the soles so the mascot stands firmly grounded
    const soleLimit = -1.03;
    if (y < soleLimit) {
      y = soleLimit + (y - soleLimit) * 0.18;
    }

    if (y < minY) minY = y;
    pos.setXYZ(i, x, y, z);
  }

  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, pos.getY(i) - minY);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved display geometry that hugs the front surface of the creamy ivory faceplate
 * so the countdown timer looks seamlessly projected onto the mascot's face.
 */
function createCurvedFaceScreenGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.92, 0.76, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / 0.68;
    const ny = y / 0.57;
    const r2 = Math.min(0.86, nx * nx + ny * ny);
    const z = Math.sqrt(1 - r2) * 0.332 + 0.022;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(65, 42, 115, 0.32)');
    grad.addColorStop(0.55, 'rgba(65, 42, 115, 0.13)');
    grad.addColorStop(1, 'rgba(65, 42, 115, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCurvedArcGroup(
  material: THREE.Material,
  arcRadius: number,
  tubeRadius: number,
  invert: boolean
): THREE.Group {
  const group = new THREE.Group();
  const arcGeo = new THREE.TorusGeometry(arcRadius, tubeRadius, 14, 24, Math.PI);
  const arcMesh = new THREE.Mesh(arcGeo, material);
  if (invert) {
    arcMesh.rotation.z = Math.PI;
  }
  group.add(arcMesh);

  const capGeo = new THREE.SphereGeometry(tubeRadius, 12, 12);
  const leftCap = new THREE.Mesh(capGeo, material);
  leftCap.position.set(-arcRadius, 0, 0);
  const rightCap = new THREE.Mesh(capGeo, material);
  rightCap.position.set(arcRadius, 0, 0);
  group.add(leftCap, rightCap);

  return group;
}

/**
 * Sculpts a charming 3D clay Question Mark (?) to float beside the mascot when thinking.
 */
function createQuestionMarkGroup(material: THREE.Material): THREE.Group {
  const qGroup = new THREE.Group();

  // Top hook arc (from 9 o'clock clockwise around top to 4 o'clock)
  const hookGeo = new THREE.TorusGeometry(0.145, 0.052, 14, 28, Math.PI * 1.48);
  const hookMesh = new THREE.Mesh(hookGeo, material);
  hookMesh.position.set(0, 0.24, 0);
  hookMesh.rotation.z = -Math.PI * 0.48;
  qGroup.add(hookMesh);

  // Rounded start cap on the left tip of the hook
  const capGeo = new THREE.SphereGeometry(0.052, 12, 12);
  const startCap = new THREE.Mesh(capGeo, material);
  startCap.position.set(-0.145, 0.23, 0);
  qGroup.add(startCap);

  // Short downward stem connecting bottom of hook to center
  const stemGeo = new THREE.CapsuleGeometry(0.048, 0.1, 8, 14);
  const stemMesh = new THREE.Mesh(stemGeo, material);
  stemMesh.position.set(0.006, 0.04, 0);
  qGroup.add(stemMesh);

  // Plump rounded dot underneath
  const dotGeo = new THREE.SphereGeometry(0.06, 16, 16);
  const dotMesh = new THREE.Mesh(dotGeo, material);
  dotMesh.position.set(0.006, -0.15, 0);
  qGroup.add(dotMesh);

  return qGroup;
}

/**
 * Draws the crisp countdown ring & bold tabular numerals onto the faceplate CanvasTexture.
 */
function drawFaceTimerCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  secondsLeft: number,
  totalSeconds: number
) {
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.4;
  const ratio = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;

  // Dynamic color cue as time runs down
  let accent = '#4338ca'; // calm deep indigo
  let track = 'rgba(99, 102, 241, 0.16)';
  if (secondsLeft <= 5) {
    accent = '#e11d48'; // urgent coral-rose
    track = 'rgba(225, 29, 72, 0.18)';
  } else if (secondsLeft <= 15) {
    accent = '#d97706'; // warm amber
    track = 'rgba(217, 119, 6, 0.18)';
  }

  // Subtle background track circle
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = track;
  ctx.lineWidth = 18;
  ctx.stroke();

  // Active countdown arc
  if (ratio > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Bold readable countdown digits right where the eyes used to be
  const displayStr = String(Math.max(0, secondsLeft)).padStart(2, '0');
  ctx.fillStyle = accent;
  ctx.font = '700 112px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayStr, cx, cy - 4);

  // Minimal seconds sub-label
  ctx.fillStyle = 'rgba(55, 48, 68, 0.65)';
  ctx.font = '600 24px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(secondsLeft === 0 ? 'time up' : 'sec', cx, cy + 62);
}

export const Mascot3D: React.FC<Mascot3DProps> = ({
  mood = 'idle',
  width = 190,
  height = 200,
  className = '',
  trackPointer = true,
  runDirection = 0,
  timerActive = false,
  timerSeconds = 40,
  timerTotal = 40,
  onClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width, height });
  const moodRef = useRef<MascotMood>(mood);
  const runDirRef = useRef<-1 | 0 | 1>(runDirection);
  const timerStateRef = useRef<{ active: boolean; seconds: number; total: number }>({
    active: timerActive,
    seconds: timerSeconds,
    total: timerTotal,
  });
  const timerDirtyRef = useRef<boolean>(true);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pokeImpulseRef = useRef<number>(0);

  useEffect(() => {
    sizeRef.current = { width, height };
    if (rendererRef.current && cameraRef.current) {
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    }
  }, [width, height]);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    runDirRef.current = runDirection;
  }, [runDirection]);

  useEffect(() => {
    timerStateRef.current = {
      active: timerActive,
      seconds: timerSeconds,
      total: timerTotal,
    };
    timerDirtyRef.current = true;
  }, [timerActive, timerSeconds, timerTotal]);

  useEffect(() => {
    if (!trackPointer) return;
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [trackPointer]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const initW = sizeRef.current.width;
    const initH = sizeRef.current.height;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    // 1. Scene & Camera (generous headroom for antenna + floating 3D '?')
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 30);
    camera.position.set(0, 1.48, 5.65);
    camera.lookAt(0, 1.18, 0);

    rendererRef.current = renderer;
    cameraRef.current = camera;

    // 2. Renderer (transparent alpha canvas so character lives directly on the smartboard)
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 4. Warm/Cool 3-Point Soft Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xf6f0ff, 0xded4f7, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6eb, 1.55);
    keyLight.position.set(3.2, 4.8, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8c2ff, 0.9);
    rimLight.position.set(-3.5, 2.8, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.55);
    fillLight.position.set(-2.5, 1.2, 3.2);
    scene.add(fillLight);

    // 5. PBR Clay-Vinyl Materials
    const lavenderClayMat = new THREE.MeshPhysicalMaterial({
      color: 0xb996fa,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.42,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0xece0ff),
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
    });

    const lavenderAccentMat = new THREE.MeshPhysicalMaterial({
      color: 0xc4a5ff,
      roughness: 0.46,
      metalness: 0.02,
      sheen: 0.35,
      sheenColor: new THREE.Color(0xf3ebff),
    });

    const questionMarkMat = new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });

    const creamFaceMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff4e4,
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.5,
    });

    const eyeDarkMat = new THREE.MeshPhysicalMaterial({
      color: 0x261d1b,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const teardropMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.15,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.92,
    });

    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xffa8bd,
      roughness: 0.75,
      metalness: 0.0,
      transparent: true,
      opacity: 0.45,
    });

    const sparkleMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.3,
    });

    const dustMat = new THREE.MeshStandardMaterial({
      color: 0xe9e1ff,
      roughness: 0.85,
      transparent: true,
      opacity: 0.75,
    });

    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });

    // Dynamic Face Timer CanvasTexture (360 x 300)
    const timerCanvas = document.createElement('canvas');
    timerCanvas.width = 360;
    timerCanvas.height = 300;
    const timerCtx = timerCanvas.getContext('2d');
    const timerTex = new THREE.CanvasTexture(timerCanvas);
    timerTex.colorSpace = THREE.SRGBColorSpace;
    timerTex.anisotropy = 4;
    const timerScreenMat = new THREE.MeshBasicMaterial({
      map: timerTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });

    // 6. Contact Shadow Grounding
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.35), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    // 7. Composite Hierarchical Mascot Rig (Bottom-Center Pivot at y = 0)
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const bodyPivot = new THREE.Group();
    rootGroup.add(bodyPivot);

    // Part 1: Sculpted One-Piece Lavender Bean Body + Stubby Feet
    const bodyGeo = createSculptedBodyGeometry();
    const bodyMesh = new THREE.Mesh(bodyGeo, lavenderClayMat);
    bodyPivot.add(bodyMesh);

    // Part 2: Creamy Ivory Face Plate
    const faceGroup = new THREE.Group();
    faceGroup.position.set(0, 1.18, 0.55);
    bodyPivot.add(faceGroup);

    const facePlateGeo = new THREE.SphereGeometry(0.68, 36, 32);
    const facePlate = new THREE.Mesh(facePlateGeo, creamFaceMat);
    facePlate.scale.set(0.98, 0.82, 0.48);
    faceGroup.add(facePlate);

    // Part 2b: Curved Faceplate Countdown Timer Overlay (replaces eyes during MCQ timer!)
    const timerScreenGeo = createCurvedFaceScreenGeometry();
    const timerScreenMesh = new THREE.Mesh(timerScreenGeo, timerScreenMat);
    timerScreenMesh.visible = false;
    faceGroup.add(timerScreenMesh);

    // Part 3: Expressive Eye System
    const eyesContainer = new THREE.Group();
    eyesContainer.position.set(0, 0.02, 0.29);
    faceGroup.add(eyesContainer);

    // 3a. Open glossy oval eyes with dual specular catchlights
    const openEyesGroup = new THREE.Group();
    const makeOpenEye = (xPos: number) => {
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(xPos, 0, 0);

      const pupilGeo = new THREE.SphereGeometry(0.13, 24, 24);
      const pupil = new THREE.Mesh(pupilGeo, eyeDarkMat);
      pupil.scale.set(0.92, 1.24, 0.52);
      eyeWrap.add(pupil);

      const mainHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), catchlightMat);
      mainHighlight.position.set(-0.036, 0.055, 0.058);
      eyeWrap.add(mainHighlight);

      const subHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), catchlightMat);
      subHighlight.position.set(0.035, -0.045, 0.058);
      eyeWrap.add(subHighlight);

      return eyeWrap;
    };

    const leftOpenEye = makeOpenEye(-0.24);
    const rightOpenEye = makeOpenEye(0.24);
    openEyesGroup.add(leftOpenEye, rightOpenEye);
    eyesContainer.add(openEyesGroup);

    // 3b. Happy curved eyes (^ ^)
    const happyEyesGroup = new THREE.Group();
    const leftHappyEye = createCurvedArcGroup(eyeDarkMat, 0.11, 0.033, false);
    leftHappyEye.position.set(-0.24, -0.03, 0.04);
    const rightHappyEye = createCurvedArcGroup(eyeDarkMat, 0.11, 0.033, false);
    rightHappyEye.position.set(0.24, -0.03, 0.04);
    happyEyesGroup.add(leftHappyEye, rightHappyEye);
    happyEyesGroup.visible = false;
    eyesContainer.add(happyEyesGroup);

    // 3c. Heartfelt Expressive Sad Face (Watery Puppy Eyes + Angled Worried Brows + Cute Frown + 3D Rolling Teardrop)
    const sadFaceGroup = new THREE.Group();

    const makeSadPuppyEye = (xPos: number) => {
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(xPos, -0.04, 0.01);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 22), eyeDarkMat);
      pupil.scale.set(0.95, 1.02, 0.52);
      eyeWrap.add(pupil);

      // Extra big glistening highlight for watery puppy-dog eyes
      const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), catchlightMat);
      shine1.position.set(-0.032, 0.042, 0.055);
      eyeWrap.add(shine1);

      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), catchlightMat);
      shine2.position.set(0.034, -0.032, 0.055);
      eyeWrap.add(shine2);

      return eyeWrap;
    };

    const leftSadEye = makeSadPuppyEye(-0.23);
    const rightSadEye = makeSadPuppyEye(0.23);
    sadFaceGroup.add(leftSadEye, rightSadEye);

    // Worried angled eyebrows (/  \)
    const browGeo = new THREE.CapsuleGeometry(0.026, 0.12, 8, 12);
    const leftSadBrow = new THREE.Mesh(browGeo, eyeDarkMat);
    leftSadBrow.position.set(-0.24, 0.145, 0.045);
    leftSadBrow.rotation.z = -1.12; // inner-high worried slant
    const rightSadBrow = new THREE.Mesh(browGeo, eyeDarkMat);
    rightSadBrow.position.set(0.24, 0.145, 0.045);
    rightSadBrow.rotation.z = 1.12;
    sadFaceGroup.add(leftSadBrow, rightSadBrow);

    // Cute tiny sad frown (︵)
    const sadMouth = createCurvedArcGroup(eyeDarkMat, 0.068, 0.018, false);
    sadMouth.position.set(0, -0.22, 0.045);
    sadFaceGroup.add(sadMouth);

    // Animated 3D sky-blue teardrop under the right eye
    const teardropGroup = new THREE.Group();
    const dropSphere = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), teardropMat);
    dropSphere.scale.set(0.85, 1.25, 0.72);
    teardropGroup.add(dropSphere);
    const dropTip = new THREE.Mesh(new THREE.ConeGeometry(0.033, 0.06, 12), teardropMat);
    dropTip.position.set(0, 0.05, 0);
    teardropGroup.add(dropTip);
    teardropGroup.position.set(0.26, -0.14, 0.07);
    sadFaceGroup.add(teardropGroup);

    sadFaceGroup.visible = false;
    eyesContainer.add(sadFaceGroup);

    // Soft rosy cheeks
    const cheekGeo = new THREE.SphereGeometry(0.075, 16, 16);
    const leftCheek = new THREE.Mesh(cheekGeo, blushMat);
    leftCheek.scale.set(1.25, 0.72, 0.35);
    leftCheek.position.set(-0.37, -0.14, 0.25);
    const rightCheek = new THREE.Mesh(cheekGeo, blushMat);
    rightCheek.scale.set(1.25, 0.72, 0.35);
    rightCheek.position.set(0.37, -0.14, 0.25);
    faceGroup.add(leftCheek, rightCheek);

    // Part 4 & 5: Plump Stubby Arms
    const armGeo = new THREE.SphereGeometry(0.23, 24, 24);

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.76, 0.84, 0.32);
    const leftArmMesh = new THREE.Mesh(armGeo, lavenderClayMat);
    leftArmMesh.scale.set(1.25, 0.88, 0.84);
    leftArmMesh.position.set(0.14, -0.04, 0.16);
    leftArmPivot.add(leftArmMesh);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.76, 0.84, 0.32);
    const rightArmMesh = new THREE.Mesh(armGeo, lavenderClayMat);
    rightArmMesh.scale.set(1.25, 0.88, 0.84);
    rightArmMesh.position.set(-0.14, -0.04, 0.16);
    rightArmPivot.add(rightArmMesh);
    bodyPivot.add(rightArmPivot);

    // Part 6: Spring-Physics Antenna
    const antennaBase = new THREE.Group();
    antennaBase.position.set(-0.32, 1.98, 0.04);
    antennaBase.rotation.z = 0.34;
    bodyPivot.add(antennaBase);

    const collarMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.032, 12, 20),
      lavenderClayMat
    );
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.02;
    antennaBase.add(collarMesh);

    const antennaSpringPivot = new THREE.Group();
    antennaBase.add(antennaSpringPivot);

    const stemMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.068, 0.34, 18),
      lavenderClayMat
    );
    stemMesh.position.y = 0.17;
    antennaSpringPivot.add(stemMesh);

    const bobbleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 28, 28),
      lavenderAccentMat
    );
    bobbleMesh.position.y = 0.44;
    antennaSpringPivot.add(bobbleMesh);

    // Part 7: Floating 3D Question Mark (?) for Thinking & Question Moments
    const questionMarkGroup = createQuestionMarkGroup(questionMarkMat);
    questionMarkGroup.position.set(0.84, 2.18, 0.25);
    questionMarkGroup.scale.setScalar(0.001);
    questionMarkGroup.visible = false;
    rootGroup.add(questionMarkGroup);

    // Part 8: Cute Joy Accent Dashes + Celebration Sparkles + Running Dust Puffs
    const joyAccentsGroup = new THREE.Group();
    joyAccentsGroup.position.set(1.18, 1.56, 0.15);
    const dashGeo = new THREE.CapsuleGeometry(0.042, 0.14, 8, 14);
    const dash1 = new THREE.Mesh(dashGeo, lavenderAccentMat);
    dash1.position.set(-0.08, 0.14, 0);
    dash1.rotation.z = -0.35;
    const dash2 = new THREE.Mesh(dashGeo, lavenderAccentMat);
    dash2.position.set(0.12, -0.02, 0);
    dash2.rotation.z = -1.05;
    joyAccentsGroup.add(dash1, dash2);
    joyAccentsGroup.visible = false;
    bodyPivot.add(joyAccentsGroup);

    const sparklesGroup = new THREE.Group();
    const starGeo = new THREE.OctahedronGeometry(0.075, 0);
    const sparkleMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(starGeo, sparkleMat);
      sparklesGroup.add(s);
      sparkleMeshes.push(s);
    }
    sparklesGroup.visible = false;
    rootGroup.add(sparklesGroup);

    // Running dust puffs
    const dustGroup = new THREE.Group();
    const dustGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const dustMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(dustGeo, dustMat);
      dustGroup.add(puff);
      dustMeshes.push(puff);
    }
    dustGroup.visible = false;
    rootGroup.add(dustGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 8. Smooth Kinematic State (Zero GC in loop)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    let antAngleZ = 0;
    let antVelZ = 0;
    let antAngleX = 0;
    let antVelX = 0;
    let prevBodyPosY = 0;
    let prevBodyRotZ = 0;

    let eyesVisScale = 1;
    let timerVisScale = 0;
    let qMarkVisScale = 0;

    let blinkTimer = 2.6;
    let blinkProgress = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const currentMood = moodRef.current;
      const tState = timerStateRef.current;

      // Redraw face timer canvas only when seconds/total actually changed
      if (timerDirtyRef.current && timerCtx) {
        drawFaceTimerCanvas(
          timerCtx,
          timerCanvas.width,
          timerCanvas.height,
          tState.seconds,
          tState.total
        );
        timerTex.needsUpdate = true;
        timerDirtyRef.current = false;
      }

      pokeImpulseRef.current = THREE.MathUtils.damp(pokeImpulseRef.current, 0, 7, delta);
      const poke = pokeImpulseRef.current;

      // Should the face show the countdown timer in place of the eyes?
      const showFaceTimer =
        tState.active &&
        currentMood !== 'sad' &&
        currentMood !== 'dance' &&
        currentMood !== 'happy' &&
        currentMood !== 'run';

      // Smoothly shrink eyes out and pop timer in (or vice versa)
      eyesVisScale = THREE.MathUtils.damp(eyesVisScale, showFaceTimer ? 0 : 1, 13, delta);
      timerVisScale = THREE.MathUtils.damp(timerVisScale, showFaceTimer ? 1 : 0, 13, delta);

      eyesContainer.visible = eyesVisScale > 0.03;
      eyesContainer.scale.setScalar(Math.max(0.001, eyesVisScale));

      timerScreenMesh.visible = timerVisScale > 0.03;
      timerScreenMesh.scale.setScalar(Math.max(0.001, timerVisScale));
      timerScreenMat.opacity = timerVisScale;

      // Target pose variables
      let targetPosY = 0;
      let targetPosX = 0;
      let targetScaleX = 1;
      let targetScaleY = 1;
      let targetScaleZ = 1;
      let targetRotY = pointerRef.current.x * 0.3;
      let targetRotX = -pointerRef.current.y * 0.12;
      let targetRotZ = 0;

      // Arm targets
      let leftArmRotX = 0;
      let leftArmRotZ = 0.22;
      let leftArmRotY = 0.32;
      let leftArmPosY = 0.84;
      let leftArmPosX = -0.76;
      let leftArmPosZ = 0.32;

      let rightArmRotX = 0;
      let rightArmRotZ = -0.22;
      let rightArmRotY = -0.32;
      let rightArmPosY = 0.84;
      let rightArmPosX = 0.76;
      let rightArmPosZ = 0.32;

      // Eye mode switches (when eyes are visible)
      const useHappyEyes =
        currentMood === 'happy' ||
        currentMood === 'dance' ||
        currentMood === 'wave' ||
        currentMood === 'beat' ||
        currentMood === 'run' ||
        poke > 0.25;
      const useSadFace = currentMood === 'sad' && poke <= 0.25;

      openEyesGroup.visible = !useHappyEyes && !useSadFace;
      happyEyesGroup.visible = useHappyEyes;
      sadFaceGroup.visible = useSadFace;

      const showCheeks = !showFaceTimer && (useHappyEyes || currentMood === 'curious' || currentMood === 'thinking');
      blushMat.opacity = THREE.MathUtils.damp(blushMat.opacity, showCheeks ? 0.5 : 0.08, 6, delta);

      joyAccentsGroup.visible = currentMood === 'wave' || currentMood === 'dance' || currentMood === 'happy';
      sparklesGroup.visible = currentMood === 'dance';
      dustGroup.visible = currentMood === 'run';

      // Show floating 3D '?' mark during thinking / curious moods
      const showQMark = currentMood === 'thinking' || currentMood === 'curious';
      qMarkVisScale = THREE.MathUtils.damp(qMarkVisScale, showQMark ? 1 : 0, 10, delta);
      questionMarkGroup.visible = qMarkVisScale > 0.03;
      if (questionMarkGroup.visible) {
        questionMarkGroup.scale.setScalar(qMarkVisScale * (0.95 + Math.sin(t * 3.8) * 0.08));
        questionMarkGroup.position.y = 2.22 + Math.sin(t * 3.2) * 0.1;
        questionMarkGroup.rotation.y = Math.sin(t * 2.1) * 0.32;
        questionMarkGroup.rotation.z = -0.14 + Math.sin(t * 2.4) * 0.08;
      }

      // Urgency micro-pulse when timer is <= 5 seconds
      const isUrgentTimer = showFaceTimer && tState.seconds > 0 && tState.seconds <= 5;

      // Mood-driven expressive choreography
      if (currentMood === 'idle') {
        const breath = Math.sin(t * 2.2);
        targetScaleY = 1 + breath * 0.025;
        targetScaleX = 1 - breath * 0.015;
        targetScaleZ = 1 - breath * 0.015;
        targetRotZ = Math.sin(t * 1.1) * 0.035;
      } else if (currentMood === 'thinking' || currentMood === 'curious') {
        // Expressive "Hmm, let's think..." pose with chin-tap hand & curious tilt
        const thinkSway = Math.sin(t * 1.9);
        const urgentJiggle = isUrgentTimer ? Math.sin(t * 18) * 0.06 : 0;

        targetRotZ = -0.16 + thinkSway * 0.045 + urgentJiggle;
        targetRotY = (showFaceTimer ? 0.04 : 0.14) + pointerRef.current.x * 0.16;
        targetRotX = -0.04 + Math.sin(t * 1.4) * 0.03;
        targetPosY = isUrgentTimer ? Math.abs(Math.sin(t * 9)) * 0.09 : 0;
        targetScaleY = 1 + Math.sin(t * 2.5) * 0.024;

        // Left arm gently out / supportive
        leftArmPosX = -0.88;
        leftArmPosY = 0.8;
        leftArmRotZ = -0.25;
        leftArmRotY = -0.1;

        // Right hand lifted up toward chin ("hmm...") with subtle thoughtful tap!
        rightArmPosX = 0.56;
        rightArmPosY = 0.94 + Math.sin(t * 4.5) * 0.035;
        rightArmPosZ = 0.62;
        rightArmRotZ = 0.52;
        rightArmRotY = -0.68;
        rightArmRotX = -0.28;
      } else if (currentMood === 'wave' || currentMood === 'happy') {
        const hop = Math.abs(Math.sin(t * 4.2));
        targetPosY = hop * 0.18;
        targetScaleY = 0.96 + hop * 0.09;
        targetScaleX = 1.04 - hop * 0.05;
        targetScaleZ = 1.04 - hop * 0.05;
        targetRotZ = 0.08 + Math.sin(t * 4.2) * 0.06;
        targetRotY = -0.12 + Math.sin(t * 2.2) * 0.12;

        leftArmPosX = -0.95;
        leftArmPosY = 0.86;
        leftArmRotZ = -0.35;
        leftArmRotY = -0.25;

        rightArmPosX = 0.95;
        rightArmPosY = 1.16;
        rightArmRotZ = 0.72 + Math.sin(t * 13) * 0.35;
        rightArmRotY = 0.15;
      } else if (currentMood === 'dance') {
        const bounce = Math.abs(Math.sin(t * 6.8));
        const groove = Math.sin(t * 3.4);
        targetPosY = bounce * 0.34;
        targetPosX = groove * 0.14;
        targetScaleY = 0.92 + bounce * 0.14;
        targetScaleX = 1.06 - bounce * 0.08;
        targetScaleZ = 1.06 - bounce * 0.08;
        targetRotZ = groove * 0.19;
        targetRotY = Math.sin(t * 3.4) * 0.42;

        leftArmPosX = -0.96;
        leftArmPosY = 1.08 + Math.sin(t * 6.8) * 0.14;
        leftArmRotZ = -0.68 + Math.sin(t * 6.8) * 0.42;
        leftArmRotY = -0.2;

        rightArmPosX = 0.96;
        rightArmPosY = 1.08 - Math.sin(t * 6.8) * 0.14;
        rightArmRotZ = 0.68 + Math.sin(t * 6.8) * 0.42;
        rightArmRotY = 0.2;

        for (let i = 0; i < sparkleMeshes.length; i++) {
          const angle = t * 2.6 + (i * Math.PI * 2) / sparkleMeshes.length;
          const s = sparkleMeshes[i];
          s.position.set(
            Math.cos(angle) * 1.28,
            1.35 + Math.sin(t * 5 + i * 1.4) * 0.35,
            Math.sin(angle) * 0.55
          );
          s.rotation.y = t * 4 + i;
          s.rotation.z = t * 3;
          const pulse = 0.75 + 0.35 * Math.sin(t * 8 + i);
          s.scale.setScalar(pulse);
        }
      } else if (currentMood === 'beat') {
        const beatPhase = (t * 1.92) % 3;
        const beatBounce = Math.abs(Math.sin(t * Math.PI * 1.92));
        targetPosY = beatBounce * 0.14;
        targetRotZ = Math.sin(t * Math.PI * 0.96) * 0.12;
        targetScaleY = 0.96 + beatBounce * 0.07;

        const isTapBeat = beatPhase >= 2;
        if (isTapBeat) {
          leftArmPosX = -0.95;
          rightArmPosX = 0.95;
          leftArmRotZ = -0.5;
          rightArmRotZ = 0.5;
        } else {
          const clap = Math.pow(Math.sin(t * Math.PI * 1.92), 2);
          leftArmPosX = -0.76 + clap * 0.26;
          rightArmPosX = 0.76 - clap * 0.26;
          leftArmRotY = 0.45 + clap * 0.4;
          rightArmRotY = -0.45 - clap * 0.4;
        }
      } else if (currentMood === 'sad') {
        // Expressive heartfelt sad acting: gentle dejected slump, slow head shake, drooping arms, animated teardrop!
        const sigh = Math.sin(t * 1.7);
        targetPosY = -0.02;
        targetScaleY = 0.91 + sigh * 0.025;
        targetScaleX = 1.04 - sigh * 0.015;
        targetScaleZ = 1.03 - sigh * 0.015;

        // Bowed head + gentle slow "aww no..." head shake
        targetRotX = 0.24 + sigh * 0.03;
        targetRotY = Math.sin(t * 2.1) * 0.18;
        targetRotZ = -0.05 + Math.sin(t * 1.2) * 0.035;

        // Both arms hanging low & defeated
        leftArmPosX = -0.78;
        leftArmPosY = 0.58 + sigh * 0.02;
        leftArmPosZ = 0.28;
        leftArmRotZ = 0.65;
        leftArmRotY = 0.28;

        rightArmPosX = 0.78;
        rightArmPosY = 0.58 + sigh * 0.02;
        rightArmPosZ = 0.28;
        rightArmRotZ = -0.65;
        rightArmRotY = -0.28;

        // Animated 3D teardrop welling up and gently sliding down the right cheek
        const tearCycle = (t * 0.62) % 1;
        if (tearCycle < 0.25) {
          const grow = tearCycle / 0.25;
          teardropGroup.position.set(0.25, -0.12, 0.075);
          teardropGroup.scale.setScalar(0.35 + grow * 0.65);
          teardropMat.opacity = 0.92;
        } else {
          const fall = (tearCycle - 0.25) / 0.75;
          teardropGroup.position.set(0.25 + fall * 0.03, -0.12 - fall * 0.25, 0.075);
          teardropGroup.scale.setScalar(1 - fall * 0.35);
          teardropMat.opacity = 0.92 * (1 - fall * 0.85);
        }
      } else if (currentMood === 'run') {
        // Energetic dash across the screen when touched!
        const dir = runDirRef.current !== 0 ? runDirRef.current : -1;
        const stride = Math.sin(t * 18);
        const hop = Math.abs(stride);

        targetPosY = hop * 0.26;
        targetScaleY = 0.94 + hop * 0.1;
        targetScaleX = 1.04 - hop * 0.05;
        targetScaleZ = 1.04 - hop * 0.05;

        // Turn body toward running direction + lean forward enthusiastically
        targetRotY = dir * 0.88;
        targetRotX = 0.24;
        targetRotZ = stride * 0.16;

        // Pumping running arms in alternating phase
        leftArmPosX = -0.86;
        leftArmPosY = 0.88 + stride * 0.12;
        leftArmPosZ = 0.32 + stride * 0.22;
        leftArmRotX = -stride * 0.75;
        leftArmRotZ = -0.25;

        rightArmPosX = 0.86;
        rightArmPosY = 0.88 - stride * 0.12;
        rightArmPosZ = 0.32 - stride * 0.22;
        rightArmRotX = stride * 0.75;
        rightArmRotZ = 0.25;

        // Animate tiny trailing dust puffs behind the running feet
        for (let i = 0; i < dustMeshes.length; i++) {
          const phase = (t * 3.8 + i * 0.33) % 1;
          const puff = dustMeshes[i];
          puff.position.set(
            -dir * (0.45 + phase * 0.95),
            0.12 + phase * 0.28,
            (i - 1) * 0.16
          );
          puff.scale.setScalar(Math.max(0.05, (1 - phase) * 0.95));
        }
      }

      // Cheerful bounce when poked (if not already running)
      if (poke > 0.01 && currentMood !== 'run') {
        targetPosY += Math.sin(poke * Math.PI) * 0.22;
        targetScaleY += poke * 0.1;
        targetScaleX -= poke * 0.06;
        targetRotZ += Math.sin(poke * Math.PI * 2) * 0.14;
      }

      // Smooth exponential damping on body transforms
      const dampSpeed = currentMood === 'run' ? 14 : 9;
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, targetPosY, dampSpeed, delta);
      bodyPivot.position.x = THREE.MathUtils.damp(bodyPivot.position.x, targetPosX, dampSpeed, delta);
      bodyPivot.scale.x = THREE.MathUtils.damp(bodyPivot.scale.x, targetScaleX, 8, delta);
      bodyPivot.scale.y = THREE.MathUtils.damp(bodyPivot.scale.y, targetScaleY, 8, delta);
      bodyPivot.scale.z = THREE.MathUtils.damp(bodyPivot.scale.z, targetScaleZ, 8, delta);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetRotX, 7.5, delta);
      bodyPivot.rotation.y = THREE.MathUtils.damp(bodyPivot.rotation.y, targetRotY, 8.5, delta);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, targetRotZ, 8, delta);

      // Smooth arm damping
      leftArmPivot.position.x = THREE.MathUtils.damp(leftArmPivot.position.x, leftArmPosX, 10, delta);
      leftArmPivot.position.y = THREE.MathUtils.damp(leftArmPivot.position.y, leftArmPosY, 10, delta);
      leftArmPivot.position.z = THREE.MathUtils.damp(leftArmPivot.position.z, leftArmPosZ, 10, delta);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, leftArmRotX, 11, delta);
      leftArmPivot.rotation.z = THREE.MathUtils.damp(leftArmPivot.rotation.z, leftArmRotZ, 11, delta);
      leftArmPivot.rotation.y = THREE.MathUtils.damp(leftArmPivot.rotation.y, leftArmRotY, 11, delta);

      rightArmPivot.position.x = THREE.MathUtils.damp(rightArmPivot.position.x, rightArmPosX, 10, delta);
      rightArmPivot.position.y = THREE.MathUtils.damp(rightArmPivot.position.y, rightArmPosY, 10, delta);
      rightArmPivot.position.z = THREE.MathUtils.damp(rightArmPivot.position.z, rightArmPosZ, 10, delta);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, rightArmRotX, 11, delta);
      rightArmPivot.rotation.z = THREE.MathUtils.damp(rightArmPivot.rotation.z, rightArmRotZ, 11, delta);
      rightArmPivot.rotation.y = THREE.MathUtils.damp(rightArmPivot.rotation.y, rightArmRotY, 11, delta);

      // Subtle eye tracking + natural blinking
      if (openEyesGroup.visible && eyesContainer.visible) {
        blinkTimer -= delta;
        if (blinkTimer <= 0) {
          blinkProgress += delta * 11;
          if (blinkProgress >= Math.PI) {
            blinkProgress = 0;
            blinkTimer = 2.4 + Math.random() * 2.8;
          }
        }
        const blinkScaleY = blinkProgress > 0 ? Math.max(0.08, 1 - Math.sin(blinkProgress)) : 1;
        leftOpenEye.scale.y = blinkScaleY;
        rightOpenEye.scale.y = blinkScaleY;

        // While thinking/curious, glance thoughtfully slightly upward toward the board
        const glanceX =
          currentMood === 'thinking' || currentMood === 'curious'
            ? Math.sin(t * 1.1) * 0.03 + pointerRef.current.x * 0.025
            : pointerRef.current.x * 0.045;
        const glanceY =
          currentMood === 'thinking' || currentMood === 'curious'
            ? 0.035 + pointerRef.current.y * 0.02
            : pointerRef.current.y * 0.032;

        openEyesGroup.position.x = THREE.MathUtils.damp(openEyesGroup.position.x, glanceX, 10, delta);
        openEyesGroup.position.y = THREE.MathUtils.damp(openEyesGroup.position.y, glanceY, 10, delta);
      }

      // Joy accent pulse
      if (joyAccentsGroup.visible) {
        const dashPulse = 0.9 + Math.sin(t * 10) * 0.12;
        joyAccentsGroup.scale.setScalar(dashPulse);
      }

      // Second-order spring physics on the antenna bobble
      const bodyVelY = (bodyPivot.position.y - prevBodyPosY) / Math.max(delta, 0.001);
      const bodyVelRotZ = (bodyPivot.rotation.z - prevBodyRotZ) / Math.max(delta, 0.001);
      prevBodyPosY = bodyPivot.position.y;
      prevBodyRotZ = bodyPivot.rotation.z;

      let baseAntX = 0;
      let baseAntZ = 0;
      if (currentMood === 'sad') {
        // Heavy wilted droop!
        baseAntX = 0.85;
        baseAntZ = 0.42 + Math.sin(t * 1.5) * 0.06;
      } else if (currentMood === 'run') {
        // Streaming backward in the running breeze!
        baseAntX = -0.58;
        baseAntZ = 0.25;
      } else if (isUrgentTimer) {
        baseAntZ = Math.sin(t * 16) * 0.28;
      }

      const targetAntZ = THREE.MathUtils.clamp(-bodyVelRotZ * 0.09 + baseAntZ, -0.65, 0.75);
      const targetAntX = THREE.MathUtils.clamp(-bodyVelY * 0.12 + baseAntX, -0.75, 1.05);

      const stiffness = currentMood === 'sad' ? 65 : 135;
      const damping = currentMood === 'sad' ? 7 : 9.5;
      antVelZ += ((targetAntZ - antAngleZ) * stiffness - antVelZ * damping) * delta;
      antAngleZ += antVelZ * delta;
      antVelX += ((targetAntX - antAngleX) * stiffness - antVelX * damping) * delta;
      antAngleX += antVelX * delta;

      antennaSpringPivot.rotation.z = antAngleZ;
      antennaSpringPivot.rotation.x = antAngleX;

      // Ground contact shadow
      const shadowScale = (1 - bodyPivot.position.y * 0.35) * (0.85 + bodyPivot.scale.x * 0.15);
      shadowPlane.scale.setScalar(THREE.MathUtils.clamp(shadowScale, 0.55, 1.3));
      shadowMat.opacity = THREE.MathUtils.clamp(0.85 - bodyPivot.position.y * 0.65, 0.3, 0.9);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      rendererRef.current = null;
      cameraRef.current = null;
      shadowTex.dispose();
      timerTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    pokeImpulseRef.current = 1;
    onClick?.(e);
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      style={{ width, height }}
      className={`relative select-none cursor-pointer ${className}`}
      role="button"
      aria-label="Interactive 3D Mascot"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pokeImpulseRef.current = 1;
        }
      }}
    />
  );
};

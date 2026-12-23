import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface Dice3DProps {
  value: number | null;
  rollTrigger: number;
  variant: 'you' | 'ai';
  size?: number;
  interactive?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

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

// Local coordinates (u, v) in [-0.42, 0.42] on a die face
const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [[-0.38, -0.38], [0.38, 0.38]],
  3: [[-0.38, -0.38], [0, 0], [0.38, 0.38]],
  4: [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]],
  5: [[-0.38, -0.38], [0.38, -0.38], [0, 0], [-0.38, 0.38], [0.38, 0.38]],
  6: [[-0.38, -0.4], [0.38, -0.4], [-0.38, 0], [0.38, 0], [-0.38, 0.4], [0.38, 0.4]],
};

// Target Euler rotations bringing face N to +Z (camera)
function getFaceTargetQuaternion(face: number): THREE.Quaternion {
  const e = new THREE.Euler(0, 0, 0, 'XYZ');
  switch (face) {
    case 1:
      e.set(0, 0, 0);
      break;
    case 2:
      e.set(Math.PI / 2, 0, 0);
      break;
    case 3:
      e.set(0, -Math.PI / 2, 0);
      break;
    case 4:
      e.set(0, Math.PI / 2, 0);
      break;
    case 5:
      e.set(-Math.PI / 2, 0, 0);
      break;
    case 6:
      e.set(0, Math.PI, 0);
      break;
    default:
      e.set(0.35, 0.45, 0);
  }
  return new THREE.Quaternion().setFromEuler(e);
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
    grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rollTrigger,
  variant,
  size = 104,
  interactive = false,
  onClick,
  ariaLabel,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const animRef = useRef<{
    triggerRoll: (targetFace: number | null) => void;
    snapFace: (targetFace: number | null) => void;
  } | null>(null);

  const prevRollRef = useRef<number>(rollTrigger);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = `${size}px`;
    renderer.domElement.style.height = `${size}px`;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 25);
    camera.position.set(0, 0.55, 4.75);
    camera.lookAt(0, -0.08, 0);

    // Lighting rig
    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(3.2, 4.8, 4.2);
    const rimLight = new THREE.DirectionalLight(variant === 'you' ? 0xfecdd3 : 0xbae6fd, 0.9);
    rimLight.position.set(-3.5, 1.5, -2.5);
    scene.add(ambient, keyLight, rimLight);

    // Soft grounded shadow
    const shadowTex = makeShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.35, 2.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.06, 0);
    scene.add(shadowMesh);

    // Resting tilt group so 3D edges/bevels always read cleanly
    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.set(0.2, -0.22, 0);
    scene.add(tiltGroup);

    const dieGroup = new THREE.Group();
    tiltGroup.add(dieGroup);

    // 1. Beveled rounded die body (ivory cream or cool ice tint, never flat white)
    const bodyGeo = new RoundedBoxGeometry(1.52, 1.52, 1.52, 5, 0.22);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: variant === 'you' ? 0xfcf3e8 : 0xeaf4fc,
      roughness: 0.28,
      metalness: 0.05,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    dieGroup.add(bodyMesh);

    // 2. Subtle colored edge band / accent corner trim or inner recessed pip wells
    const pipMat = new THREE.MeshStandardMaterial({
      color: variant === 'you' ? 0xbe123c : 0x0369a1,
      roughness: 0.16,
      metalness: 0.18,
    });
    const pipGoldMat = new THREE.MeshStandardMaterial({
      color: variant === 'you' ? 0xe11d48 : 0x0284c7,
      roughness: 0.15,
      metalness: 0.22,
    });
    const pipGeo = new THREE.SphereGeometry(0.132, 18, 12);
    const pip1Geo = new THREE.SphereGeometry(0.175, 20, 14);

    // Helper to populate pips on a face
    const half = 0.76;
    const addFacePips = (
      faceNum: number,
      normal: [number, number, number],
      uAxis: [number, number, number],
      vAxis: [number, number, number]
    ) => {
      const coords = PIP_LAYOUTS[faceNum];
      const lookQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(...normal)
      );
      coords.forEach(([u, v]) => {
        const mesh = new THREE.Mesh(
          faceNum === 1 ? pip1Geo : pipGeo,
          faceNum === 1 ? pipGoldMat : pipMat
        );
        mesh.position.set(
          normal[0] * half + u * uAxis[0] + v * vAxis[0],
          normal[1] * half + u * uAxis[1] + v * vAxis[1],
          normal[2] * half + u * uAxis[2] + v * vAxis[2]
        );
        mesh.quaternion.copy(lookQuat);
        mesh.scale.set(1, 1, 0.36);
        dieGroup.add(mesh);
      });
    };

    // Standard opposite-7 faces
    addFacePips(1, [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    addFacePips(6, [0, 0, -1], [-1, 0, 0], [0, 1, 0]);
    addFacePips(2, [0, 1, 0], [1, 0, 0], [0, 0, -1]);
    addFacePips(5, [0, -1, 0], [1, 0, 0], [0, 0, 1]);
    addFacePips(3, [1, 0, 0], [0, 0, -1], [0, 1, 0]);
    addFacePips(4, [-1, 0, 0], [0, 0, 1], [0, 1, 0]);

    // Animation state
    let rafId = 0;
    let isRolling = false;
    let rollStart = 0;
    const rollDuration = 680;
    let targetQuat = getFaceTargetQuaternion(value ?? 1);
    let spinExtraX = 0;
    let spinExtraY = 0;
    let idlePhase = variant === 'you' ? 0 : 1.7;

    if (value) {
      dieGroup.quaternion.copy(targetQuat);
    } else {
      dieGroup.rotation.set(0.45, 0.65, 0.15);
    }

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        rafId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          rafId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          rafId = window.setTimeout(cb, 80);
        }
      };
      rafId = window.setTimeout(poll, 6);
    };

    const drawFrame = () => {
      renderer.render(scene, camera);
    };

    const loop = (now: number) => {
      if (isRolling) {
        const elapsed = now - rollStart;
        const t = Math.min(1, elapsed / rollDuration);
        const eased = 1 - Math.pow(1 - t, 3);

        // Bouncy vertical hop
        const hop = Math.sin(t * Math.PI) * 0.52;
        dieGroup.position.y = hop;
        const sScale = 1 - hop * 0.35;
        shadowMesh.scale.set(sScale, sScale, 1);

        // Multi-axis spin decaying smoothly into targetQuat
        const remAngle = 1 - eased;
        const spinQuat = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(spinExtraX * remAngle, spinExtraY * remAngle, 0.5 * Math.PI * remAngle)
        );
        dieGroup.quaternion.copy(targetQuat).multiply(spinQuat);

        drawFrame();

        if (t >= 1) {
          isRolling = false;
          dieGroup.position.y = 0;
          shadowMesh.scale.set(1, 1, 1);
          dieGroup.quaternion.copy(targetQuat);
          drawFrame();
          return;
        }
      } else if (!value) {
        // Gentle idle showcase rotation before first roll
        idlePhase += isSoftwareGl ? 0.08 : 0.014;
        dieGroup.rotation.y = idlePhase;
        dieGroup.rotation.x = 0.32 + Math.sin(idlePhase * 0.8) * 0.14;
        drawFrame();
      } else {
        drawFrame();
        return;
      }

      if (isSoftwareGl) {
        afterDraw(() => {
          rafId = requestAnimationFrame(loop);
        });
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    animRef.current = {
      triggerRoll: (face) => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          window.clearTimeout(rafId);
        }
        targetQuat = getFaceTargetQuaternion(face ?? 1);
        spinExtraX = Math.PI * (4 + Math.floor(Math.random() * 2) * 2);
        spinExtraY = Math.PI * (4 + Math.floor(Math.random() * 2) * 2);
        isRolling = true;
        rollStart = performance.now();
        rafId = requestAnimationFrame(loop);
      },
      snapFace: (face) => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          window.clearTimeout(rafId);
        }
        isRolling = false;
        dieGroup.position.y = 0;
        shadowMesh.scale.set(1, 1, 1);
        if (face) {
          targetQuat = getFaceTargetQuaternion(face);
          dieGroup.quaternion.copy(targetQuat);
          drawFrame();
        } else {
          rafId = requestAnimationFrame(loop);
        }
      },
    };

    // Start initial draw / idle spin
    if (value) {
      drawFrame();
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        window.clearTimeout(rafId);
      }
      animRef.current = null;
      bodyGeo.dispose();
      bodyMat.dispose();
      pipGeo.dispose();
      pip1Geo.dispose();
      pipMat.dispose();
      pipGoldMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, size]);

  // React to rollTrigger or value resets
  useEffect(() => {
    if (!animRef.current) return;
    if (rollTrigger !== prevRollRef.current && rollTrigger > 0) {
      prevRollRef.current = rollTrigger;
      animRef.current.triggerRoll(value);
    } else {
      animRef.current.snapFace(value);
    }
  }, [value, rollTrigger]);

  return (
    <div
      ref={mountRef}
      onClick={interactive ? onClick : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      aria-label={ariaLabel}
      style={{ width: size, height: size }}
      className={`shrink-0 select-none ${interactive ? 'cursor-pointer' : ''}`}
    />
  );
};

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type Object3DKind = 'notebook' | 'newspaper' | 'blackboard' | 'ludo';

interface Object3DShowcaseProps {
  kind: Object3DKind;
  lengthCm: number;
  breadthCm: number;
  gridCols: number;
  gridRows: number;
  showGrid: boolean;
  showPerimeter: boolean;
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

function makeSurfaceTexture(kind: Object3DKind): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = kind === 'ludo' ? 1024 : 768;
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (kind === 'notebook') {
      // Rich indigo hardcover notebook with cream label & spine band
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1E40AF');
      grad.addColorStop(1, '#1D4ED8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Left binding spine strip
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 74, h);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(74, 0, 12, h);

      // Cream front nameplate
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.roundRect(w * 0.24, h * 0.24, w * 0.56, h * 0.34, 24);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();

      ctx.fillStyle = '#1E3A8A';
      ctx.font = 'bold 54px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MATHS', w * 0.52, h * 0.39);
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 34px Inter, system-ui, sans-serif';
      ctx.fillText('NOTEBOOK', w * 0.52, h * 0.49);

      // Ruled lines on nameplate bottom
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.28, h * 0.72);
      ctx.lineTo(w * 0.76, h * 0.72);
      ctx.stroke();
    } else if (kind === 'newspaper') {
      // Warm beige newsprint (no pure white!)
      ctx.fillStyle = '#E8DEC8';
      ctx.fillRect(0, 0, w, h);

      // Center fold shadow
      const foldGrad = ctx.createLinearGradient(w * 0.48, 0, w * 0.52, 0);
      foldGrad.addColorStop(0, 'rgba(120,100,70,0)');
      foldGrad.addColorStop(0.5, 'rgba(90,72,45,0.25)');
      foldGrad.addColorStop(1, 'rgba(120,100,70,0)');
      ctx.fillStyle = foldGrad;
      ctx.fillRect(w * 0.47, 0, w * 0.06, h);

      // Masthead bar
      ctx.fillStyle = '#334155';
      ctx.fillRect(48, 42, w - 96, 86);
      ctx.fillStyle = '#FDE68A';
      ctx.font = 'bold 46px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE DAILY TIMES', w / 2, 100);

      // Story headline & columns on left & right pages
      ctx.fillStyle = '#475569';
      ctx.fillRect(48, 152, w * 0.41, 24);
      ctx.fillRect(w * 0.53, 152, w * 0.42, 24);

      // Photo blocks
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(48, 200, w * 0.24, 175);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(w * 0.53, 200, w * 0.42, 140);

      // Printed text lines
      ctx.fillStyle = '#64748B';
      for (let row = 0; row < 8; row++) {
        const y = 408 + row * 38;
        ctx.fillRect(48, y, w * 0.4, 14);
        ctx.fillRect(w * 0.53, y - 34, w * 0.42, 14);
      }
      ctx.fillRect(w * 0.31, 204, w * 0.17, 14);
      for (let r = 1; r < 5; r++) {
        ctx.fillRect(w * 0.31, 204 + r * 38, w * 0.17, 14);
      }
    } else if (kind === 'blackboard') {
      // Deep chalkboard green slate (no pure white!)
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 60, w * 0.5, h * 0.5, w * 0.7);
      grad.addColorStop(0, '#0F5132');
      grad.addColorStop(1, '#064E3B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft chalk dust accents & math geometry sketch
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(110, 140, 220, 140);
      ctx.beginPath();
      ctx.moveTo(640, 290);
      ctx.lineTo(840, 290);
      ctx.lineTo(740, 130);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
      ctx.font = 'bold 44px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Area = L × B', w * 0.5, h * 0.68);
    } else {
      // Authentic colorful Ludo Board on warm cream-tan wood (#F3E5AB)
      ctx.fillStyle = '#F3E5AB';
      ctx.fillRect(0, 0, w, h);

      const cell = w / 15;
      // 4 colored yards (6×6 each)
      const yards = [
        { x: 0, y: 0, color: '#DC2626', light: '#FCA5A5' },
        { x: 9 * cell, y: 0, color: '#16A34A', light: '#86EFAC' },
        { x: 0, y: 9 * cell, color: '#2563EB', light: '#93C5FD' },
        { x: 9 * cell, y: 9 * cell, color: '#EAB308', light: '#FDE047' },
      ];
      for (const yd of yards) {
        ctx.fillStyle = yd.color;
        ctx.fillRect(yd.x, yd.y, 6 * cell, 6 * cell);
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(yd.x + cell, yd.y + cell, 4 * cell, 4 * cell);
        ctx.fillStyle = yd.color;
        for (const [cx, cy] of [
          [2, 2],
          [4, 2],
          [2, 4],
          [4, 4],
        ]) {
          ctx.beginPath();
          ctx.arc(yd.x + cx * cell, yd.y + cy * cell, cell * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Colored home lanes
      ctx.fillStyle = '#16A34A';
      for (let r = 1; r <= 5; r++) ctx.fillRect(7 * cell, r * cell, cell, cell);
      ctx.fillRect(8 * cell, 1 * cell, cell, cell);

      ctx.fillStyle = '#2563EB';
      for (let r = 9; r <= 13; r++) ctx.fillRect(7 * cell, r * cell, cell, cell);
      ctx.fillRect(6 * cell, 13 * cell, cell, cell);

      ctx.fillStyle = '#DC2626';
      for (let c = 1; c <= 5; c++) ctx.fillRect(c * cell, 7 * cell, cell, cell);
      ctx.fillRect(1 * cell, 6 * cell, cell, cell);

      ctx.fillStyle = '#EAB308';
      for (let c = 9; c <= 13; c++) ctx.fillRect(c * cell, 7 * cell, cell, cell);
      ctx.fillRect(13 * cell, 8 * cell, cell, cell);

      // Grid track lines
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.2;
      for (let i = 0; i <= 15; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(w, i * cell);
        ctx.stroke();
      }

      // Center 4 home triangles
      const m = 6 * cell;
      const s = 3 * cell;
      const cx = 7.5 * cell;
      const cy = 7.5 * cell;
      const tris: Array<{ pts: [number, number][]; col: string }> = [
        { pts: [[m, m], [m + s, m], [cx, cy]], col: '#16A34A' },
        { pts: [[m + s, m], [m + s, m + s], [cx, cy]], col: '#EAB308' },
        { pts: [[m, m + s], [m + s, m + s], [cx, cy]], col: '#2563EB' },
        { pts: [[m, m], [m, m + s], [cx, cy]], col: '#DC2626' },
      ];
      for (const tr of tris) {
        ctx.fillStyle = tr.col;
        ctx.beginPath();
        ctx.moveTo(tr.pts[0][0], tr.pts[0][1]);
        ctx.lineTo(tr.pts[1][0], tr.pts[1][1]);
        ctx.lineTo(tr.pts[2][0], tr.pts[2][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGridOverlayTexture(cols: number, rows: number, lightInk: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * rows) / cols);
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = lightInk ? 'rgba(14, 165, 233, 0.16)' : 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = lightInk ? 'rgba(254, 240, 138, 0.85)' : 'rgba(2, 132, 199, 0.78)';
    ctx.lineWidth = cols > 30 ? 2 : 2.6;

    const cw = w / cols;
    const ch = h / rows;
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(c * cw);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      const y = Math.round(r * ch);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDimensionMesh(text: string, color: string): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 74;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FEFCE8';
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 58, 16);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 38);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1.75, 0.5);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export const Object3DShowcase: React.FC<Object3DShowcaseProps> = ({
  kind,
  lengthCm,
  breadthCm,
  gridCols,
  gridRows,
  showGrid,
  showPerimeter,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rebuildRef = useRef<
    ((
      k: Object3DKind,
      lCm: number,
      bCm: number,
      gCols: number,
      gRows: number,
      gridOn: boolean,
      perimOn: boolean
    ) => void) | null
  >(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSw ? 1.25 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 5.4, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.08;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = 0.08;
    controls.target.set(0, 0, 0.1);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xfef9c3, 0x94a3b8, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const disposeGroup = (group: THREE.Group) => {
      while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
              m.dispose();
            }
          }
        });
      }
    };

    let rafPending = 0;
    const requestRender = () => {
      if (rafPending) return;
      rafPending = window.requestAnimationFrame(() => {
        rafPending = 0;
        if (controls.enableDamping) controls.update();
        renderer.render(scene, camera);
      });
    };

    const buildObject = (
      k: Object3DKind,
      lCm: number,
      bCm: number,
      gCols: number,
      gRows: number,
      gridOn: boolean,
      perimOn: boolean
    ) => {
      disposeGroup(worldGroup);

      // Proportional 3D world dimensions (~4.8 max width)
      const aspect = bCm / lCm;
      const w3d = k === 'ludo' ? 3.5 : 4.5;
      const d3d = w3d * aspect;
      const thickness = k === 'notebook' ? 0.28 : k === 'newspaper' ? 0.09 : k === 'blackboard' ? 0.16 : 0.18;

      const surfaceTex = makeSurfaceTexture(k);
      const topMat = new THREE.MeshStandardMaterial({
        map: surfaceTex,
        roughness: k === 'blackboard' ? 0.85 : 0.52,
        metalness: 0.04,
      });

      const sideColor =
        k === 'notebook'
          ? 0xf5e6c8 // cream page edges
          : k === 'newspaper'
          ? 0xd6c7ad
          : k === 'blackboard'
          ? 0x78350f
          : 0xb45309;
      const sideMat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.68 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(w3d, thickness, d3d), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      body.position.y = 0;
      worldGroup.add(body);

      // Wooden frame + chalk tray for Blackboard or wooden edge for Ludo
      if (k === 'blackboard') {
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 });
        const rimT = 0.16;
        const rimH = thickness + 0.08;
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(w3d + rimT * 2, rimH, rimT), frameMat);
        topRail.position.set(0, 0.02, -d3d / 2 - rimT / 2);
        const botRail = new THREE.Mesh(new THREE.BoxGeometry(w3d + rimT * 2, rimH, rimT * 1.4), frameMat);
        botRail.position.set(0, 0.03, d3d / 2 + rimT * 0.7);
        const leftRail = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d3d), frameMat);
        leftRail.position.set(-w3d / 2 - rimT / 2, 0.02, 0);
        const rightRail = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d3d), frameMat);
        rightRail.position.set(w3d / 2 + rimT / 2, 0.02, 0);

        // Duster + chalk sticks on bottom rail
        const duster = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.1, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
        );
        duster.position.set(-1.1, rimH / 2 + 0.05, d3d / 2 + rimT * 0.7);
        const chalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 })
        );
        chalk.rotation.z = Math.PI / 2;
        chalk.position.set(-0.55, rimH / 2 + 0.035, d3d / 2 + rimT * 0.7);
        worldGroup.add(topRail, botRail, leftRail, rightRail, duster, chalk);
      } else if (k === 'ludo') {
        const rimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 });
        const rimT = 0.11;
        const rimH = thickness + 0.05;
        const rN = new THREE.Mesh(new THREE.BoxGeometry(w3d + rimT * 2, rimH, rimT), rimMat);
        rN.position.set(0, 0.01, -d3d / 2 - rimT / 2);
        const rS = new THREE.Mesh(new THREE.BoxGeometry(w3d + rimT * 2, rimH, rimT), rimMat);
        rS.position.set(0, 0.01, d3d / 2 + rimT / 2);
        const rW = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d3d), rimMat);
        rW.position.set(-w3d / 2 - rimT / 2, 0.01, 0);
        const rE = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d3d), rimMat);
        rE.position.set(w3d / 2 + rimT / 2, 0.01, 0);
        worldGroup.add(rN, rS, rW, rE);
      }

      // Optional Exact Unit Grid Overlay directly on top surface (DEFAULT HIDDEN!)
      if (gridOn) {
        const gridTex = makeGridOverlayTexture(
          gCols,
          gRows,
          k === 'notebook' || k === 'blackboard'
        );
        const gridPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(w3d, d3d),
          new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, depthWrite: false })
        );
        gridPlane.rotation.x = -Math.PI / 2;
        gridPlane.position.y = thickness / 2 + 0.012;
        worldGroup.add(gridPlane);
      }

      // Highlighted glowing amber/orange Perimeter strip on Step 1
      if (perimOn) {
        const pMat = new THREE.MeshStandardMaterial({
          color: 0xea580c,
          emissive: 0xc2410c,
          emissiveIntensity: 0.4,
          roughness: 0.3,
        });
        const stripW = 0.09;
        const yP = thickness / 2 + 0.03;
        const pad = k === 'blackboard' || k === 'ludo' ? 0.14 : 0.04;
        const pN = new THREE.Mesh(new THREE.BoxGeometry(w3d + pad * 2, 0.06, stripW), pMat);
        pN.position.set(0, yP, -d3d / 2 - pad);
        const pS = new THREE.Mesh(new THREE.BoxGeometry(w3d + pad * 2, 0.06, stripW), pMat);
        pS.position.set(0, yP, d3d / 2 + pad);
        const pW = new THREE.Mesh(new THREE.BoxGeometry(stripW, 0.06, d3d + pad * 2), pMat);
        pW.position.set(-w3d / 2 - pad, yP, 0);
        const pE = new THREE.Mesh(new THREE.BoxGeometry(stripW, 0.06, d3d + pad * 2), pMat);
        pE.position.set(w3d / 2 + pad, yP, 0);
        worldGroup.add(pN, pS, pW, pE);
      }

      // Clean 3D dimension labels (Length front, Breadth right)
      const padDim = k === 'blackboard' || k === 'ludo' ? 0.52 : 0.42;
      const lenLbl = makeDimensionMesh(`${lCm} cm`, '#0369A1');
      lenLbl.position.set(0, 0.02, d3d / 2 + padDim);
      const brLbl = makeDimensionMesh(`${bCm} cm`, '#B45309');
      brLbl.position.set(w3d / 2 + padDim, 0.02, 0);
      brLbl.rotation.z = Math.PI / 2;
      worldGroup.add(lenLbl, brLbl);

      requestRender();
    };

    rebuildRef.current = buildObject;
    buildObject(kind, lengthCm, breadthCm, gridCols, gridRows, showGrid, showPerimeter);

    const handleResize = () => {
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    };

    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    controls.addEventListener('change', requestRender);

    return () => {
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      if (rafPending) window.cancelAnimationFrame(rafPending);
      disposeGroup(worldGroup);
      controls.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.(kind, lengthCm, breadthCm, gridCols, gridRows, showGrid, showPerimeter);
  }, [kind, lengthCm, breadthCm, gridCols, gridRows, showGrid, showPerimeter]);

  return (
    <div
      ref={hostRef}
      className="w-full h-full min-h-[290px] max-h-[365px] cursor-grab active:cursor-grabbing"
    />
  );
};

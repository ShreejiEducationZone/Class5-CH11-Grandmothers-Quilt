import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Armchair, CheckCircle2, Eye, Minus, Plus } from 'lucide-react';
import { useMascot } from '../../context/MascotContext';
import { useAppContext } from '../../context/AppContext';
import { useDoubleTapHandler } from '../../hooks/useTapNavigation';
import {
  BottomActionDock,
  LessonStage,
  LessonTopBar,
  OpenIntroCanvas,
  QuestionHeader,
  SlideMeta,
  StepDots,
} from './QuiltSceneShared';

const SLIDES: SlideMeta[] = [
  { id: 1, label: 'Intro' },
  { id: 2, label: 'Q1 · Classroom' },
];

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

function makeFloorLabelMesh(text: string, color: string): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(12, 10, 232, 60, 18);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 41);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2.15, 0.67);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function buildAreaChoices(l: number, b: number): number[] {
  const trueArea = l * b;
  const set = new Set<number>([trueArea]);
  for (const cand of [2 * (l + b), trueArea - l, trueArea + b, trueArea + 4, trueArea - 4, trueArea + 6]) {
    if (set.size >= 3) break;
    if (cand > 0 && cand !== trueArea) set.add(cand);
  }
  return Array.from(set).sort((a, bVal) => a - bVal);
}

function buildPerimChoices(l: number, b: number): number[] {
  const truePerim = 2 * (l + b);
  const set = new Set<number>([truePerim]);
  for (const cand of [l + b, l * b, truePerim + 4, truePerim - 4, truePerim + 2, truePerim + 6]) {
    if (set.size >= 3) break;
    if (cand > 0 && cand !== truePerim) set.add(cand);
  }
  return Array.from(set).sort((a, bVal) => a - bVal);
}

interface ClassroomViewportProps {
  lengthM: number;
  breadthM: number;
  showPerimeter: boolean;
  showDesks: boolean;
  topView: boolean;
}

const ClassroomViewport3D: React.FC<ClassroomViewportProps> = ({
  lengthM,
  breadthM,
  showPerimeter,
  showDesks,
  topView,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rebuildRef = useRef<
    ((l: number, b: number, perim: boolean, desks: boolean) => void) | null
  >(null);
  const cameraMoveRef = useRef<((isTop: boolean, l: number, b: number) => void) | null>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSw ? 1.25 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe0f2fe);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(10.5, 9.2, 11.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.02;
    controls.target.set(0, 0.2, 0);

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xfde68a, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(8, 14, 9);
    if (!isSw) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const disposeGroupChildren = (group: THREE.Group) => {
      while (group.children.length > 0) {
        const obj = group.children[0];
        group.remove(obj);
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
              if ('map' in m && m.map instanceof THREE.Texture) {
                m.map.dispose();
              }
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

    cameraMoveRef.current = (isTop: boolean, l: number, b: number) => {
      if (isTop) {
        const dist = Math.max(13, Math.max(l, b) * 1.62);
        camera.position.set(0, dist, 0.45);
        controls.target.set(0, 0, 0.2);
      } else {
        camera.position.set(l * 1.05 + 3.4, 9.4, b * 1.15 + 4.4);
        controls.target.set(0, 0.35, 0);
      }
      controls.update();
      requestRender();
    };

    const buildClassroom = (l: number, b: number, perim: boolean, desks: boolean) => {
      disposeGroupChildren(worldGroup);

      // Plinth base
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(l + 0.46, 0.24, b + 0.46),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72, metalness: 0.04 })
      );
      plinth.position.y = -0.14;
      plinth.receiveShadow = true;
      worldGroup.add(plinth);

      // 1 m × 1 m tiled floor
      const tileGeo = new THREE.BoxGeometry(0.94, 0.06, 0.94);
      const matLight = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.42, metalness: 0.05 });
      const matWarm = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.46, metalness: 0.05 });

      for (let iz = 0; iz < b; iz++) {
        for (let ix = 0; ix < l; ix++) {
          const tile = new THREE.Mesh(
            tileGeo,
            (ix + iz) % 2 === 0 ? matLight.clone() : matWarm.clone()
          );
          tile.position.set(ix - l / 2 + 0.5, 0.01, iz - b / 2 + 0.5);
          tile.receiveShadow = true;
          worldGroup.add(tile);
        }
      }
      matLight.dispose();
      matWarm.dispose();

      // Highlighted Perimeter strip + meter markers on Step 1
      if (perim) {
        const stripMat = new THREE.MeshStandardMaterial({
          color: 0xea580c,
          roughness: 0.35,
          emissive: 0x9a3412,
          emissiveIntensity: 0.28,
        });
        const topBottomGeo = new THREE.BoxGeometry(l + 0.16, 0.1, 0.14);
        const leftRightGeo = new THREE.BoxGeometry(0.14, 0.1, b + 0.16);

        const north = new THREE.Mesh(topBottomGeo, stripMat);
        north.position.set(0, 0.07, -b / 2 - 0.02);
        const south = new THREE.Mesh(topBottomGeo.clone(), stripMat.clone());
        south.position.set(0, 0.07, b / 2 + 0.02);
        const west = new THREE.Mesh(leftRightGeo, stripMat.clone());
        west.position.set(-l / 2 - 0.02, 0.07, 0);
        const east = new THREE.Mesh(leftRightGeo.clone(), stripMat.clone());
        east.position.set(l / 2 + 0.02, 0.07, 0);
        worldGroup.add(north, south, west, east);

        // Per-meter dot markers around all 4 edges
        const dotGeo = new THREE.SphereGeometry(0.1, 10, 10);
        const dotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
        for (let ix = 0; ix < l; ix++) {
          const x = ix - l / 2 + 0.5;
          const dN = new THREE.Mesh(dotGeo, dotMat.clone());
          dN.position.set(x, 0.14, -b / 2 - 0.02);
          const dS = new THREE.Mesh(dotGeo, dotMat.clone());
          dS.position.set(x, 0.14, b / 2 + 0.02);
          worldGroup.add(dN, dS);
        }
        for (let iz = 0; iz < b; iz++) {
          const z = iz - b / 2 + 0.5;
          const dW = new THREE.Mesh(dotGeo, dotMat.clone());
          dW.position.set(-l / 2 - 0.02, 0.14, z);
          const dE = new THREE.Mesh(dotGeo, dotMat.clone());
          dE.position.set(l / 2 + 0.02, 0.14, z);
          worldGroup.add(dW, dE);
        }
        dotGeo.dispose();
        dotMat.dispose();
      }

      // Back & left classroom walls + chalkboard + window
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(l + 0.3, 2.35, 0.16), wallMat);
      backWall.position.set(0, 1.175, -b / 2 - 0.14);
      backWall.receiveShadow = true;

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, b + 0.3), wallMat.clone());
      leftWall.position.set(-l / 2 - 0.14, 1.175, 0);
      leftWall.receiveShadow = true;
      worldGroup.add(backWall, leftWall);

      const boardFrame = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(3.4, l * 0.62), 1.25, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
      );
      boardFrame.position.set(0, 1.36, -b / 2 - 0.03);
      const boardFace = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(3.15, l * 0.57), 1.05, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.9 })
      );
      boardFace.position.set(0, 1.36, -b / 2 + 0.01);
      worldGroup.add(boardFrame, boardFace);

      const winFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.0, Math.min(2.2, b * 0.45)),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.25,
          roughness: 0.2,
        })
      );
      winFrame.position.set(-l / 2 - 0.04, 1.42, 0);
      worldGroup.add(winFrame);

      // 3D Floor Dimension Labels (Length front, Breadth right)
      const lengthLabel = makeFloorLabelMesh(`Length: ${l} m`, '#0369a1');
      lengthLabel.position.set(0, 0.03, b / 2 + 0.78);
      const breadthLabel = makeFloorLabelMesh(`Breadth: ${b} m`, '#b45309');
      breadthLabel.position.set(l / 2 + 0.78, 0.03, 0);
      breadthLabel.rotation.z = Math.PI / 2;
      worldGroup.add(lengthLabel, breadthLabel);

      if (desks) {
        const deskCols = Math.max(2, Math.floor((l - 1.2) / 2.1));
        const deskRows = Math.max(1, Math.floor((b - 1.4) / 1.9));
        const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
        const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });
        const bookMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });

        for (let r = 0; r < deskRows; r++) {
          for (let c = 0; c < deskCols; c++) {
            const deskGroup = new THREE.Group();
            const dx = (c - (deskCols - 1) / 2) * 1.9;
            const dz = (r - (deskRows - 1) / 2) * 1.75 + 0.35;
            deskGroup.position.set(dx, 0.04, dz);

            const top = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.6), woodMat.clone());
            top.position.y = 0.66;
            top.castShadow = true;
            deskGroup.add(top);

            for (const [lx, lz] of [
              [-0.44, -0.23],
              [0.44, -0.23],
              [-0.44, 0.23],
              [0.44, 0.23],
            ]) {
              const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.06), legMat.clone());
              leg.position.set(lx, 0.32, lz);
              deskGroup.add(leg);
            }

            const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), bookMat.clone());
            book.position.set(-0.14, 0.715, 0.02);
            deskGroup.add(book);

            worldGroup.add(deskGroup);
          }
        }
        woodMat.dispose();
        legMat.dispose();
        bookMat.dispose();
      }

      requestRender();
    };

    rebuildRef.current = buildClassroom;
    buildClassroom(lengthM, breadthM, showPerimeter, showDesks);

    const handleResize = () => {
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 260;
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
      disposeGroupChildren(worldGroup);
      controls.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.(lengthM, breadthM, showPerimeter, showDesks);
  }, [lengthM, breadthM, showPerimeter, showDesks]);

  useEffect(() => {
    cameraMoveRef.current?.(topView, lengthM, breadthM);
  }, [topView, lengthM, breadthM]);

  return (
    <div
      ref={hostRef}
      className="w-full h-full min-h-[250px] max-h-[340px] rounded-2xl overflow-hidden border border-sky-200 cursor-grab active:cursor-grabbing"
    />
  );
};

export const Page13: React.FC = () => {
  const { setMascotVisible, stopTimer } = useMascot();
  const { revealAnswers, setRevealAnswers, markCompleted, nextTopic, prevTopic } = useAppContext();

  const [slide, setSlide] = useState<number>(1);
  const [visitedSlides, setVisitedSlides] = useState<number[]>([1]);
  const [roomStep, setRoomStep] = useState<number>(0); // 0: Area, 1: Perimeter

  // Teacher & student can measure/set Length and Breadth of their classroom!
  const [lengthM, setLengthM] = useState<number>(8);
  const [breadthM, setBreadthM] = useState<number>(6);
  const [showDesks, setShowDesks] = useState<boolean>(false);
  const [topView, setTopView] = useState<boolean>(false);

  const [areaPicked, setAreaPicked] = useState<number | null>(null);
  const [perimPicked, setPerimPicked] = useState<number | null>(null);

  const [wrongMsg, setWrongMsg] = useState('');
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const [showClue, setShowClue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const trueArea = lengthM * breadthM;
  const truePerim = 2 * (lengthM + breadthM);
  const areaChoices = useMemo(() => buildAreaChoices(lengthM, breadthM), [lengthM, breadthM]);
  const perimChoices = useMemo(() => buildPerimChoices(lengthM, breadthM), [lengthM, breadthM]);

  const areaDone = areaPicked === trueArea;
  const perimDone = perimPicked === truePerim;
  const allDone = areaDone && perimDone;

  const triggerVibrate = useCallback((key: string, msg: string) => {
    setWrongMsg(msg);
    setShakeKey(null);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    window.requestAnimationFrame(() => {
      setShakeKey(key);
      shakeTimerRef.current = window.setTimeout(() => setShakeKey(null), 420);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMascotVisible(false);
    stopTimer();
    return () => {
      stopTimer();
      setMascotVisible(true);
    };
  }, [setMascotVisible, stopTimer]);

  useEffect(() => {
    if (allDone) markCompleted('page-13');
  }, [allDone, markCompleted]);

  useEffect(() => {
    if (!revealAnswers || slide === 1) return;
    setShowClue(false);
    setShowAnswer(true);
    setAreaPicked(trueArea);
    setPerimPicked(truePerim);
    setWrongMsg('');
  }, [revealAnswers, slide, trueArea, truePerim]);

  const goToSlide = useCallback((id: number) => {
    setSlide(id);
    setVisitedSlides((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
  }, []);

  const handleReset = () => {
    setShowClue(false);
    setShowAnswer(false);
    setWrongMsg('');
    setShakeKey(null);
    setRevealAnswers(false);
    setRoomStep(0);
    setLengthM(8);
    setBreadthM(6);
    setShowDesks(false);
    setTopView(false);
    setAreaPicked(null);
    setPerimPicked(null);
    if (slide === 1) setVisitedSlides([1]);
  };

  const handleNext = () => {
    if (slide === 1) {
      goToSlide(2);
    } else if (roomStep === 0) {
      setRoomStep(1);
      setWrongMsg('');
    } else {
      markCompleted('page-13');
      nextTopic();
    }
  };

  const handlePrev = () => {
    if (slide === 2 && roomStep > 0) {
      setRoomStep(0);
      setWrongMsg('');
    } else if (slide > 1) {
      goToSlide(1);
    } else {
      prevTopic();
    }
  };

  const handleRootTap = useDoubleTapHandler(handleNext, handlePrev);

  const changeDimension = (dim: 'L' | 'B', delta: number) => {
    setWrongMsg('');
    setAreaPicked(null);
    setPerimPicked(null);
    if (dim === 'L') {
      setLengthM((v) => Math.max(4, Math.min(12, v + delta)));
    } else {
      setBreadthM((v) => Math.max(3, Math.min(9, v + delta)));
    }
  };

  return (
    <LessonStage onTap={handleRootTap}>
      <LessonTopBar
        sectionLabel="Let Us Do"
        partLabel={slide === 1 ? 'Intro' : 'Q1'}
        subtitle={
          slide === 1
            ? 'Classroom Floor in Square Metres'
            : roomStep === 0
            ? 'Measure your classroom length and breadth, then find its floor area'
            : 'Now find the perimeter around the 4 walls of your classroom'
        }
        slides={SLIDES}
        currentSlide={slide}
        visitedSlides={visitedSlides}
        completedSlides={allDone ? [2] : []}
        onSelectSlide={goToSlide}
        showClue={showClue}
        onToggleClue={() => {
          setShowAnswer(false);
          setShowClue((c) => !c);
        }}
        showAnswer={showAnswer}
        onToggleAnswer={() => {
          setShowClue(false);
          setShowAnswer((a) => !a);
        }}
        onReset={handleReset}
        clueText={
          roomStep === 0
            ? `Count the rows and columns of 1 m × 1 m floor tiles, or multiply Length (${lengthM} m) × Breadth (${breadthM} m).`
            : `Add all 4 wall sides around the classroom: ${lengthM} + ${breadthM} + ${lengthM} + ${breadthM}.`
        }
        answerText={`For a ${lengthM} m × ${breadthM} m classroom: Area = ${lengthM} × ${breadthM} = ${trueArea} sq m, Perimeter = 2 × ${lengthM} + 2 × ${breadthM} = ${truePerim} m.`}
      />

      {slide === 1 ? (
        <OpenIntroCanvas
          mood="happy"
          visual={
            <svg viewBox="0 0 200 140" className="w-48 h-auto" aria-hidden="true">
              <rect x="20" y="18" width="160" height="96" fill="#FEF3C7" stroke="#EA580C" strokeWidth="3" />
              {Array.from({ length: 4 }).map((_, r) =>
                Array.from({ length: 6 }).map((__, c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={22 + c * 26}
                    y={20 + r * 23}
                    width="26"
                    height="23"
                    fill={(r + c) % 2 === 0 ? '#FEF3C7' : '#FCD34D'}
                    stroke="#D97706"
                    strokeWidth="0.9"
                  />
                ))
              )}
              <text x="100" y="132" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369A1">
                1 m × 1 m Classroom Tiles
              </text>
            </svg>
          }
          headline={
            <>
              Classroom Floor in <span className="text-sky-700">Square Metres</span>
            </>
          }
          body="Set the length and breadth of your classroom in 3D! Switch between 3D View and Top View to find its floor area and perimeter."
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          <QuestionHeader>
            1. Find the area of your classroom floor in square meters. Take the help of your teacher to measure the length and breadth of the floor. What is the perimeter of the classroom floor?
          </QuestionHeader>

          <div
            data-no-tap="true"
            className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-center"
          >
            {/* LEFT: 3D CLASSROOM VIEWPORT + CLEAN MEASURE CONTROLS */}
            <div className="col-span-7 flex flex-col gap-2.5 h-full justify-center">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-800 tabular-nums">
                  <span>Measure Classroom:</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-sky-800">L</span>
                    <button
                      type="button"
                      onClick={() => changeDimension('L', -1)}
                      aria-label="Decrease length"
                      className="w-7 h-7 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-10 text-center font-bold">{lengthM} m</span>
                    <button
                      type="button"
                      onClick={() => changeDimension('L', 1)}
                      aria-label="Increase length"
                      className="w-7 h-7 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                    >
                      <Plus size={13} />
                    </button>
                  </span>

                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-amber-800">B</span>
                    <button
                      type="button"
                      onClick={() => changeDimension('B', -1)}
                      aria-label="Decrease breadth"
                      className="w-7 h-7 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-10 text-center font-bold">{breadthM} m</span>
                    <button
                      type="button"
                      onClick={() => changeDimension('B', 1)}
                      aria-label="Increase breadth"
                      className="w-7 h-7 rounded-full bg-white border border-slate-300 flex items-center justify-center cursor-pointer hover:bg-slate-50"
                    >
                      <Plus size={13} />
                    </button>
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTopView((v) => !v)}
                    className={`min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                      topView
                        ? 'bg-sky-600 border-sky-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Eye size={13} />
                    <span>{topView ? '3D View' : 'Top View'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDesks((d) => !d)}
                    className={`min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                      showDesks
                        ? 'bg-amber-100 border-amber-400 text-amber-950'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Armchair size={13} />
                    <span>{showDesks ? 'Hide Desks' : 'Show Desks'}</span>
                  </button>
                </div>
              </div>

              <div className="h-[320px] w-full">
                <ClassroomViewport3D
                  lengthM={lengthM}
                  breadthM={breadthM}
                  showPerimeter={roomStep === 1}
                  showDesks={showDesks}
                  topView={topView}
                />
              </div>
            </div>

            {/* RIGHT: 1 CLEAN QUESTION PER STEP IN LARGE FONT */}
            <div className="col-span-5 flex flex-col justify-center gap-5 border-l border-slate-200 pl-8">
              {roomStep === 0 ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug tabular-nums">
                      What is the area of the {lengthM} m × {breadthM} m classroom floor?
                    </h2>
                    <p className="text-base text-slate-600 tabular-nums">
                      Each floor tile is 1 m × 1 m. Drag to spin or switch to Top View!
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {areaChoices.map((n) => {
                      const isRight = areaPicked === n && n === trueArea;
                      const isWrong = areaPicked === n && n !== trueArea;
                      const isShaking = shakeKey === `ra-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAreaPicked(n);
                            if (n === trueArea) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `ra-${n}`,
                                `Multiply Length × Breadth: ${lengthM} m × ${breadthM} m = ${trueArea} sq m!`
                              );
                            }
                          }}
                          className={`min-h-[64px] px-2 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-sky-50 hover:border-sky-400'
                          }`}
                        >
                          {n} sq m
                        </button>
                      );
                    })}
                  </div>

                  {areaDone && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Area = Length × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {lengthM} m × {breadthM} m = {trueArea} square m
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900 leading-snug tabular-nums">
                      What is the perimeter of the {lengthM} m × {breadthM} m classroom floor?
                    </h2>
                    <p className="text-base text-slate-600">
                      Count the glowing orange meter dots along all 4 walls.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {perimChoices.map((n) => {
                      const isRight = perimPicked === n && n === truePerim;
                      const isWrong = perimPicked === n && n !== truePerim;
                      const isShaking = shakeKey === `rp-${n}`;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setPerimPicked(n);
                            if (n === truePerim) {
                              setWrongMsg('');
                            } else {
                              triggerVibrate(
                                `rp-${n}`,
                                `Add all 4 walls: ${lengthM} + ${breadthM} + ${lengthM} + ${breadthM} = ${truePerim} m!`
                              );
                            }
                          }}
                          className={`min-h-[64px] px-2 rounded-xl border-2 font-bold text-lg cursor-pointer tabular-nums transition-colors ${
                            isShaking ? 'animate-vibrate ' : ''
                          }${
                            isRight
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : isWrong
                              ? 'bg-rose-100 border-rose-500 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-900 hover:bg-orange-50 hover:border-orange-400'
                          }`}
                        >
                          {n} m
                        </button>
                      );
                    })}
                  </div>

                  {perimDone && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-800">
                        <CheckCircle2 size={18} />
                        <span>Perimeter = 2 × Length + 2 × Breadth</span>
                      </div>
                      <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                        {lengthM} + {breadthM} + {lengthM} + {breadthM} = {truePerim} m
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <StepDots
            current={roomStep}
            total={2}
            completedFlags={[areaDone, perimDone]}
            onSelect={(i) => {
              setRoomStep(i);
              setWrongMsg('');
            }}
          />
        </div>
      )}

      <BottomActionDock
        showMascot={slide > 1}
        mood={wrongMsg ? 'sad' : allDone ? 'dance' : 'curious'}
        tone={wrongMsg ? 'error' : allDone ? 'success' : 'neutral'}
        message={
          slide === 1
            ? 'Start Activity to measure and explore your classroom floor in 3D.'
            : wrongMsg
            ? wrongMsg
            : allDone
            ? `Great! For ${lengthM} m × ${breadthM} m, Area = ${trueArea} sq m and Perimeter = ${truePerim} m.`
            : roomStep === 0
            ? 'Adjust L and B to match your classroom, spin or use Top View, and find the floor area.'
            : 'Look at the orange wall border with meter dots around all 4 edges and find the perimeter.'
        }
        canPrev={true}
        onPrev={handlePrev}
        nextLabel={slide === 1 ? 'Start Activity' : roomStep === 0 ? 'Next Step' : 'Next Page'}
        onNext={handleNext}
      />
    </LessonStage>
  );
};

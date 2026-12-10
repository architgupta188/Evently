import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CameraControls({
  zoomAction,
  resetCount,
}: {
  zoomAction: { dir: number; tick: number };
  resetCount: number;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 0.8, 1.8);
    controls.update();
    controlsRef.current = controls;
    return () => {
      controls.dispose();
    };
  }, [camera, gl.domElement]);

  useEffect(() => {
    if (!controlsRef.current) return;
    camera.position.set(0, 10.5, 15.5);
    controlsRef.current.target.set(0, 0.8, 1.8);
    controlsRef.current.update();
  }, [resetCount, camera]);

  useEffect(() => {
    if (!controlsRef.current || zoomAction.tick === 0) return;
    const offset = camera.position.clone().sub(controlsRef.current.target);
    const factor = zoomAction.dir > 0 ? 0.82 : 1.22;
    offset.multiplyScalar(factor);
    if (offset.length() >= 6 && offset.length() <= 26) {
      camera.position.copy(controlsRef.current.target).add(offset);
      controlsRef.current.update();
    }
  }, [zoomAction, camera]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

function SeatMesh3D({
  seat,
  isSelected,
  isHovered,
  onToggle,
  onHover,
}: {
  seat: SeatItem;
  isSelected: boolean;
  isHovered: boolean;
  onToggle: (seat: SeatItem) => void;
  onHover: (seat: SeatItem | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const isBooked = seat.status === "booked";

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetY = seat.posY + (isSelected ? 0.28 : isHovered && !isBooked ? 0.14 : 0);
    const targetScale = isSelected ? 1.18 : isHovered && !isBooked ? 1.12 : 1;
    const step = Math.min(1, delta * 12);
    groupRef.current.position.y += (targetY - groupRef.current.position.y) * step;
    const nextScale =
      groupRef.current.scale.x + (targetScale - groupRef.current.scale.x) * step;
    groupRef.current.scale.setScalar(nextScale);
  });

  const bodyColor = isBooked
    ? "#475569"
    : isSelected
      ? "#F97316"
      : seat.colorHex;

  return (
    <group
      ref={groupRef}
      position={[seat.posX, seat.posY, seat.posZ]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = isBooked ? "not-allowed" : "pointer";
        onHover(seat);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!isBooked) {
          onToggle(seat);
        }
      }}
    >
      {/* Seat cushion */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.22, 0.65]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={isSelected ? "#F97316" : "#000000"}
          emissiveIntensity={isSelected ? 0.45 : 0}
          roughness={0.35}
          metalness={0.15}
        />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.48, 0.26]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.48, 0.14]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={isSelected ? "#F97316" : "#000000"}
          emissiveIntensity={isSelected ? 0.35 : 0}
          roughness={0.4}
          metalness={0.15}
        />
      </mesh>
    </group>
  );
}

export function SeatMap3D({
  seatMap,
  selectedIds,
  onToggleSeat,
  onHoverSeat,
  onFallbackTo2D,
}: {
  seatMap: EventSeatsResponse;
  selectedIds: Set<string>;
  onToggleSeat: (seat: SeatItem) => void;
  onHoverSeat: (seat: SeatItem | null) => void;
  onFallbackTo2D: () => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoomAction, setZoomAction] = useState({ dir: 0, tick: 0 });
  const [resetCount, setResetCount] = useState(0);

  const webglOk = supportsWebGL();

  const fallbackUI = (
    <div className="flex h-[380px] flex-col items-center justify-center rounded-2xl border border-[#E7E5E4] bg-[#0F172A] p-6 text-center text-white">
      <p className="text-base font-semibold">3D WebGL view unavailable</p>
      <p className="mt-1 max-w-md text-xs text-slate-400">
        Your current browser context does not expose a WebGL canvas. Switch back
        to 2D SVG view to pick seats smoothly.
      </p>
      <button
        type="button"
        onClick={onFallbackTo2D}
        className="mt-4 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-semibold text-white hover:bg-[#EA580C]"
      >
        Switch to 2D View
      </button>
    </div>
  );

  if (!webglOk) {
    return fallbackUI;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#737373]">
          Drag to orbit • Pinch or scroll to zoom • Tap a seat to select
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomAction((prev) => ({ dir: -1, tick: prev.tick + 1 }))}
            aria-label="Zoom out 3D venue"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#171717] transition hover:bg-stone-50"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomAction((prev) => ({ dir: 1, tick: prev.tick + 1 }))}
            aria-label="Zoom in 3D venue"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#171717] transition hover:bg-stone-50"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setResetCount((c) => c + 1)}
            aria-label="Reset 3D camera"
            className="rounded-lg border border-[#E7E5E4] bg-white p-1.5 text-[#737373] transition hover:text-[#171717]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <CanvasErrorBoundary fallback={fallbackUI}>
        <div className="h-[420px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120]">
          <Canvas
            shadows
            camera={{ position: [0, 10.5, 15.5], fov: 45 }}
            dpr={[1, 2]}
          >
            <color attach="background" args={["#0B1120"]} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[8, 15, 10]} intensity={1.1} castShadow />
            <pointLight position={[0, 4.5, -5.5]} intensity={18} color="#F97316" />

            {/* Venue Floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 2]} receiveShadow>
              <planeGeometry args={[26, 22]} />
              <meshStandardMaterial color="#0F172A" roughness={0.9} />
            </mesh>

            {/* Stage Platform */}
            <group position={[0, 0.35, -5.6]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[10.5, 0.7, 3.2]} />
                <meshStandardMaterial color="#1E293B" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.37, 1.56]}>
                <boxGeometry args={[10.5, 0.08, 0.12]} />
                <meshStandardMaterial
                  color="#F97316"
                  emissive="#F97316"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>

            {seatMap.seats.map((seat) => (
              <SeatMesh3D
                key={seat.id}
                seat={seat}
                isSelected={selectedIds.has(seat.id)}
                isHovered={hoveredId === seat.id}
                onToggle={onToggleSeat}
                onHover={(hovered) => {
                  setHoveredId(hovered ? hovered.id : null);
                  onHoverSeat(hovered);
                }}
              />
            ))}

            <CameraControls zoomAction={zoomAction} resetCount={resetCount} />
          </Canvas>
        </div>
      </CanvasErrorBoundary>
    </div>
  );
}

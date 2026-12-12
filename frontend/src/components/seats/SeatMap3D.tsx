import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { EventSeatsResponse, SeatItem } from "../../types/domain";
import { formatCurrency } from "../../utils/format";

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
  povSeat,
}: {
  zoomAction: { dir: number; tick: number };
  resetCount: number;
  povSeat?: SeatItem | null;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const transitionGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } | null>(null);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 0.8, 1.6);
    controls.update();
    controlsRef.current = controls;
    return () => {
      controls.dispose();
    };
  }, [camera, gl.domElement]);

  useEffect(() => {
    if (povSeat) {
      transitionGoalRef.current = {
        pos: new THREE.Vector3(
          povSeat.posX,
          povSeat.posY + 1.05,
          povSeat.posZ + 0.15
        ),
        target: new THREE.Vector3(0, 1.4, -5.6),
      };
    } else {
      transitionGoalRef.current = {
        pos: new THREE.Vector3(0, 10.5, 16),
        target: new THREE.Vector3(0, 0.8, 1.6),
      };
    }
  }, [povSeat, resetCount]);

  useEffect(() => {
    if (!controlsRef.current || zoomAction.tick === 0) return;
    transitionGoalRef.current = null;
    const offset = camera.position.clone().sub(controlsRef.current.target);
    const factor = zoomAction.dir > 0 ? 0.82 : 1.22;
    offset.multiplyScalar(factor);
    if (offset.length() >= 2.0 && offset.length() <= 26) {
      camera.position.copy(controlsRef.current.target).add(offset);
      controlsRef.current.update();
    }
  }, [zoomAction, camera]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (transitionGoalRef.current) {
      const step = Math.min(1, delta * 5.5);
      camera.position.lerp(transitionGoalRef.current.pos, step);
      controlsRef.current.target.lerp(transitionGoalRef.current.target, step);
      if (
        camera.position.distanceTo(transitionGoalRef.current.pos) < 0.06 &&
        controlsRef.current.target.distanceTo(transitionGoalRef.current.target) <
          0.06
      ) {
        transitionGoalRef.current = null;
      }
    }
    controlsRef.current.update();
  });

  return null;
}

function SeatMesh3D({
  seat,
  isSelected,
  isHovered,
  isPovTarget,
  onToggle,
  onHover,
}: {
  seat: SeatItem;
  isSelected: boolean;
  isHovered: boolean;
  isPovTarget: boolean;
  onToggle: (seat: SeatItem) => void;
  onHover: (seat: SeatItem | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const isBooked = seat.status === "booked";
  const isLockedOther = seat.status === "locked" && !seat.lockedByMe;
  const isUnavailable = isBooked || isLockedOther;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const bob = isSelected ? Math.sin(state.clock.elapsedTime * 3.5) * 0.05 : 0;
    const targetY =
      seat.posY + (isSelected ? 0.32 + bob : isHovered && !isUnavailable ? 0.16 : 0);
    const targetScale = isSelected ? 1.2 : isHovered && !isUnavailable ? 1.12 : 1;
    const step = Math.min(1, delta * 12);
    groupRef.current.position.y += (targetY - groupRef.current.position.y) * step;
    const nextScale =
      groupRef.current.scale.x + (targetScale - groupRef.current.scale.x) * step;
    groupRef.current.scale.setScalar(nextScale);

    if (pulseRef.current) {
      pulseRef.current.visible = isSelected || isPovTarget;
      if (isSelected || isPovTarget) {
        const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.1;
        pulseRef.current.scale.set(s, s, 1);
      }
    }
  });

  const bodyColor = isBooked
    ? "#746347"
    : isLockedOther
      ? "#84592B"
      : isSelected
        ? "#743014"
        : seat.colorHex;

  return (
    <group
      ref={groupRef}
      position={[seat.posX, seat.posY, seat.posZ]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = isUnavailable ? "not-allowed" : "pointer";
        onHover(seat);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!isUnavailable) {
          onToggle(seat);
        }
      }}
    >
      <mesh
        ref={pulseRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
        visible={isSelected || isPovTarget}
      >
        <ringGeometry args={[0.42, 0.56, 24]} />
        <meshBasicMaterial
          color={isPovTarget ? "#E8D1A7" : "#FFF9EF"}
          transparent
          opacity={0.9}
        />
      </mesh>

      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.74, 0.22, 0.66]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={
            isSelected ? "#743014" : isHovered && !isUnavailable ? seat.colorHex : "#000000"
          }
          emissiveIntensity={isSelected ? 0.65 : isHovered ? 0.35 : 0.08}
          roughness={0.32}
          metalness={0.22}
        />
      </mesh>

      <mesh position={[0, 0.48, 0.26]}>
        <boxGeometry args={[0.74, 0.48, 0.14]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={isSelected ? "#743014" : "#000000"}
          emissiveIntensity={isSelected ? 0.45 : 0.05}
          roughness={0.38}
          metalness={0.22}
        />
      </mesh>
    </group>
  );
}

export function SeatMap3D({
  seatMap,
  selectedIds,
  povSeat,
  onClearPov,
  onToggleSeat,
  onHoverSeat,
  onFallbackTo2D,
  fallbackNode,
  canvasHeightClass = "h-[430px]",
}: {
  seatMap: EventSeatsResponse;
  selectedIds: Set<string>;
  povSeat?: SeatItem | null;
  onClearPov?: () => void;
  onToggleSeat: (seat: SeatItem) => void;
  onHoverSeat: (seat: SeatItem | null) => void;
  onFallbackTo2D: () => void;
  fallbackNode?: ReactNode;
  canvasHeightClass?: string;
}) {
  const [hoveredSeat, setHoveredSeat] = useState<SeatItem | null>(null);
  const [zoomAction, setZoomAction] = useState({ dir: 0, tick: 0 });
  const [resetCount, setResetCount] = useState(0);

  const webglOk = supportsWebGL();
  const isComedy = seatMap.layoutType === "comedy_club";

  const defaultFallbackUI = (
    <div className="flex h-[380px] flex-col items-center justify-center rounded-2xl border border-[#D7C5A5] bg-[#F5EDDD] p-6 text-center text-[#442D1C]">
      <p className="font-display text-base font-bold">3D WebGL view unavailable</p>
      <p className="mt-1 max-w-md text-xs text-[#746347]">
        Your current browser context does not expose a WebGL canvas. Switch back
        to 2D SVG view to pick seats smoothly.
      </p>
      <button
        type="button"
        onClick={onFallbackTo2D}
        className="neon-gradient-btn mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-[#FFF9EF]"
      >
        Switch to 2D View
      </button>
    </div>
  );

  const resolvedFallback = fallbackNode ?? defaultFallbackUI;

  if (!webglOk) {
    return <>{resolvedFallback}</>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#746347]">
          {povSeat
            ? `Viewing from ${povSeat.label} (${povSeat.sectionName}) • Drag to look around`
            : "Drag to orbit auditorium • Scroll or pinch to zoom • Tap a seat to select"}
        </span>
        <div className="flex items-center gap-1.5">
          {povSeat && onClearPov ? (
            <button
              type="button"
              onClick={onClearPov}
              className="rounded-lg border border-[#D7C5A5] bg-[#E8D1A7] px-2.5 py-1 text-[11px] font-semibold text-[#442D1C] transition hover:border-[#84592B]"
            >
              Exit Seat POV
            </button>
          ) : null}
          <button
            type="button"
            onClick={() =>
              setZoomAction((prev) => ({ dir: -1, tick: prev.tick + 1 }))
            }
            aria-label="Zoom out 3D venue"
            className="rounded-lg border border-[#D7C5A5] bg-[#FFF9EF] p-1.5 text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoomAction((prev) => ({ dir: 1, tick: prev.tick + 1 }))
            }
            aria-label="Zoom in 3D venue"
            className="rounded-lg border border-[#D7C5A5] bg-[#FFF9EF] p-1.5 text-[#442D1C] transition hover:border-[#84592B] hover:text-[#743014]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onClearPov?.();
              setResetCount((c) => c + 1);
            }}
            aria-label="Reset 3D camera"
            className="rounded-lg border border-[#D7C5A5] bg-[#FFF9EF] p-1.5 text-[#746347] transition hover:border-[#84592B] hover:text-[#442D1C]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <CanvasErrorBoundary fallback={resolvedFallback}>
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-[#D7C5A5] bg-[#2B1B10] ${canvasHeightClass}`}
        >
          {hoveredSeat ? (
            <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-xl border border-[#D7C5A5] bg-[#FFF9EF]/95 px-3 py-1.5 text-xs text-[#442D1C] backdrop-blur">
              <strong className="text-[#743014]">{hoveredSeat.label}</strong> •{" "}
              {hoveredSeat.sectionName} • {formatCurrency(hoveredSeat.price)}
            </div>
          ) : null}

          <Canvas camera={{ position: [0, 10.5, 16], fov: 44 }} dpr={[1, 2]}>
            <color attach="background" args={["#2B1B10"]} />
            <fog attach="fog" args={["#2B1B10", 18, 38]} />
            <ambientLight intensity={0.75} />
            <directionalLight position={[8, 15, 10]} intensity={1.15} color="#FFF9EF" />
            <pointLight position={[0, 5.2, -5.8]} intensity={24} color="#E8D1A7" />
            <pointLight position={[-6, 4.5, -4.5]} intensity={14} color="#84592B" />
            <pointLight position={[6, 4.5, -4.5]} intensity={14} color="#743014" />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 2]}>
              <planeGeometry args={[30, 26]} />
              <meshStandardMaterial color="#3A2517" roughness={0.88} />
            </mesh>

            <mesh position={[-12, 3.2, 2]}>
              <boxGeometry args={[0.3, 6.4, 24]} />
              <meshStandardMaterial color="#442D1C" roughness={0.85} />
            </mesh>
            <mesh position={[12, 3.2, 2]}>
              <boxGeometry args={[0.3, 6.4, 24]} />
              <meshStandardMaterial color="#442D1C" roughness={0.85} />
            </mesh>
            <mesh position={[0, 3.2, 11.5]}>
              <boxGeometry args={[24, 6.4, 0.3]} />
              <meshStandardMaterial color="#3A2517" roughness={0.9} />
            </mesh>

            <group position={[0, 0.35, -5.8]}>
              <mesh>
                <boxGeometry args={[12.5, 0.72, 3.6]} />
                <meshStandardMaterial color="#442D1C" roughness={0.45} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.38, 1.76]}>
                <boxGeometry args={[12.5, 0.1, 0.12]} />
                <meshStandardMaterial
                  color="#E8D1A7"
                  emissive="#84592B"
                  emissiveIntensity={1.4}
                />
              </mesh>

              <mesh position={[0, 2.2, -1.65]}>
                <boxGeometry args={[10.5, 3.3, 0.18]} />
                <meshStandardMaterial
                  color="#442D1C"
                  emissive={isComedy ? "#743014" : "#84592B"}
                  emissiveIntensity={0.45}
                  roughness={0.4}
                />
              </mesh>

              <mesh position={[-3.2, 2.5, 0.2]} rotation={[0.15, 0, -0.15]}>
                <coneGeometry args={[1.6, 4.4, 20, 1, true]} />
                <meshBasicMaterial
                  color="#E8D1A7"
                  transparent
                  opacity={0.09}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[0, 2.6, 0.3]} rotation={[0.12, 0, 0]}>
                <coneGeometry args={[1.8, 4.5, 20, 1, true]} />
                <meshBasicMaterial
                  color="#FFF9EF"
                  transparent
                  opacity={0.1}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[3.2, 2.5, 0.2]} rotation={[0.15, 0, 0.15]}>
                <coneGeometry args={[1.6, 4.4, 20, 1, true]} />
                <meshBasicMaterial
                  color="#E8D1A7"
                  transparent
                  opacity={0.09}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {isComedy ? (
                <group position={[0, 0.95, 0.7]}>
                  <mesh position={[0, 0.55, 0]}>
                    <cylinderGeometry args={[0.04, 0.04, 1.15, 10]} />
                    <meshStandardMaterial color="#E8D1A7" metalness={0.7} roughness={0.2} />
                  </mesh>
                  <mesh position={[0, 1.16, 0]}>
                    <sphereGeometry args={[0.11, 12, 12]} />
                    <meshStandardMaterial color="#FFF9EF" emissive="#84592B" emissiveIntensity={0.4} />
                  </mesh>
                </group>
              ) : (
                <>
                  <mesh position={[-5.1, 1.35, 0]}>
                    <boxGeometry args={[1.1, 2.0, 0.9]} />
                    <meshStandardMaterial color="#2B1B10" metalness={0.3} roughness={0.6} />
                  </mesh>
                  <mesh position={[5.1, 1.35, 0]}>
                    <boxGeometry args={[1.1, 2.0, 0.9]} />
                    <meshStandardMaterial color="#2B1B10" metalness={0.3} roughness={0.6} />
                  </mesh>
                </>
              )}
            </group>

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 2.4]}>
              <planeGeometry args={[0.14, 10.5]} />
              <meshBasicMaterial color="#E8D1A7" transparent opacity={0.45} />
            </mesh>

            {seatMap.seats.map((seat) => (
              <SeatMesh3D
                key={seat.id}
                seat={seat}
                isSelected={selectedIds.has(seat.id)}
                isHovered={hoveredSeat?.id === seat.id}
                isPovTarget={povSeat?.id === seat.id}
                onToggle={onToggleSeat}
                onHover={(hovered) => {
                  setHoveredSeat(hovered);
                  onHoverSeat(hovered);
                }}
              />
            ))}

            <CameraControls
              zoomAction={zoomAction}
              resetCount={resetCount}
              povSeat={povSeat}
            />
          </Canvas>
        </div>
      </CanvasErrorBoundary>
    </div>
  );
}

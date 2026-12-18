import { useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Color, Quaternion, Vector3, type Mesh } from 'three';
import { useRef } from 'react';
import './FlowScene.css';

const contributors: [number, number, number][] = [[-2.2, 1.25, 0.25], [-2.55, 0, -0.2], [-2.15, -1.2, 0.2]];
const milestones: [number, number, number][] = [[2.25, 1.2, -0.2], [2.55, 0, 0.25], [2.2, -1.25, -0.2]];

function Link({ from, to, color }: { from: Vector3; to: Vector3; color: string }) {
  const { position, quaternion, length } = useMemo(() => {
    const direction = to.clone().sub(from);
    return {
      position: from.clone().add(to).multiplyScalar(0.5),
      quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize()),
      length: direction.length(),
    };
  }, [from, to]);
  return <mesh position={position} quaternion={quaternion}><cylinderGeometry args={[0.012, 0.012, length, 7]} /><meshBasicMaterial color={color} transparent opacity={0.42} /></mesh>;
}

function Vault({ reduced }: { reduced: boolean }) {
  const core = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!reduced && core.current) core.current.rotation.y = clock.elapsedTime * 0.12;
    if (!reduced && ring.current) ring.current.rotation.z = clock.elapsedTime * 0.1;
  });
  return <group>
    <mesh ref={core}>
      <boxGeometry args={[1.28, 1.28, 1.28]} />
      <meshStandardMaterial color="#102b3b" emissive="#0b7f88" emissiveIntensity={0.62} metalness={0.65} roughness={0.25} wireframe />
    </mesh>
    <mesh ref={ring} rotation={[Math.PI / 2.7, 0.2, 0]}>
      <torusGeometry args={[1.05, 0.018, 8, 96]} />
      <meshBasicMaterial color="#61e4d0" transparent opacity={0.8} />
    </mesh>
    <mesh>
      <icosahedronGeometry args={[0.43, 1]} />
      <meshStandardMaterial color="#142a41" emissive="#526ed0" emissiveIntensity={0.62} metalness={0.5} roughness={0.3} />
    </mesh>
  </group>;
}

function Node({ point, color, size = 0.11 }: { point: [number, number, number]; color: string; size?: number }) {
  const node = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (node.current) {
      const pulse = 1 + Math.sin(clock.elapsedTime * 1.4 + point[0]) * 0.07;
      node.current.scale.setScalar(pulse);
    }
  });
  return <mesh ref={node} position={point}>
    <sphereGeometry args={[size, 16, 16]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} metalness={0.18} roughness={0.24} />
  </mesh>;
}

function FlowToken({ offset, color, reduced }: { offset: number; color: string; reduced: boolean }) {
  const token = useRef<Mesh>(null);
  const start = useMemo(() => new Vector3(...contributors[offset % contributors.length]), [offset]);
  const end = useMemo(() => new Vector3(...milestones[offset % milestones.length]), [offset]);
  useFrame(({ clock }) => {
    if (!token.current || reduced) return;
    const progress = (clock.elapsedTime * 0.13 + offset * 0.21) % 1;
    const pathPosition = progress < 0.5
      ? start.clone().lerp(new Vector3(0, 0, 0), progress * 2)
      : new Vector3(0, 0, 0).lerp(end, (progress - 0.5) * 2);
    token.current.position.copy(pathPosition);
  });
  return <mesh ref={token} position={start}>
    <sphereGeometry args={[0.075, 12, 12]} />
    <meshBasicMaterial color={color} />
  </mesh>;
}

function Scene({ reduced }: { reduced: boolean }) {
  const contributorVectors = useMemo(() => contributors.map((p) => new Vector3(...p)), []);
  const milestoneVectors = useMemo(() => milestones.map((p) => new Vector3(...p)), []);
  const center = useMemo(() => new Vector3(0, 0, 0), []);
  return <>
    <color attach="background" args={[new Color('#0b1728')]} />
    <ambientLight intensity={0.9} />
    <pointLight position={[-2, 2, 4]} color="#67e5d2" intensity={12} distance={10} />
    <pointLight position={[2, -1, 3]} color="#7a8dff" intensity={8} distance={8} />
    {contributorVectors.map((point, i) => <Link key={`in-${i}`} from={point} to={center} color="#65dfd1" />)}
    {milestoneVectors.map((point, i) => <Link key={`out-${i}`} from={center} to={point} color={i === 0 ? '#6ee7d8' : '#7f98ff'} />)}
    {contributors.map((point, i) => <Node key={`c-${i}`} point={point} color="#66e6d4" />)}
    {milestones.map((point, i) => <Node key={`m-${i}`} point={point} color={i === 0 ? '#66e6d4' : '#94a9ff'} size={0.14} />)}
    <Vault reduced={reduced} />
    {!reduced && <>{[0, 1, 2].map((i) => <FlowToken key={i} offset={i} color={i === 1 ? '#99aaff' : '#8af4df'} reduced={reduced} />)}</>}
  </>;
}

export default function FlowScene() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return <div className="flow-card flow-webgl" role="img" aria-label="3D visualization of contributor funds entering an escrow vault and flowing to sequential milestones">
    <Canvas dpr={[1, 1.4]} camera={{ position: [0, 0.08, 7.2], fov: 42 }} frameloop={reduced ? 'demand' : 'always'} gl={{ antialias: true, alpha: false, powerPreference: 'low-power' }}>
      <Scene reduced={reduced} />
    </Canvas>
    <div className="scene-label contributors-label">CONTRIBUTORS · 03</div>
    <div className="scene-label milestones-label">MILESTONE RELEASES · 01 → 03</div>
    <div className="scene-caption">FUNDS → ESCROW → APPROVED MILESTONES</div>
  </div>;
}

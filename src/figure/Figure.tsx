import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Clay, LEG, RunContext, STRIDE, StillContext, springTo, type Arm } from "./kit";
import { banded, denim, fade as buildFade, knit, rib, straw, stripes } from "./cloth";
import { EYE_X, EYE_Y, FLOOR, HIP, STRONG } from "./measures";
import { Merged } from "./Merged";
import type { Hair, Kit } from "./model";
import type { Look } from "./people";

// x, y, length and lean of each finger, then the thumb.
const FINGERS = [
  [-0.145, 0.2, 0.11, 0.2],
  [-0.05, 0.24, 0.14, 0.06],
  [0.05, 0.235, 0.13, -0.08],
  [0.145, 0.19, 0.1, -0.24],
  [-0.21, 0.03, 0.11, 0.85],
];

const SIDES = [-1, 1];

// The figure's size in the scene. Its soles stand at y = 0.
export const SIZE = 0.54;
// Where the shoulders are, across and up from the soles, and how long the two parts of an arm
// are: shoulder to elbow, and elbow to the middle of the hand.
export const SHOULDER = { x: 0.63 * SIZE, y: (-1.35 - FLOOR) * SIZE };
export const UPPER_ARM = 0.6 * SIZE;
export const FOREARM = 0.69 * SIZE;

// How long a wave lasts, in seconds.
const WAVE = 2.6;

// A clip in the hair: how wide its picture is, how far clear of the hair it sits, and the most
// it is lifted for a lock that stands out.
const CLIP = { wide: 0.92, clear: 0.02, most: 0.3 };

const lerp = THREE.MathUtils.lerp;

export function Figure({
  kit,
  hair,
  look,
  shown,
  arms,
  delay = 0,
  phase = 0,
  poked = 0,
}: {
  kit: Kit;
  hair: Hair;
  look: Look;
  // Pops in once shown, after its delay.
  shown: boolean;
  // What each arm does: the figure's right, then its left.
  arms: [Arm, Arm];
  delay?: number;
  // Sets this figure's small movements apart from its neighbours'.
  phase?: number;
  // Counts the taps on the figure: each one makes it wave, if it has a hand free.
  poked?: number;
}) {
  const still = useContext(StillContext);
  const run = useContext(RunContext);

  const skin = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: look.skin,
        roughness: 0.56,
        clearcoat: 0.1,
        clearcoatRoughness: 0.5,
        sheen: 0.35,
        sheenColor: new THREE.Color(look.skinSheen),
        sheenRoughness: 0.5,
      }),
    [look]
  );
  const cloth = useMemo(() => {
    const { jumper, scarf, jacket, bottoms } = look;
    const wool = (map: THREE.Texture | null, color?: string) =>
      new THREE.MeshStandardMaterial({ map, color: color ?? "#ffffff", roughness: 0.94, side: THREE.DoubleSide });
    const plain = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide });
    // Leather is smooth and catches the light; suede is soft and does not.
    const coat = jacket
      ? new THREE.MeshPhysicalMaterial({
          color: jacket.color,
          side: THREE.DoubleSide,
          ...(jacket.kind === "leather"
            ? { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }
            : { roughness: 0.96, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color("#f0c9a0") }),
        })
      : null;
    return {
      body: wool(knit(jumper, jumper.motif)),
      // A jacket's sleeves and cuffs cover the jumper's.
      sleeve: coat ?? wool(null, jumper.base),
      // A T-shirt has a plain hem, where a jumper's is ribbed.
      hem: jumper.motif === "plain" ? wool(null, jumper.base) : wool(rib(jumper.trim, 44)),
      cuff: coat ?? wool(rib(jumper.trim, 14)),
      collar: wool(rib(jumper.trim, 30)),
      coat,
      fleece: jacket?.fleece ? new THREE.MeshStandardMaterial({ color: jacket.fleece, roughness: 1 }) : null,
      // A skirt has a band near its hem; trousers are jeans, in washed denim.
      bottoms:
        bottoms.kind === "skirt" && bottoms.stripe
          ? new THREE.MeshStandardMaterial({
              map: banded(bottoms.color, bottoms.stripe),
              roughness: 0.88,
              side: THREE.DoubleSide,
            })
          : bottoms.kind === "trousers"
            ? new THREE.MeshStandardMaterial({ map: denim(bottoms.color), roughness: 0.9, side: THREE.DoubleSide })
            : plain(bottoms.color),
      seat: plain(bottoms.color),
      stocking: bottoms.stockings ? plain(bottoms.stockings.color) : null,
      stockingBand: bottoms.stockings ? plain(bottoms.stockings.band) : null,
      straw: look.strawHat
        ? new THREE.MeshStandardMaterial({ map: straw(look.strawHat.straw), roughness: 0.95, side: THREE.DoubleSide })
        : null,
      scarfWrap: scarf ? wool(stripes(scarf.a, scarf.b, 9, "u")) : null,
      scarfTail: scarf ? wool(stripes(scarf.a, scarf.b, 3.5, "v")) : null,
    };
  }, [look]);
  const fade = useMemo(buildFade, []);
  useEffect(
    () => () => {
      skin.dispose();
      fade.dispose();
      Object.values(cloth).forEach((material) => {
        material?.map?.dispose();
        material?.dispose();
      });
    },
    [skin, cloth, fade]
  );

  // A clip in the hair. Where it goes is found by looking in at the hair from the front and one
  // side, above the temple: it sits on the hair there, turned most of the way to the front so it
  // is seen whole, and a little askew.
  const pin = useMemo(() => {
    if (!look.clip || !hair.locks) return null;
    const { side } = look.clip;
    const way = new THREE.Vector3(side * 0.56, 0.4, 0.73).normalize();
    const middle = new THREE.Vector3(0, 0.3, 0);
    const paint = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const probes = [hair.locks, hair.mass, hair.head].flatMap((shape) => (shape ? [new THREE.Mesh(shape, paint)] : []));
    const ray = new THREE.Raycaster(middle.clone().addScaledVector(way, 4), way.clone().negate());
    const hit = ray.intersectObjects(probes)[0];
    const at = hit ? hit.point.clone() : middle.clone().addScaledVector(way, 1);
    const facing = way.clone().add(new THREE.Vector3(0, 0.05, 1.1)).normalize();
    const turn = new THREE.Quaternion()
      .setFromRotationMatrix(new THREE.Matrix4().lookAt(facing, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), side * -0.22));
    // The picture is flat and the hair is not, so a lock that stands higher than the one under
    // its middle would cut across it. The hair is felt for under the whole picture, and the clip
    // is lifted, the way it faces, clear of the highest of it.
    const across = new THREE.Vector3(1, 0, 0).applyQuaternion(turn);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
    const FROM = 2;
    let proud = 0;
    for (let u = -3; u <= 3; u++) {
      for (let v = -3; v <= 3; v++) {
        const spot = at
          .clone()
          .addScaledVector(across, (u / 3) * CLIP.wide * 0.46)
          .addScaledVector(up, (v / 3) * CLIP.wide * 0.34)
          .addScaledVector(facing, FROM);
        ray.set(spot, facing.clone().negate());
        const under = ray.intersectObjects(probes)[0];
        if (under) proud = Math.max(proud, FROM - under.distance);
      }
    }
    paint.dispose();
    at.addScaledVector(facing, Math.min(proud, CLIP.most) + CLIP.clear);
    return { at, turn };
  }, [look, hair]);
  // Its picture, and how tall that is for its width.
  const [clip, setClip] = useState<{ map: THREE.Texture; tall: number } | null>(null);
  useEffect(() => {
    if (!look.clip) return;
    let gone = false;
    const map = new THREE.TextureLoader().load(look.clip.image, (loaded) => {
      const image = loaded.image as HTMLImageElement;
      if (!gone) setClip({ map: loaded, tall: image.height / image.width });
    });
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return () => {
      gone = true;
      map.dispose();
    };
  }, [look]);

  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const shoulders = useRef<(THREE.Group | null)[]>([null, null]);
  const elbows = useRef<(THREE.Group | null)[]>([null, null]);
  const legs = useRef<(THREE.Group | null)[]>([null, null]);
  const motion = useRef({ age: 0, pop: { value: 0, velocity: 0 }, waveUntil: 0, waving: 0 });

  // A tap: a wave, for those with a hand free.
  useEffect(() => {
    if (poked) motion.current.waveUntil = motion.current.age + WAVE;
  }, [poked]);

  useFrame((_, delta) => {
    const m = motion.current;
    const node = root.current;
    if (!node) return;

    const dt = Math.min(delta, 1 / 30);
    if (shown && !still) m.age += dt;
    const arrived = shown && (still || m.age > delay);
    // The first wave is the hello.
    if (arrived && m.waveUntil === 0) m.waveUntil = m.age + WAVE + 0.4;

    // Pops in with a spring that overshoots.
    const pop = still ? (arrived ? 1 : 0) : springTo(m.pop, arrived ? 1 : 0, dt);
    node.visible = pop > 0.015;
    if (!node.visible) return;

    const { phase: stride, go, lift, squash } = run.current;
    const stretch = still ? 0 : THREE.MathUtils.clamp(m.pop.velocity * 0.022, -0.12, 0.16) + squash;
    const size = Math.max(0.001, pop);
    node.scale.set(size * (1 - stretch * 0.5), size * (1 + stretch), size * (1 - stretch * 0.5));
    // The body rides on whichever leg is on the ground, so it dips at each footfall.
    node.position.y = lift + SIZE * LEG * (Math.cos(STRIDE * go * Math.cos(stride)) - 1);
    // Leaning into the run.
    node.rotation.x = 0.1 * go;
    node.rotation.z = (1 - pop) * -0.4;

    m.waving += ((m.age < m.waveUntil && !still ? 1 : 0) - m.waving) * (1 - Math.exp(-dt * 8));

    SIDES.forEach((side, index) => {
      const offset = side > 0 ? 0 : Math.PI;
      const leg = legs.current[index];
      if (leg) {
        // On the ground the foot travels back; in the air it lifts and comes forward.
        leg.rotation.x = -STRIDE * go * Math.cos(stride + offset);
        leg.position.y = HIP + Math.max(0, -Math.sin(stride + offset)) * 0.2 * go;
      }
      const shoulder = shoulders.current[index];
      const elbow = elbows.current[index];
      if (!shoulder || !elbow) return;
      const arm = arms[index];
      if (arm === "free") {
        // A free arm pumps with the run, opposite its leg, or waves.
        const pump = Math.cos(stride + offset);
        const w = m.waving;
        shoulder.rotation.set(lerp(0.85 * pump * go, 0, w), 0, side * lerp(0.16, 0.59, w));
        elbow.rotation.set(lerp(-1.15 * go, 0, w), 0, side * lerp(0.08, 2.06 + Math.sin(m.age * 9) * 0.26, w));
      } else {
        // Joined hands swing a little, together. The elbow hangs soft.
        shoulder.rotation.set(Math.sin(stride) * 0.1 * go, 0, side * arm.hold);
        elbow.rotation.set(0, 0, side * arm.bend);
      }
    });

    if (head.current) {
      const t = m.age + phase;
      head.current.rotation.x = -0.07 * go + Math.sin(stride * 2 + phase) * 0.025 * go;
      head.current.rotation.z = 0.03 + Math.sin(t * 2) * 0.03 + Math.sin(stride + phase) * 0.035 * go;
      head.current.rotation.y = -0.04 + Math.sin(t * 0.9) * 0.07;
    }
    if (eyes.current) {
      const blink = !still && (m.age + phase * 0.7) % 2.6 > 2.47 ? 0.08 : 1;
      eyes.current.scale.y += (blink - eyes.current.scale.y) * 0.55;
    }
  });

  const { hat, scarf, shoes, bottoms, jacket } = look;
  // Someone well built wears clothes cut for it, and their shoulders are further apart. A jacket's
  // sleeves are a little fuller than a jumper's.
  const torso = look.strong ? kit.strong : kit;
  const broad = look.strong ? STRONG : 1;
  const full = jacket ? 1.06 : 1;
  const wrist = full * (look.strong ? 1.04 : 1);
  // A short jumper ends at the waist, and a skirt under it starts there and is that much longer.
  const short = Boolean(look.jumper.short);

  return (
    <group ref={root} visible={false}>
      <group scale={SIZE} position={[0, -FLOOR * SIZE, 0]}>
        {/* The head is big for the body, as a figure's is. It grows from the chin. */}
        <group position={[0, 0.063, 0]} scale={1.07}>
          <group ref={head}>
            <mesh castShadow receiveShadow geometry={hair.head}>
              <meshPhysicalMaterial
                vertexColors
                roughness={0.56}
                clearcoat={0.1}
                clearcoatRoughness={0.5}
                sheen={0.35}
                sheenColor={look.skinSheen}
                sheenRoughness={0.5}
              />
            </mesh>
            {hair.mass && (
              <mesh geometry={hair.mass}>
                <meshStandardMaterial color={look.hair.deep} roughness={0.95} />
              </mesh>
            )}
            {hair.locks && (
              <mesh castShadow geometry={hair.locks}>
                {/* Seen from both sides: the underside of a fringe and of long hair shows. */}
                <meshPhysicalMaterial
                  color={look.hair.color}
                  roughness={0.48}
                  clearcoat={0.32}
                  clearcoatRoughness={0.35}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* The clip in the hair: the picture as it is, cut to its own outline */}
            {pin && clip && (
              <mesh castShadow position={pin.at} quaternion={pin.turn} scale={[CLIP.wide, CLIP.wide * clip.tall, 1]}>
                <planeGeometry />
                <meshStandardMaterial map={clip.map} alphaTest={0.5} roughness={0.4} side={THREE.DoubleSide} />
              </mesh>
            )}

            {/* Big round eyes. They close around their own middle to blink. */}
            <group ref={eyes} position={[0, EYE_Y, 0]}>
              <group position={[0, -EYE_Y, 0]}>
                <Merged exact>
                  {SIDES.map((side) => (
                    <group key={side} scale={[side, 1, 1]}>
                      <mesh geometry={kit.eye.white}>
                        <Clay color="#fbf8f2" roughness={0.35} clearcoat={0.4} />
                      </mesh>
                      <mesh geometry={kit.eye.iris}>
                        <meshPhysicalMaterial vertexColors roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.15} />
                      </mesh>
                      <mesh geometry={kit.eye.pupil}>
                        <Clay color="#0c0706" roughness={0.25} clearcoat={0.8} />
                      </mesh>
                    </group>
                  ))}
                </Merged>
                <mesh geometry={kit.glints}>
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            </group>
            {/* All the rest is one with the head, and is drawn as one. */}
            <Merged exact>
              {/* Earmuffs, over the hair */}
              {look.muffs && (
                <>
                  <mesh castShadow geometry={kit.muffs.band}>
                    <Clay color={look.muffs.band} roughness={0.5} />
                  </mesh>
                  {SIDES.map((side) => (
                    <mesh
                      key={side}
                      castShadow
                      geometry={kit.muffs.pad}
                      position={[side * 1.09, 0.04, -0.06]}
                      scale={[0.62, 1, 1]}
                    >
                      <meshStandardMaterial color={look.muffs!.fur} roughness={1} />
                    </mesh>
                  ))}
                  {/* A rabbit's ears on the band: one up, one a little further over */}
                  {look.muffs.ears &&
                    SIDES.map((side) => (
                      <group
                        key={side}
                        position={[side * 0.43, 1.9, -0.1]}
                        rotation={[-0.08, 0, side * (side > 0 ? -0.5 : -0.2)]}
                      >
                        <mesh castShadow geometry={kit.muffs.ear} scale={[0.5, 1.3, 0.34]}>
                          <meshStandardMaterial color={look.muffs!.fur} roughness={1} />
                        </mesh>
                        <mesh geometry={kit.muffs.ear} position={[0, 0.01, 0.07]} scale={[0.27, 0.98, 0.16]}>
                          <meshStandardMaterial color={look.muffs!.ears} roughness={1} />
                        </mesh>
                      </group>
                    ))}
                </>
              )}

              {/* Round ears that stand out from the head */}
              {!hair.overEars && SIDES.map((side) => (
                <group key={side} position={[side * 0.92, 0.02, -0.06]} rotation={[0, side * 0.6, side * -0.06]}>
                  <mesh castShadow scale={[0.5, 1, 0.8]} material={skin}>
                    <sphereGeometry args={[0.29, 28, 28]} />
                  </mesh>
                  <mesh position={[side * 0.05, -0.01, 0.08]} scale={[0.32, 0.62, 0.46]}>
                    <sphereGeometry args={[0.29, 24, 24]} />
                    <meshStandardMaterial color={look.skinDeep} roughness={0.7} />
                  </mesh>
                </group>
              ))}

              {SIDES.map((side) => (
                <mesh key={side} geometry={kit.eye.lid} scale={[side, 1, 1]}>
                  <meshStandardMaterial color="#231612" roughness={0.6} side={THREE.DoubleSide} />
                </mesh>
              ))}
              {look.lashes &&
                SIDES.map((side) => (
                  <mesh key={side} geometry={kit.lashes} scale={[side, 1, 1]}>
                    <meshStandardMaterial color="#231612" roughness={0.6} side={THREE.DoubleSide} />
                  </mesh>
                ))}
              {SIDES.map((side) => (
                <mesh key={side} geometry={kit.brow} scale={[side, 1, 1]}>
                  <meshStandardMaterial color={look.brow} roughness={0.75} side={THREE.DoubleSide} />
                </mesh>
              ))}

              {/* A small round nose */}
              <mesh position={[0, -0.13, kit.nose - 0.035]} scale={[1.15, 0.85, 0.8]} material={skin}>
                <sphereGeometry args={[0.1, 28, 28]} />
              </mesh>

              {SIDES.map((side) => (
                <mesh key={side} geometry={kit.blush} scale={[side, 1, 1]}>
                  <meshStandardMaterial
                    color="#ec7f66"
                    alphaMap={fade}
                    transparent
                    opacity={look.blush}
                    roughness={0.7}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    forceSinglePass
                  />
                </mesh>
              ))}

              {/* A wide, open smile, or a soft one with the lips together */}
              {look.smile === "soft" ? (
                <mesh geometry={kit.softSmile}>
                  <meshStandardMaterial color="#5b2620" roughness={0.6} side={THREE.DoubleSide} />
                </mesh>
              ) : (
                <>
                  <mesh geometry={kit.mouth}>
                    <Clay color="#74292a" roughness={0.6} clearcoat={0} />
                  </mesh>
                  <mesh geometry={kit.tongue}>
                    <Clay color="#e58a80" roughness={0.45} />
                  </mesh>
                  <mesh geometry={kit.teeth}>
                    <Clay color="#fffaf2" roughness={0.3} clearcoat={0.5} />
                  </mesh>
                </>
              )}

              {/* A moustache, and a short beard: thin along the jaw, thick on the chin */}
              {look.beard && (
                <>
                  <mesh geometry={kit.beard.stubble}>
                    <meshStandardMaterial
                      color={look.brow}
                      roughness={0.9}
                      transparent
                      opacity={0.6}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                      forceSinglePass
                    />
                  </mesh>
                  <mesh geometry={kit.beard.chin}>
                    <meshStandardMaterial color={look.brow} roughness={0.85} side={THREE.DoubleSide} />
                  </mesh>
                </>
              )}
              {look.moustache && (
                <mesh geometry={kit.moustache}>
                  <meshStandardMaterial color={look.brow} roughness={0.8} side={THREE.DoubleSide} />
                </mesh>
              )}

              {look.glasses && (
                <>
                  {SIDES.map((side) => (
                    <group
                      key={side}
                      position={[side * (EYE_X + 0.035), EYE_Y, kit.frameFront]}
                      rotation={[0, side * 0.2, 0]}
                      scale={[side * 1.08, 1.04, 1]}
                    >
                      <mesh
                        castShadow
                        geometry={
                          look.glasses!.style === "soft" ? kit.frame : look.glasses!.style === "wire" ? kit.wireFrame : kit.roundFrame
                        }
                      >
                        <Clay color={look.glasses!.color} roughness={0.2} clearcoat={1} />
                      </mesh>
                      <mesh geometry={look.glasses!.style === "soft" ? kit.lens : kit.roundLens}>
                        <meshPhysicalMaterial
                          color="#ffffff"
                          transparent
                          opacity={0.07}
                          roughness={0.04}
                          clearcoat={1}
                          depthWrite={false}
                          side={THREE.DoubleSide}
                          forceSinglePass
                        />
                      </mesh>
                    </group>
                  ))}
                  <mesh position={[0, EYE_Y + 0.1, kit.frameFront + 0.065]} rotation={[0, 0, Math.PI / 2]}>
                    <capsuleGeometry args={[look.glasses.style === "wire" ? 0.014 : 0.026, 0.17, 8, 16]} />
                    <Clay color={look.glasses.color} roughness={0.2} clearcoat={1} />
                  </mesh>
                  {/* Hair over the ears hides the arms of the glasses. */}
                  {!hair.overEars &&
                    SIDES.map((side) => (
                      <mesh key={side} geometry={kit.temple} scale={[side, 1, 1]}>
                        <Clay color={look.glasses!.color} roughness={0.2} clearcoat={1} />
                      </mesh>
                    ))}
                </>
              )}

              {/* A small Father Christmas hat, perched to one side of the hair */}
              {hat && (
                <group
                  position={[hat.side * 0.34, hair.crown + 0.1, 0.1]}
                  rotation={[0.1, 0, -hat.side * 0.34]}
                  scale={[hat.side, 1, 1]}
                >
                  <mesh castShadow geometry={kit.hat.cap}>
                    <meshStandardMaterial color={hat.cap} roughness={0.9} side={THREE.DoubleSide} />
                  </mesh>
                  <mesh castShadow geometry={kit.hat.band}>
                    <meshStandardMaterial color={hat.fur} roughness={1} />
                  </mesh>
                  <mesh castShadow geometry={kit.hat.bobble} position={kit.hat.bobbleAt}>
                    <meshStandardMaterial color={hat.fur} roughness={1} />
                  </mesh>
                </group>
              )}

              {/* A straw hat with a ribbon round it, set on top of the hair and tipped back a little */}
              {look.strawHat && cloth.straw && (
                <group position={[0, hair.crown - 0.36, -0.08]} rotation={[-0.2, 0, 0.06]} scale={1.13}>
                  <mesh castShadow receiveShadow geometry={kit.strawHat.hat} material={cloth.straw} />
                  <mesh geometry={kit.strawHat.band}>
                    <meshStandardMaterial color={look.strawHat.band} roughness={0.7} side={THREE.DoubleSide} />
                  </mesh>
                </group>
              )}
            </Merged>
          </group>
        </group>

        {/* The body, with everything worn on it */}
        <Merged exact>
          <mesh receiveShadow geometry={kit.neck} position={[0, -0.72, -0.04]} material={skin} />

          {/* A Christmas jumper, with a ribbed neck and hem */}
          <mesh castShadow receiveShadow geometry={short ? kit.shortJumper : torso.jumper} material={cloth.body} />
          <mesh castShadow geometry={short ? kit.shortHem : torso.hem} material={cloth.hem} />

          {/* A jacket, worn open over it. A woolly collar and lapels are in their own colour, and a
              scarf takes the collar's place. */}
          {jacket && cloth.coat && (
            <>
              <mesh castShadow receiveShadow geometry={torso.jacket.body} material={cloth.coat} />
              <mesh castShadow geometry={torso.jacket.edges} material={cloth.coat} />
              <mesh castShadow geometry={torso.jacket.lapels} material={cloth.fleece ?? cloth.coat} />
              {!scarf && <mesh castShadow geometry={torso.jacket.collar} material={cloth.fleece ?? cloth.coat} />}
              <mesh geometry={torso.jacket.zip}>
                <meshStandardMaterial color={jacket.metal} metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh geometry={torso.jacket.studs}>
                <meshStandardMaterial color={jacket.metal} metalness={0.75} roughness={0.3} />
              </mesh>
            </>
          )}
          <mesh position={[0, -1, -0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.94, 1]} material={cloth.collar}>
            <torusGeometry args={[0.285, 0.062, 14, 56]} />
          </mesh>

          {/* A striped scarf, knotted at the front with two tails */}
          {scarf && cloth.scarfWrap && cloth.scarfTail && (
            <group>
              <mesh
                castShadow
                position={[0, -0.97, -0.01]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[1, 0.98, 0.9]}
                material={cloth.scarfWrap}
              >
                <torusGeometry args={[0.37, 0.15, 18, 64]} />
              </mesh>
              {/* Over a jacket, the knot and tails hang clear of its lapel. */}
              <group position={[scarf.side * 0.25, -1.06, jacket ? 0.5 : 0.4]}>
                <mesh castShadow scale={[1.15, 0.95, 0.75]} material={cloth.scarfTail}>
                  <sphereGeometry args={[0.15, 24, 18]} />
                </mesh>
                <mesh
                  castShadow
                  geometry={kit.scarfTail}
                  position={[0, -0.04, 0.05]}
                  rotation={[-0.07, 0, scarf.side * 0.08]}
                  scale={[1.05, 1, 0.42]}
                  material={cloth.scarfTail}
                />
                <mesh
                  castShadow
                  geometry={kit.scarfTail}
                  position={[scarf.side * 0.05, -0.03, 0.01]}
                  rotation={[-0.05, 0, scarf.side * 0.42]}
                  scale={[1, 0.68, 0.4]}
                  material={cloth.scarfTail}
                />
              </group>
            </group>
          )}

          <mesh castShadow geometry={kit.hips} scale={bottoms.baggy ? [1.14, 1, 1.18] : undefined} material={cloth.seat} />
          {/* A skirt flares out from under the jumper, over the tops of the legs. */}
          {bottoms.kind === "skirt" && (
            <mesh
              castShadow
              geometry={kit.skirt}
              position={[0, short ? -2.22 : -2.46, 0]}
              scale={[1, short ? 1.39 : 1, 0.7]}
              material={cloth.bottoms}
            />
          )}
        </Merged>

        {/* The arms hang from the shoulders, and bend at the elbow. */}
        {SIDES.map((side, index) => {
          const arm = arms[index];
          return (
            <group
              key={side}
              ref={(node) => {
                shoulders.current[index] = node;
              }}
              position={[side * 0.63 * broad, -1.35, 0]}
            >
              <mesh castShadow geometry={torso.sleeve} scale={[full, 1, full]} material={cloth.sleeve} />
              <group
                ref={(node) => {
                  elbows.current[index] = node;
                }}
                position={[0, -0.6, 0]}
              >
                <Merged exact>
                  <mesh castShadow geometry={torso.foreSleeve} scale={[full, 1, full]} material={cloth.sleeve} />
                  <mesh
                    castShadow
                    geometry={kit.cuff}
                    position={[0, -0.47, 0]}
                    scale={[wrist, 1, wrist]}
                    material={cloth.cuff}
                  />
                  {arm === "free" ? (
                    <group position={[0, -0.69, 0]} rotation={[0, 0, Math.PI]} scale={[side * 0.98, 0.98, 0.98]}>
                      <mesh castShadow scale={[1, 1.08, 0.5]} material={skin}>
                        <sphereGeometry args={[0.205, 32, 32]} />
                      </mesh>
                      {FINGERS.map(([x, y, length, lean]) => (
                        <mesh key={lean} castShadow position={[x, y, 0]} rotation={[0, 0, lean]} material={skin}>
                          <capsuleGeometry args={[0.056, length, 10, 18]} />
                        </mesh>
                      ))}
                    </group>
                  ) : (
                    // A hand that holds another closes into a round mitt, its thumb over the top. The
                    // two lie side by side, one a little in front.
                    <group
                      position={[0, -0.69, arm.front ? 0.09 : -0.07]}
                      rotation={[0, 0, Math.PI]}
                      scale={[side * 0.98, 0.98, 0.98]}
                    >
                      <mesh castShadow scale={[0.96, 1.1, 0.8]} material={skin}>
                        <sphereGeometry args={[0.205, 32, 32]} />
                      </mesh>
                      <mesh castShadow position={[-0.15, 0.03, 0.07]} rotation={[0, 0, 0.5]} material={skin}>
                        <capsuleGeometry args={[0.062, 0.1, 10, 18]} />
                      </mesh>
                    </group>
                  )}
                </Merged>
              </group>
            </group>
          );
        })}

        {/* The legs swing from the hips. */}
        {SIDES.map((side, index) => (
          <group
            key={side}
            ref={(node) => {
              legs.current[index] = node;
            }}
            position={[side * 0.34, HIP, 0]}
          >
            <Merged exact>
              {bottoms.kind === "shorts" ? (
                <>
                  <mesh castShadow geometry={kit.shortsLeg} position={[0, -2.72 - HIP, 0]} scale={[1, 1, 1.2]} material={cloth.bottoms} />
                  <mesh castShadow geometry={kit.leg} position={[0, -3.1 - HIP, 0]} material={skin} />
                </>
              ) : bottoms.kind === "skirt" ? (
                <group position={[0, -2.72 - HIP, 0]}>
                  <mesh castShadow geometry={kit.bareLeg} material={skin} />
                  {/* Stockings to above the knee, with a wide band at the top and a narrow one under it */}
                  {cloth.stocking && cloth.stockingBand && (
                    <>
                      <mesh castShadow geometry={kit.stocking} material={cloth.stocking} />
                      <mesh geometry={kit.stockingBand} material={cloth.stockingBand} />
                      <mesh
                        geometry={kit.stockingBand}
                        position={[0, -0.365, 0]}
                        scale={[0.955, 0.42, 0.955]}
                        material={cloth.stockingBand}
                      />
                    </>
                  )}
                </group>
              ) : (
                // Oversized jeans are wide all the way down, and long enough to sit on the shoes.
                <mesh
                  castShadow
                  geometry={bottoms.baggy ? kit.baggyLeg : kit.trouserLeg}
                  position={[0, -2.72 - HIP, 0]}
                  scale={[1, 1, 1.12]}
                  material={cloth.bottoms}
                />
              )}

              <group position={[side * 0.02, FLOOR - HIP, -0.03]} rotation={[0, side * 0.22, 0]}>
                <mesh castShadow geometry={kit.sole}>
                  <Clay color={shoes.sole} roughness={0.7} clearcoat={0} />
                </mesh>
                <mesh castShadow geometry={kit.trainer}>
                  <Clay color={shoes.upper} roughness={0.5} clearcoat={0.15} />
                </mesh>
                {[
                  [0.3, 0.27],
                  [0.268, 0.34],
                  [0.236, 0.41],
                ].map(([y, z]) => (
                  <mesh key={z} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}>
                    <capsuleGeometry args={[0.014, 0.2, 6, 12]} />
                    <Clay color={shoes.laces} roughness={0.6} clearcoat={0} />
                  </mesh>
                ))}
              </group>
            </Merged>
          </group>
        ))}
      </group>
    </group>
  );
}

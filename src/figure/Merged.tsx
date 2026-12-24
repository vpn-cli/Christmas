import { useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Things that never move against each other, drawn as a few meshes instead of dozens: each is given
// its place and its colour point by point, and those with the same kind of surface are joined. What
// is inside is put together as usual, joined before it is first seen, and then let go. It is looked
// at once, so nothing in it may come later, and it holds only meshes with one material each.
type Part = {
  key: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  // Made here, and so let go here.
  made: boolean;
  cast: boolean;
  receive: boolean;
};

type Surface = THREE.MeshPhysicalMaterial;

// Surfaces are matt, soft or shiny. On something small and far away that is near enough to how each
// was made for nobody to tell, and it leaves fewer kinds to draw.
function finish(surface: Surface, exact: boolean) {
  const { roughness, clearcoat = 0, clearcoatRoughness = 0 } = surface;
  if (exact) return { roughness, clearcoat, clearcoatRoughness: clearcoat ? clearcoatRoughness : 0 };
  if (clearcoat >= 0.3) return { roughness: 0.32, clearcoat: 0.65, clearcoatRoughness: 0.35 };
  return { roughness: roughness >= 0.65 ? 0.86 : 0.58, clearcoat: 0, clearcoatRoughness: 0 };
}

// A surface with something of its own is kept as it is, and only joined with others that share it.
const special = (surface: Surface) =>
  Boolean(!surface.isMeshStandardMaterial || surface.sheen || surface.metalness || surface.alphaMap || surface.transparent);

// Where a shape is mirrored, its triangles are turned over again, so they still face outward.
function turnOver(index: THREE.BufferAttribute) {
  for (let corner = 0; corner < index.count; corner += 3) {
    const second = index.getX(corner + 1);
    index.setX(corner + 1, index.getX(corner + 2));
    index.setX(corner + 2, second);
  }
}

function gather(root: THREE.Object3D, exact: boolean): Part[] {
  root.updateWorldMatrix(true, true);
  const home = root.matrixWorld.clone().invert();
  const groups = new Map<string, { shapes: THREE.BufferGeometry[]; surface: Surface; own: boolean; mesh: THREE.Mesh }>();

  root.traverse((node) => {
    const mesh = node as THREE.Mesh<THREE.BufferGeometry, Surface>;
    if (!mesh.isMesh) return;
    const surface = mesh.material;
    const own = special(surface);
    const kind = own
      ? [surface.uuid]
      : [
          ...Object.values(finish(surface, exact)),
          surface.map?.uuid ?? "",
          surface.side,
          surface.emissive.getHexString(),
        ];
    const key = [...kind, mesh.castShadow, mesh.receiveShadow].join("|");

    const shape = mesh.geometry.clone();
    const points = shape.getAttribute("position").count;
    if (!shape.index) shape.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: points }, (_, i) => i), 1));
    const place = mesh.matrixWorld.clone().premultiply(home);
    shape.applyMatrix4(place);
    const pictured = surface.map || surface.alphaMap;
    const kept = ["position", "normal", ...(pictured ? ["uv"] : []), ...(surface.vertexColors ? ["color"] : [])];
    for (const name of Object.keys(shape.attributes)) if (!kept.includes(name)) shape.deleteAttribute(name);
    if (!own) {
      const before = shape.getAttribute("color");
      const colors = new Float32Array(points * 3);
      const { r, g, b } = surface.color;
      for (let i = 0; i < points; i++) {
        colors[i * 3] = r * (before?.getX(i) ?? 1);
        colors[i * 3 + 1] = g * (before?.getY(i) ?? 1);
        colors[i * 3 + 2] = b * (before?.getZ(i) ?? 1);
      }
      shape.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    }
    if (place.determinant() < 0) turnOver(shape.index!);

    const group = groups.get(key);
    if (group) group.shapes.push(shape);
    else groups.set(key, { shapes: [shape], surface, own, mesh });
  });

  return [...groups].map(([key, { shapes, surface, own, mesh }]) => {
    const { clearcoat, clearcoatRoughness, roughness } = finish(surface, exact);
    const look = {
      vertexColors: true,
      roughness,
      map: surface.map,
      side: surface.side,
      emissive: surface.emissive?.clone(),
      emissiveIntensity: surface.emissiveIntensity,
    };
    const geometry = shapes.length > 1 ? mergeGeometries(shapes) : shapes[0];
    if (shapes.length > 1) shapes.forEach((shape) => shape.dispose());
    const material = own
      ? surface
      : clearcoat
        ? new THREE.MeshPhysicalMaterial({ ...look, clearcoat, clearcoatRoughness })
        : new THREE.MeshStandardMaterial(look);
    return { key, geometry, material, made: !own, cast: mesh.castShadow, receive: mesh.receiveShadow };
  });
}

export function Merged({
  exact = false,
  children,
}: {
  // Keeps every surface just as it was made, for what is seen from close by.
  exact?: boolean;
  children: React.ReactNode;
}) {
  const root = useRef<THREE.Group>(null);
  const [parts, setParts] = useState<Part[] | null>(null);

  useLayoutEffect(() => {
    if (root.current) setParts(gather(root.current, exact));
  }, [exact]);
  useLayoutEffect(
    () => () =>
      parts?.forEach(({ geometry, material, made }) => {
        geometry.dispose();
        if (made) material.dispose();
      }),
    [parts]
  );

  // What was inside is let go without being disposed of: some of its surfaces are still in use, and
  // none of it has been near the graphics card.
  if (!parts) {
    return (
      <group ref={root} dispose={null}>
        {children}
      </group>
    );
  }
  return parts.map(({ key, geometry, material, cast, receive }) => (
    <mesh key={key} geometry={geometry} material={material} castShadow={cast} receiveShadow={receive} />
  ));
}

import * as THREE from "three";

// Shapes are made in a worker, and can only leave it as plain numbers. These two turn anything that
// holds geometries, however deep inside, into plain numbers and back.
type Flat = {
  isParcel: true;
  attributes: [name: string, array: THREE.TypedArray, itemSize: number][];
  index: THREE.TypedArray | null;
};

// `moved` collects the numbers' memory, which is handed over and not copied.
export function pack(value: unknown, moved: ArrayBuffer[]): unknown {
  if (value instanceof THREE.BufferGeometry) {
    const attributes = Object.entries(value.attributes as Record<string, THREE.BufferAttribute>).map(
      ([name, attribute]) => [name, attribute.array, attribute.itemSize] as Flat["attributes"][number]
    );
    const index = value.index?.array ?? null;
    for (const array of [...attributes.map(([, array]) => array), index]) {
      if (array && !moved.includes(array.buffer as ArrayBuffer)) moved.push(array.buffer as ArrayBuffer);
    }
    return { isParcel: true, attributes, index } satisfies Flat;
  }
  if (Array.isArray(value)) return value.map((item) => pack(item, moved));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pack(item, moved)]));
  }
  return value;
}

export function unpack(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(unpack);
  if (!value || typeof value !== "object") return value;
  if (!("isParcel" in value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unpack(item)]));
  }
  const { attributes, index } = value as Flat;
  const geometry = new THREE.BufferGeometry();
  for (const [name, array, itemSize] of attributes) {
    geometry.setAttribute(name, new THREE.BufferAttribute(array, itemSize));
  }
  if (index) geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

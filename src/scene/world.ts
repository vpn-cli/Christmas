import * as THREE from "three";

// The planet's map, painted beforehand by /bake.html: a picture for large screens, and one half as
// large each way for phones. It is unpacked off the main thread where the browser can do that.
export async function loadMap(small: boolean): Promise<THREE.Texture> {
  const file = `${import.meta.env.BASE_URL}world/${small ? "map-small" : "map"}.webp`;
  const texture = await unpack(file).catch(() => new THREE.TextureLoader().loadAsync(file));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = small ? 4 : 8;
  return texture;
}

async function unpack(file: string) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`The map came back as ${response.status}.`);
  const picture = await createImageBitmap(await response.blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const texture = new THREE.Texture(picture);
  // It is turned over already.
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

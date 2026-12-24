import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

// A soft studio built from light panels, so no image has to be downloaded: what shiny things
// reflect, and most of the light on everything. Each panel faces the middle.
const PANELS: { light: number; at: [number, number, number]; wide: number; tall: number; color: string }[] = [
  { light: 2.4, at: [0, 5, 3], wide: 8, tall: 4, color: "#fff6e8" },
  { light: 1.5, at: [-5, 1, 3], wide: 3, tall: 6, color: "#ffffff" },
  { light: 1.1, at: [5, 0, 2], wide: 3, tall: 6, color: "#ffe9d6" },
  { light: 1.3, at: [0, -5, 3], wide: 9, tall: 4, color: "#fff0dc" },
  { light: 1, at: [0, 0.5, 8], wide: 8, tall: 5, color: "#ffffff" },
];

export function Studio() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useLayoutEffect(() => {
    const room = new THREE.Scene();
    const sheet = new THREE.PlaneGeometry();
    const panels = PANELS.map(({ light, at, wide, tall, color }) => {
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
      material.color.set(color).multiplyScalar(light);
      const panel = new THREE.Mesh(sheet, material);
      panel.position.set(...at);
      panel.scale.set(wide, tall, 1);
      panel.lookAt(0, 0, 0);
      room.add(panel);
      return material;
    });
    const maker = new THREE.PMREMGenerator(gl);
    const target = maker.fromScene(room);
    scene.environment = target.texture;
    scene.environmentIntensity = 1.1;
    maker.dispose();
    sheet.dispose();
    panels.forEach((material) => material.dispose());
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  return null;
}

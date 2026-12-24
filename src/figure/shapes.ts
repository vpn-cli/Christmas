import type { Order, Shapes } from "./build";
import { unpack } from "./parcel";

// The figures' shapes, made in a worker, so that the front of the card stays lively while they are
// worked out. Where there is no worker to be had, they are made here instead.
export async function loadShapes(order: Order): Promise<Shapes> {
  try {
    return await fromWorker(order);
  } catch {
    const { build } = await import("./build");
    return build(order);
  }
}

function fromWorker(order: Order) {
  return new Promise<Shapes>((resolve, reject) => {
    const worker = new Worker(new URL("./build.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event) => {
      worker.terminate();
      resolve(unpack(event.data) as Shapes);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      worker.terminate();
      reject(new Error("The shapes could not be made in a worker."));
    };
    worker.postMessage(order);
  });
}

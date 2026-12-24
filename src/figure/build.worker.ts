import { build, type Order } from "./build";
import { pack } from "./parcel";

const worker = self as unknown as {
  onmessage: ((event: MessageEvent<Order>) => void) | null;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};

worker.onmessage = (event) => {
  const moved: ArrayBuffer[] = [];
  worker.postMessage(pack(build(event.data), moved), moved);
};

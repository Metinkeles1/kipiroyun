/** Phaser ve Three.js sahnelerinin ortak girişleri. Her işlev, dinlemeyi bitiren işlevi döndürür. */
export type Point = { x: number; y: number };
export type PointerKind = "click" | "pointerdown" | "pointermove" | "pointerup" | "pointercancel" | "pointerleave";

/** Tuvaldeki dokunma ve fare olayları, sahne koordinatlarıyla. */
export function onPointer(canvas: HTMLElement, type: PointerKind, size: () => { width: number; height: number }, handler: (point: Point, event: PointerEvent) => void) {
  const listener = (event: Event) => {
    const pointer = event as PointerEvent;
    const box = canvas.getBoundingClientRect();
    // Oran sayfadaki gerçek boyuttan alınır; tarayıcı yakınlaştırılsa da dokunulan yer kaymaz.
    const { width, height } = size();
    handler({ x: ((pointer.clientX - box.left) * width) / box.width, y: ((pointer.clientY - box.top) * height) / box.height }, pointer);
  };
  canvas.addEventListener(type, listener);
  return () => canvas.removeEventListener(type, listener);
}

/** Düğme veya bağlantı odaktayken tuşlar onlara kalır. */
export function onKeys(handler: (event: KeyboardEvent) => void, type: "keydown" | "keyup" = "keydown") {
  const listener = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.key === "Enter" || event.key === " ") && (event.target as Element).closest?.("a, button")) return;
    handler(event);
  };
  window.addEventListener(type, listener);
  return () => window.removeEventListener(type, listener);
}

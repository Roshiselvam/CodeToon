// Shared memory channel that lets a worker pause until the user types a line.
// Needs a cross-origin isolated page (see vite.config.js).

const HEADER_BYTES = 8;
const MAX_LINE_BYTES = 65536;

export function canBlockForInput() {
  return (
    typeof SharedArrayBuffer !== "undefined" &&
    typeof window !== "undefined" &&
    window.crossOriginIsolated === true
  );
}

export function createInputChannel() {
  const sab = new SharedArrayBuffer(HEADER_BYTES + MAX_LINE_BYTES);
  const control = new Int32Array(sab, 0, 2);
  const data = new Uint8Array(sab, HEADER_BYTES);
  const encoder = new TextEncoder();

  return {
    sab,

    // Send one typed line (a newline is added)
    sendLine(text) {
      const bytes = encoder.encode(`${text}\n`).slice(0, MAX_LINE_BYTES);
      data.set(bytes);
      Atomics.store(control, 1, bytes.length);
      Atomics.store(control, 0, 1);
      Atomics.notify(control, 0);
    },

    // Tell the program there is no more input (Ctrl+D)
    sendEof() {
      Atomics.store(control, 0, 2);
      Atomics.notify(control, 0);
    },
  };
}
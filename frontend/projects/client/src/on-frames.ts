/** Com os quadros parados há este tempo, o relógio assume. */
const STALLED_MS = 60;
const TIMER_MS = 33;

/**
 * Chama `draw` a cada quadro, com `performance.now()`. Alguns navegadores seguram os quadros com a página à vista:
 * nesse caso ela continua por um timer. Devolve como parar.
 */
export function onFrames(draw: (now: number) => void): () => void {
  let last = performance.now();
  let isOver = false;
  const run = () => draw((last = performance.now()));
  const loop = () => {
    run();
    if (!isOver) frame = requestAnimationFrame(loop);
  };
  let frame = requestAnimationFrame(loop);
  const timer = setInterval(() => {
    if (performance.now() - last > STALLED_MS) run();
  }, TIMER_MS);
  return () => {
    isOver = true;
    cancelAnimationFrame(frame);
    clearInterval(timer);
  };
}

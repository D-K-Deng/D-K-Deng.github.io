// Let the browser paint the scroll position before building the next part.
export function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => window.setTimeout(resolve, 0));
  });
}

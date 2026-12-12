// Keep the response light. The interactive exhibits and the music controls
// have their own feedback, including the signature's travelling ripple.
const reduceFlashes = matchMedia("(prefers-reduced-motion: reduce)");
let lastBurst = -Infinity;
document.addEventListener("click", (event) => {
  if (
    reduceFlashes.matches ||
    !event.detail ||
    event.timeStamp - lastBurst < 360 ||
    event.target.closest(".continuum, .sound-dock, input, select, textarea")
  )
    return;

  lastBurst = event.timeStamp;
  const ring = document.createElement("span");
  ring.ariaHidden = "true";
  Object.assign(ring.style, {
    position: "fixed",
    left: event.clientX - 34 + "px",
    top: event.clientY - 34 + "px",
    width: "68px",
    height: "68px",
    background: "repeating-conic-gradient(var(--primary) 0deg 4deg, transparent 4.5deg 36deg)",
    maskImage: "radial-gradient(circle, transparent 46%, black 48% 66%, transparent 68%)",
    pointerEvents: "none",
    zIndex: 9999,
  });
  document.body.append(ring);
  ring.animate(
    [
      { transform: "scale(.22)", opacity: 0.85 },
      { transform: "scale(.78)", opacity: 0.6, offset: 0.48 },
      { transform: "scale(1)", opacity: 0 },
    ],
    { duration: 430, easing: "cubic-bezier(.15,.63,.34,1)" },
  ).onfinish = () => ring.remove();
});

import { createContext, useLayoutEffect, useRef, useState } from "react";
import "./IntroScreen.css";

export const IntroSession = createContext(null);

export default function IntroScreen({ logoRef, onComplete }) {
  const dialogRef = useRef(null);
  const [position, setPosition] = useState(null);
  const [creditAbove, setCreditAbove] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const logo = logoRef.current;
    const root = document.documentElement;
    const body = document.body;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const previousOverflow = [root.style.overflow, body.style.overflow];
    const previousFocus = document.activeElement;
    let disposed = false;
    let finished = false;
    let reducedTimer;

    const finishHeroLogo = () => {
      // Complete the covered logo reveal before handing over to the same image.
      for (const element of [logo, logo?.parentElement]) {
        element?.getAnimations().forEach((animation) => animation.finish());
      }
    };

    const finish = () => {
      if (disposed || finished) return;
      finished = true;
      finishHeroLogo();
      dialog.close();
      onComplete();
    };

    const alignLogo = () => {
      if (disposed || !logo?.complete || !logo.naturalWidth) return;
      const { left, top, width, height } = logo.getBoundingClientRect();
      if (width && height) {
        setPosition({ left, top, width, height });
        setCreditAbove(top + height + 28 + 57 > window.innerHeight && top > 101);
      }
    };

    const onAnimationEnd = (event) => {
      if (event.target === dialog && event.animationName === "muse-intro-out") {
        finish();
      } else if (event.animationName === "muse-intro-progress") {
        finishHeroLogo();
        setLeaving(true);
      }
    };

    const updateMotion = () => {
      window.clearTimeout(reducedTimer);
      if (motion.matches) reducedTimer = window.setTimeout(finish, 800);
    };

    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    dialog.showModal();
    alignLogo();
    const observer = new ResizeObserver(alignLogo);
    if (logo) observer.observe(logo);
    const hero = logo?.closest("#hero-section");
    if (hero) observer.observe(hero);
    logo?.addEventListener("load", alignLogo);
    window.addEventListener("resize", alignLogo);
    window.visualViewport?.addEventListener("resize", alignLogo);
    document.fonts.ready.then(alignLogo);
    dialog.addEventListener("animationend", onAnimationEnd);
    motion.addEventListener("change", updateMotion);
    updateMotion();
    const fallbackTimer = window.setTimeout(finish, 4000);

    return () => {
      disposed = true;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(reducedTimer);
      observer.disconnect();
      logo?.removeEventListener("load", alignLogo);
      window.removeEventListener("resize", alignLogo);
      window.visualViewport?.removeEventListener("resize", alignLogo);
      dialog.removeEventListener("animationend", onAnimationEnd);
      motion.removeEventListener("change", updateMotion);
      if (dialog.open) dialog.close();
      root.style.overflow = previousOverflow[0];
      body.style.overflow = previousOverflow[1];
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [logoRef, onComplete]);

  return (
    <dialog
      ref={dialogRef}
      className="muse-intro"
      data-leaving={leaving || undefined}
      aria-label="Welcome to JT Muse, presented by LGS JT IT Society"
      onCancel={(event) => event.preventDefault()}
    >
      {position && (
        <>
          <div className="muse-intro-logo" style={position}>
            <img src="/assets/images/logo.png" alt="JT Muse" fetchPriority="high" />
          </div>
          <div
            className="muse-intro-caption"
            data-above={creditAbove || undefined}
            style={{
              left: position.left + position.width / 2,
              top: creditAbove ? position.top - 28 : position.top + position.height + 28,
            }}
          >
            <div className="muse-intro-credit">
              <span className="muse-intro-presented">Presented by</span>
              <img src="/assets/images/it-society-logo.jpg" alt="" width="32" height="32" />
              <span>LGS JT IT Society</span>
            </div>
            <div className="muse-intro-track" aria-hidden="true">
              <span />
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}

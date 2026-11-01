import { createContext, useLayoutEffect, useRef, useState } from "react";
import "./IntroScreen.css";

export const IntroSession = createContext(null);

const INTRO_DELAY = 400;
const INTRO_DURATION = 1800;
const FADE_DURATION = 800;

export default function IntroScreen({
  logoRef,
  onComplete,
  eventLogo,
  eventName,
  presenterLogo,
  presenterName,
}) {
  const dialogRef = useRef(null);
  const [position, setPosition] = useState(null);
  const [creditAbove, setCreditAbove] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== "function") {
      onComplete();
      return;
    }
    const logo = logoRef.current;
    const root = document.documentElement;
    const body = document.body;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const previousOverflow = [root.style.overflow, body.style.overflow];
    const previousGutter = root.style.scrollbarGutter;
    const previousPadding = root.style.paddingRight;
    const gutterWidth = window.innerWidth - root.clientWidth;
    const rootPadding = parseFloat(getComputedStyle(root).paddingRight) || 0;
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

    const keepAtTop = () => {
      if (window.scrollX || window.scrollY) {
        window.scrollTo({ left: 0, top: 0, behavior: "instant" });
      }
      alignLogo();
    };

    const onAnimationEnd = (event) => {
      if (event.target === dialog && event.animationName === "muse-intro-out") {
        finish();
      }
    };

    const onAnimationStart = (event) => {
      if (event.target === dialog && event.animationName === "muse-intro-out") {
        finishHeroLogo();
        dialog.dataset.leaving = "true";
      }
    };

    const updateMotion = () => {
      window.clearTimeout(reducedTimer);
      if (motion.matches) reducedTimer = window.setTimeout(finish, 800);
    };

    // Keep the page's content width while letting the modal cover the gutter.
    root.style.paddingRight = `${rootPadding + gutterWidth}px`;
    root.style.scrollbarGutter = "auto";
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    window.addEventListener("scroll", keepAtTop, { passive: true });
    dialog.showModal();
    keepAtTop();
    const observer = new ResizeObserver(alignLogo);
    if (logo) observer.observe(logo);
    const hero = logo?.closest("#hero-section");
    if (hero) observer.observe(hero);
    logo?.addEventListener("load", alignLogo);
    window.addEventListener("resize", alignLogo);
    window.visualViewport?.addEventListener("resize", alignLogo);
    document.fonts.ready.then(alignLogo);
    dialog.addEventListener("animationend", onAnimationEnd);
    dialog.addEventListener("animationstart", onAnimationStart);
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
      window.removeEventListener("scroll", keepAtTop);
      window.visualViewport?.removeEventListener("resize", alignLogo);
      dialog.removeEventListener("animationend", onAnimationEnd);
      dialog.removeEventListener("animationstart", onAnimationStart);
      motion.removeEventListener("change", updateMotion);
      if (dialog.open) dialog.close();
      root.style.overflow = previousOverflow[0];
      body.style.overflow = previousOverflow[1];
      root.style.scrollbarGutter = previousGutter;
      root.style.paddingRight = previousPadding;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [logoRef, onComplete]);

  return (
    <dialog
      ref={dialogRef}
      className="muse-intro"
      data-ready={position ? "true" : undefined}
      aria-label={`${eventName}, presented by ${presenterName}`}
      style={{
        "--intro-delay": `${INTRO_DELAY}ms`,
        "--intro-duration": `${INTRO_DURATION}ms`,
        "--intro-fade-duration": `${FADE_DURATION}ms`,
      }}
      onCancel={(event) => event.preventDefault()}
    >
      {position && (
        <>
          <div className="muse-intro-logo" style={position}>
            <img src={eventLogo} alt={eventName} loading="eager" fetchPriority="high" />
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
              <img src={presenterLogo} alt="" width="32" height="32" />
              <span>{presenterName}</span>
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

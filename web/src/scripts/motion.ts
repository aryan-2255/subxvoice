// Scrolling and the one entrance every section shares. Lenis gives the page an even, weighted
// scroll; GSAP's ticker drives it, the letter field and ScrollTrigger from a single frame loop, so
// nothing on the page ever runs a frame behind the scroll.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { startField } from "./field";
import { startSheet } from "./sheet";

gsap.registerPlugin(ScrollTrigger, SplitText);

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startMotion() {
  // The test page prints the letter sheet with words on their own paper; the home page still cuts holes.
  const draw = document.body.dataset.letters === "sheet" ? startSheet() : startField();

  let lenis: Lenis | null = null;
  if (!still) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: { offset: -72 } });
    lenis.on("scroll", ScrollTrigger.update);
  }
  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
    draw(performance.now());
  });
  gsap.ticker.lagSmoothing(0);

  if (still) return;

  // Headings rise into place a line at a time, each line from behind its own edge.
  document.fonts.ready.then(() => {
    for (const h of document.querySelectorAll<HTMLElement>("[data-rise]")) {
      const split = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "line" });
      gsap.from(split.lines, {
        yPercent: 105,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.09,
        scrollTrigger: { trigger: h, start: "top 88%", once: true },
      });
    }
    // Everything else marked to appear: a soft fade up, in reading order.
    ScrollTrigger.batch("[data-appear]", {
      start: "top 90%",
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.06 }),
    });
    ScrollTrigger.refresh();
  });
}

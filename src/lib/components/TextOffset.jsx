import { useEffect, useRef } from "react";

const MATRIX = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ心永円龍雨電気光空天中大小上下ΞΣΔΨΩλπφ";

const randomMatrixChar = () =>
  MATRIX[Math.floor(Math.random() * MATRIX.length)];

const ENGLISH = "abcdefghijklmnopqrstuvwxyz"

const randomEnglishChar = () =>
  ENGLISH[Math.floor(Math.random() * ENGLISH.length)];

export default function TextOffset({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    const target = children;
    let raf;
    // tickrate is ms between character changes
    const TICKRATE = 60;
    // delay is ms of scrambling before the first char settles
    const DELAY = 150;
    // stagger is ms between each char settling
    const STAGGER = 60;
    // max ms one frame can count so lag pauses it instead of skipping ahead
    const MAX_STEP = 20;
    const totalTime = DELAY + target.length * STAGGER;

    // englishtime is ms before cycling english characters after the matrix characters
    const ENGLISH_TIME = 180;

    let elapsed = 0;
    let prevNow = null;
    let lastUpdate = -Infinity;

    const frame = (now) => {
      // count elapsed time ourselves instead of using a start time
      if (prevNow === null) prevNow = now;
      elapsed += Math.min(now - prevNow, MAX_STEP);
      prevNow = now;

      const done = elapsed >= totalTime;

      if (!done) raf = requestAnimationFrame(frame);

      // skip the frame if the tickrate hasn't passed yet
      if (!done && now - lastUpdate < TICKRATE) return;
      lastUpdate = now;

      
      const output = [...target]
        .map((char, i) => {
          const settleAt = DELAY + i * STAGGER;
          if (elapsed >= settleAt) return char;
          if (elapsed >= settleAt - ENGLISH_TIME) return randomEnglishChar();
          return randomMatrixChar();
        })
        .join("");

      // the element can already be gone when the page changes; just stop
      if (!ref.current) return cancelAnimationFrame(raf);
      ref.current.textContent = output;
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [children]);

  return <span ref={ref}>{children}</span>
}
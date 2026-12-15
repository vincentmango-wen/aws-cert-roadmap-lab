"use client";

import { useEffect, useRef } from "react";
import styles from "./QuestionHero.module.css";

const heroCopy = {
  ja: {
    label: "収録問題数",
    unit: "問",
    tagline: "問題は順次追加中",
  },
  en: {
    label: "Question bank",
    unit: "questions",
    tagline: "More questions are on the way.",
  },
  zh: {
    label: "題庫總題數",
    unit: "題",
    tagline: "題庫持續增加中",
  },
} as const;

type QuestionHeroTotalProps = {
  count: number;
  locale: keyof typeof heroCopy;
};

const COUNT_UP_MS = 650;

export function QuestionHeroTotal({ count, locale }: QuestionHeroTotalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const animatedRef = useRef<HTMLSpanElement>(null);
  const { label, unit, tagline } = heroCopy[locale];

  useEffect(() => {
    const card = cardRef.current;
    const value = valueRef.current;
    const animated = animatedRef.current;
    if (!card || !value || !animated) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    let frame: number | undefined;
    let startedAt: number | undefined;
    let started = false;
    let observer: IntersectionObserver | undefined;

    const finishCount = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      value.removeAttribute("data-question-counting");
      animated.textContent = "";
    };

    const tick = (now: number) => {
      startedAt ??= now;
      const progress = Math.min((now - startedAt) / COUNT_UP_MS, 1);
      if (reducedMotion.matches || progress === 1) {
        finishCount();
        return;
      }
      const eased = 1 - (1 - progress) ** 2.2;
      animated.textContent = String(Math.round(count * eased));
      frame = window.requestAnimationFrame(tick);
    };

    const begin = () => {
      if (started || reducedMotion.matches) return;
      started = true;
      observer?.disconnect();
      card.setAttribute("data-question-count-motion", "");
      if (count <= 0) return;

      // The server-rendered numeral stays in the accessibility tree and sets the width.
      animated.textContent = "0";
      value.setAttribute("data-question-counting", "");
      frame = window.requestAnimationFrame(tick);
    };

    const handlePreferenceChange = () => {
      if (!reducedMotion.matches) return;
      observer?.disconnect();
      card.removeAttribute("data-question-count-motion");
      finishCount();
    };

    reducedMotion.addEventListener("change", handlePreferenceChange);

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) begin();
      }, { threshold: 0.2 });
      observer.observe(card);
    } else {
      begin();
    }

    return () => {
      observer?.disconnect();
      reducedMotion.removeEventListener("change", handlePreferenceChange);
      card.removeAttribute("data-question-count-motion");
      finishCount();
    };
  }, [count]);

  return (
    <div className={styles.total}>
      <div className={styles.card} data-question-hero-total="" ref={cardRef}>
        <span className={styles.label}>{label}</span>
        <strong className={styles.count}>
          <span className={styles.numeral} ref={valueRef}>
            <span className={styles.staticNumber} data-question-count-static="">{count}</span>
            <span className={styles.animatedNumber} data-question-count-animated="" aria-hidden="true" ref={animatedRef} />
          </span>
          <span className={styles.unit}>{locale === "en" && count === 1 ? "question" : unit}</span>
        </strong>
      </div>
      <p className={styles.tagline}>{tagline}</p>
    </div>
  );
}

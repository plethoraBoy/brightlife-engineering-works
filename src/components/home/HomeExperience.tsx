"use client";

/* eslint-disable react-hooks/set-state-in-effect -- Browser-only capability state is read after mount. */

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { scenes, systems, type SystemId } from "@/lib/content";
import {
  detectQuality,
  hasWebGL,
  prefersReducedMotion,
  sceneState,
  type Quality,
} from "@/three/sceneState";
import type { HomeSceneApi } from "@/three/HomeScene";
import "./home.css";

const HomeScene = dynamic(() => import("@/three/HomeScene"), { ssr: false });

const LEVELS: { label: string; value: number }[] = [
  { label: "G", value: 0 },
  { label: "01", value: 1 },
  { label: "02", value: 2 },
  { label: "03", value: 3 },
  { label: "04", value: 4 },
  { label: "05", value: 5 },
  { label: "R", value: 6 },
];

function StaticElevation() {
  return (
    <div className="stage__fallback" role="img" aria-label="Axonometric drawing of the building showing six engineering systems">
      <svg viewBox="0 0 900 760" fill="none">
        <g stroke="#1a1b18" strokeWidth="1.1" opacity="0.75">
          <path d="M450 120 760 275 450 430 140 275Z" />
          <path d="M140 275v310l310 155 310-155V275" />
          <path d="M450 430v310" />
          <path d="M450 120v310" opacity="0.35" />
        </g>
        <g stroke="#1a1b18" strokeWidth="0.8" opacity="0.32">
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${140 + i * 62} ${275 + i * 31}v310`} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${760 - i * 62} ${275 + i * 31}v310`} />
          ))}
        </g>
        <g stroke="#a64e2e" strokeWidth="1.6">
          <path d="M450 430 760 275M450 430 140 275M450 430v310" />
        </g>
        <g fill="none" strokeWidth="2">
          <circle cx="450" cy="430" r="7" fill="#b37b2e" />
          <circle cx="610" cy="352" r="6" fill="#3e6e63" stroke="none" />
          <circle cx="300" cy="356" r="6" fill="#44618c" stroke="none" />
          <circle cx="520" cy="560" r="6" fill="#a24b36" stroke="none" />
          <circle cx="380" cy="540" r="6" fill="#6e5b7e" stroke="none" />
          <circle cx="450" cy="182" r="6" fill="#5d6b74" stroke="none" />
        </g>
        <g fill="#1a1b18" fontFamily="monospace" fontSize="13" letterSpacing="2">
          <text x="40" y="700">EXTERNAL / COMPLETE ENVELOPE</text>
          <text x="660" y="700">FIG. 00</text>
          <text x="40" y="52">BRIGHTLIFE / SYSTEM AXONOMETRIC</text>
        </g>
      </svg>
    </div>
  );
}

export default function HomeExperience() {
  const [active, setActive] = useState<SystemId | null>(null);
  const [floor, setFloor] = useState<number | null>(null);
  const [exploded, setExploded] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [quality, setQuality] = useState<Quality>("high");
  const [reduced, setReduced] = useState(false);
  const [storyIndex, setStoryIndex] = useState(0);
  const [scrollActive, setScrollActive] = useState(false);
  const [paused, setPaused] = useState(false);

  const storyRef = useRef<HTMLElement>(null);
  const apiRef = useRef<HomeSceneApi | null>(null);

  useEffect(() => {
    const ok = hasWebGL();
    const q = detectQuality();
    const motion = prefersReducedMotion();
    // Environment detection depends on the browser, so it resolves after mount.
    setWebgl(ok);
    setQuality(q);
    setReduced(motion);
    sceneState.reduced = motion;
    sceneState.quality = q;
    if (!ok) setReady(true);
    const failsafe = window.setTimeout(() => setReady(true), 9000);
    return () => window.clearTimeout(failsafe);
  }, []);

  const clear = useCallback(() => {
    setActive(null);
    setFloor(null);
  }, []);

  const select = useCallback((id: SystemId) => {
    setActive((current) => (current === id ? null : id));
    setFloor(null);
  }, []);

  const onReady = useCallback(() => setReady(true), []);

  const reset = useCallback(() => {
    setActive(null);
    setFloor(null);
    setExploded(false);
    apiRef.current?.reset();
  }, []);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      if (cancelled) return;
      const story = storyRef.current;
      if (!story) return;

      const context = gsap.context(() => {
        ScrollTrigger.create({
          trigger: story,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            sceneState.progress = self.progress;
            const index = Math.min(
              scenes.length - 1,
              Math.floor(self.progress * scenes.length),
            );
            setStoryIndex((current) => (current === index ? current : index));
            setScrollActive((current) => (current ? current : true));
            setPaused((current) => (current ? false : current));
          },
          onEnter: () => {
            setScrollActive(true);
            setPaused(false);
          },
          onEnterBack: () => {
            setScrollActive(true);
            setPaused(false);
          },
          onLeave: () => {
            sceneState.progress = 1;
            setScrollActive(false);
            setStoryIndex(scenes.length - 1);
            setPaused(true);
          },
          onLeaveBack: () => {
            sceneState.progress = 0;
            setScrollActive(false);
            setStoryIndex(0);
            setPaused(false);
          },
        });
      }, story);

      cleanup = () => context.revert();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const goToScene = (index: number) => {
    const story = storyRef.current;
    if (!story) return;
    const span = story.offsetHeight - window.innerHeight;
    const top = story.offsetTop + ((index + 0.5) / scenes.length) * span;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };

  const activeSystem = active ? systems.find((system) => system.id === active) : null;

  return (
    <>
      <div className={`stage${ready ? " is-ready" : ""}`}>
        <div className="stage__canvas">
          {webgl ? (
            <HomeScene
              activeSystem={active}
              focusedFloor={floor}
              exploded={exploded}
              quality={quality}
              reduced={reduced}
              scrollActive={scrollActive}
              paused={paused}
              apiRef={apiRef}
              onSelect={select}
              onClear={clear}
              onReady={onReady}
            />
          ) : (
            <StaticElevation />
          )}
        </div>

        <p className="sr-only">
          Interactive 3D model of a six-storey building with electrical, security, network,
          fire, automation and MEP systems. Use the system buttons to inspect each discipline.
        </p>

        {!ready && (
          <div className="loader" role="status" aria-live="polite">
            <span className="loader__mark" aria-hidden="true">
              <span />
              <span />
            </span>
            <p className="mono loader__label">Preparing the architectural model</p>
            <span className="loader__bar" aria-hidden="true">
              <span />
            </span>
          </div>
        )}
      </div>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__grid">
          <div className="hero__head">
            <p className="label">
              <span className="label__index">BL / 01</span>
              <span className="label__line" aria-hidden="true" />
              Engineering works, Chennai
            </p>
            <h1 className="h1 hero__title" id="hero-title">
              The building,
              <br />
              <span className="serif-em">made legible.</span>
            </h1>
            <p className="lede hero__lede">
              Electrical, security, network, fire, automation and MEP —
              surveyed, installed and maintained as one coordinated
              environment.
            </p>
          </div>

          <div className="hero__status">
            <p className="mono">Site model / 06 systems</p>
            <p className="mono">Chennai, IN</p>
            <p className="mono hero__status-live">
              <i aria-hidden="true" />
              Live geometry
            </p>
          </div>
        </div>

        <nav className="hero__rail" aria-label="Inspect a building system">
          <span className="mono hero__rail-title">Systems</span>
          {systems.map((system) => (
            <button
              key={system.id}
              type="button"
              className={`hero__system${active === system.id ? " is-active" : ""}`}
              aria-pressed={active === system.id}
              onClick={() => select(system.id)}
            >
              <span className="mono hero__system-index">{system.index}</span>
              <span className="hero__system-name">{system.short}</span>
              <span className="hero__system-dot" style={{ background: system.color }} aria-hidden="true" />
            </button>
          ))}
        </nav>

        <div className="hero__dock">
          <div className="hero__readout" aria-live="polite">
            {activeSystem ? (
              <>
                <p className="mono hero__readout-meta">
                  System {activeSystem.index} / {activeSystem.floor}
                </p>
                <h2 className="h3 hero__readout-title">{activeSystem.name}</h2>
                <p className="hero__readout-copy">{activeSystem.tagline}</p>
                <ul className="hero__readout-list">
                  {activeSystem.deliverables.slice(0, 4).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <Link className="link-arrow hero__readout-link" href={`/services#${activeSystem.id}`}>
                  Open the specimen <span aria-hidden="true">↗</span>
                </Link>
              </>
            ) : (
              <>
                <p className="mono hero__readout-meta">Interactive model</p>
                <p className="hero__readout-copy hero__readout-copy--idle">
                  Drag to orbit. Select a system to bring it forward, or open a
                  level to see how the services are coordinated.
                </p>
                <Link className="link-arrow hero__readout-link" href="/services">
                  Enter the laboratory <span aria-hidden="true">↗</span>
                </Link>
              </>
            )}
          </div>

          <div className="hero__controls">
            <div className="hero__levels" role="group" aria-label="Inspect a building level">
              <span className="mono hero__controls-label">Levels</span>
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  className={`hero__level${floor === level.value ? " is-active" : ""}`}
                  aria-pressed={floor === level.value}
                  aria-label={
                    level.value === 6 ? "Roof plant" : level.value === 0 ? "Ground floor" : `Floor ${level.label}`
                  }
                  onClick={() => {
                    setFloor((current) => (current === level.value ? null : level.value));
                    setActive(null);
                  }}
                >
                  {level.label}
                </button>
              ))}
            </div>

            <div className="hero__buttons">
              <button
                type="button"
                className={`hero__button${exploded ? " is-active" : ""}`}
                aria-pressed={exploded}
                onClick={() => setExploded((value) => !value)}
              >
                Exploded
              </button>
              <button type="button" className="hero__button" onClick={reset}>
                Reset view
              </button>
              <div className="hero__zoom">
                <button
                  type="button"
                  className="hero__zoom-button"
                  aria-label="Zoom out"
                  onClick={() => apiRef.current?.zoom(1.16)}
                >
                  −
                </button>
                <button
                  type="button"
                  className="hero__zoom-button"
                  aria-label="Zoom in"
                  onClick={() => apiRef.current?.zoom(0.86)}
                >
                  +
                </button>
              </div>
            </div>
            <p className="mono hero__hint">
              Drag to orbit · scroll to follow the build
            </p>
          </div>
        </div>

        <span className="hero__scroll" aria-hidden="true">
          <span />
          Scroll
        </span>
      </section>

      <section className="story" ref={storyRef} aria-label="The building, disassembled">
        <div className="story__sticky">
          <div className="story__panels">
            {scenes.map((scene, index) => (
              <article
                key={scene.id}
                className={`story__panel${storyIndex === index ? " is-active" : ""}`}
                aria-hidden={storyIndex !== index}
              >
                <p className="label story__label">
                  <span className="label__index">
                    {String(index + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}
                  </span>
                  <span className="label__line" aria-hidden="true" />
                  {scene.label}
                </p>
                <h2 className="h2 story__title">{scene.title}</h2>
                <p className="lede story__copy">{scene.copy}</p>
                <p className="mono story__meta">{scene.meta}</p>
              </article>
            ))}
          </div>

          <nav className="story__progress" aria-label="Scroll scenes">
            {scenes.map((scene, index) => (
              <button
                key={scene.id}
                type="button"
                className={`story__progress-item${storyIndex === index ? " is-active" : ""}`}
                aria-current={storyIndex === index ? "step" : undefined}
                onClick={() => goToScene(index)}
              >
                <span className="mono story__progress-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="story__progress-label mono">{scene.label}</span>
                <span className="story__progress-line" aria-hidden="true" />
              </button>
            ))}
          </nav>

          <a className="story__skip mono" href="#work">
            Continue to the work <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>
    </>
  );
}

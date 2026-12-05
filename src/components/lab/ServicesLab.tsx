"use client";

/* eslint-disable react-hooks/set-state-in-effect -- Browser-only capability and hash state are read after mount. */

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { systems, type SystemId } from "@/lib/content";
import { detectQuality, hasWebGL, prefersReducedMotion, type Quality } from "@/three/sceneState";
import type { SpecimenApi } from "@/three/SpecimenScene";
import "./lab.css";

const SpecimenScene = dynamic(() => import("@/three/SpecimenScene"), { ssr: false });

export default function ServicesLab() {
  const [active, setActive] = useState<SystemId>("electrical");
  const [exploded, setExploded] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [quality, setQuality] = useState<Quality>("high");
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SpecimenApi | null>(null);

  useEffect(() => {
    const ok = hasWebGL();
    const motion = prefersReducedMotion();
    setWebgl(ok);
    setQuality(detectQuality());
    setReduced(motion);
    if (!ok) setReady(true);

    const applyHash = () => {
      const id = window.location.hash.replace("#", "") as SystemId;
      if (systems.some((system) => system.id === id)) {
        setActive(id);
        setExploded(false);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);

    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    const failsafe = window.setTimeout(() => setReady(true), 9000);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(failsafe);
    };
  }, []);

  const choose = useCallback((id: SystemId) => {
    setActive(id);
    setExploded(false);
    window.history.replaceState(null, "", `#${id}`);
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const system = systems.find((item) => item.id === active) ?? systems[0];

  return (
    <section className="lab__bench" aria-label="Specimen viewer">
      <div className="lab__stage-wrap">
        <div className="lab__stage" ref={stageRef}>
          <div className="lab__stage-top">
            <p className="mono">
              Specimen <span className="lab__accent">{system.index}</span> / 06
            </p>
            <p className="mono lab__live">
              <i aria-hidden="true" />
              Model live
            </p>
          </div>

          <div className="lab__canvas">
            {webgl ? (
              <SpecimenScene
                active={active}
                exploded={exploded}
                reduced={reduced}
                quality={quality}
                paused={paused}
                autoRotate={autoRotate}
                apiRef={apiRef}
                onReady={onReady}
              />
            ) : (
              <div className="lab__fallback" role="img" aria-label={`Diagram of a ${system.specimen}`}>
                <span className="lab__fallback-index">{system.index}</span>
                <span className="lab__fallback-name">{system.specimen}</span>
                <span className="mono">3D viewer unavailable — specifications listed alongside</span>
              </div>
            )}

            {!ready && webgl && (
              <div className="lab__loader" role="status" aria-live="polite">
                <span className="mono">Mounting specimen</span>
                <span className="lab__loader-bar" aria-hidden="true">
                  <span />
                </span>
              </div>
            )}
          </div>

          <div className="lab__stage-bottom">
            <div className="lab__subject">
              <p className="mono">Subject</p>
              <p>{system.specimen}</p>
            </div>
            <div className="lab__stage-actions">
              <button
                type="button"
                className={`lab__explode${exploded ? " is-active" : ""}`}
                aria-pressed={exploded}
                onClick={() => setExploded((value) => !value)}
              >
                {exploded ? "Assemble" : "Exploded view"}
              </button>
              <button
                type="button"
                className="lab__explode"
                aria-label="Zoom out"
                onClick={() => apiRef.current?.zoom(1.2)}
              >
                −
              </button>
              <button
                type="button"
                className="lab__explode"
                aria-label="Zoom in"
                onClick={() => apiRef.current?.zoom(0.83)}
              >
                +
              </button>
              <button
                type="button"
                className={`lab__explode${autoRotate ? " is-active" : ""}`}
                aria-pressed={autoRotate}
                onClick={() => setAutoRotate((value) => !value)}
              >
                Auto-rotate
              </button>
              <button type="button" className="lab__explode" onClick={() => apiRef.current?.reset()}>
                Reset view
              </button>
              <button
                type="button"
                className="lab__explode"
                onClick={() => {
                  const stage = stageRef.current;
                  if (!stage) return;
                  if (document.fullscreenElement) {
                    void document.exitFullscreen();
                  } else {
                    void stage.requestFullscreen?.();
                  }
                }}
              >
                Full-screen
              </button>
            </div>
          </div>

          <p className="mono lab__hint">
            Drag to rotate · shift-drag to pan · Ctrl + scroll or + / − to zoom · auto-orbit resumes on release
          </p>
        </div>
      </div>

      <div className="lab__panel" ref={panelRef}>
        <nav className="lab__index" aria-label="Choose a specimen">
          <p className="mono lab__index-title">Index / 06</p>
          {systems.map((item) => (
            <button
              key={item.id}
              id={item.id}
              type="button"
              className={`lab__index-item${active === item.id ? " is-active" : ""}`}
              aria-pressed={active === item.id}
              onClick={() => choose(item.id)}
            >
              <span className="mono lab__index-number">{item.index}</span>
              <span className="lab__index-name">{item.name}</span>
              <span className="lab__index-state mono">
                {active === item.id ? "Mounted" : "Stored"}
              </span>
            </button>
          ))}
        </nav>

        <article className="lab__sheet" aria-live="polite">
          <p className="label">
            <span className="label__index">{system.index}</span>
            <span className="label__line" aria-hidden="true" />
            {system.floor}
          </p>
          <h2 className="h2 lab__title">{system.name}</h2>
          <p className="serif-em lab__tagline">{system.tagline}</p>
          <p className="lede lab__summary">{system.summary}</p>

          <div className="lab__specs">
            <section aria-labelledby="lab-scope-title">
              <h3 className="mono lab__spec-title" id="lab-scope-title">
                Scope of work
              </h3>
              <ul className="lab__list">
                {system.deliverables.map((item) => (
                  <li key={item}>
                    <span className="lab__list-dot" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="lab-parts-title">
              <h3 className="mono lab__spec-title" id="lab-parts-title">
                Specimen parts
              </h3>
              <ol className="lab__parts">
                {system.components.map((item, index) => (
                  <li key={item}>
                    <span className="mono">{String(index + 1).padStart(2, "0")}</span>
                    {item}
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <div className="lab__sheet-foot">
            <span className="mono">
              {system.deliverables.length} scope items / {system.components.length} parts
            </span>
            <Link className="link-arrow" href="/contact">
              Request a survey <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}

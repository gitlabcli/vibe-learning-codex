import { useState } from "react";
import type { Lesson } from "../src/lesson-schema";

const tones = ["slate", "cyan", "blue", "violet", "green"];

export function Routes({ routes }: { routes: NonNullable<Lesson["routes"]> }) {
  const [route, setRoute] = useState(0);
  const [index, setIndex] = useState(0);
  const { label, nodes } = routes[route];
  return <section className="route-panel">
    {routes.length > 1 ? <div className="segments" role="group" aria-label="切换流程">
      {routes.map((item, i) => <button key={i} type="button" aria-pressed={route === i}
        onClick={() => { setRoute(i); setIndex(0); }}>{item.label}</button>)}
    </div> : <h2>{label}</h2>}
    <div className="route-layout">
      <ol aria-label={label}>
        {nodes.map((node, i) => <li key={i} data-tone={node.tone ?? tones[i % tones.length]}>
          {i > 0 && <div className="connector" data-active={i === index}><span>{node.via}</span></div>}
          <button type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>
            <strong>{node.name}</strong>{node.role && <span>{node.role}</span>}
          </button>
        </li>)}
      </ol>
      <div>
        <div className="frame-notes" aria-live="polite">
          {nodes.map((node, i) => <article key={i} aria-hidden={index !== i}>
            <h3>{i + 1} / {nodes.length}　{node.name}</h3>
            <p>{node.detail}</p>
          </article>)}
        </div>
        <div className="playback">
          <button type="button" className="button" disabled={!index} onClick={() => setIndex(index - 1)}>上一个</button>
          <button type="button" className="button" onClick={() => setIndex((index + 1) % nodes.length)}>
            {index === nodes.length - 1 ? "回到起点" : "下一个"}
          </button>
        </div>
      </div>
    </div>
  </section>;
}

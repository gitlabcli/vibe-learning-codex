import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../src/lesson-schema";
import { Visual } from "./visual";
import { Cells } from "./walkthrough";

type Scene = Lesson["scenes"][number];

function AngularMomentum() {
  const [radius, setRadius] = useState(100);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const rotor = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  // Two equal point masses at radius r: I = 2mr², with fixed L = Iω.
  const inertia = (radius / 100) ** 2;
  const speed = 1 / inertia;

  useEffect(() => {
    if (!rotor.current) return;
    const spin = rotor.current.animate(
      [{ transform: "rotate(0turn)" }, { transform: "rotate(1turn)" }],
      { duration: 6000, iterations: Infinity },
    );
    animation.current = spin;
    return () => spin.cancel();
  }, []);

  useEffect(() => {
    const spin = animation.current;
    if (!spin) return;
    spin.updatePlaybackRate(speed);
    if (paused) spin.pause();
    else spin.play();
  }, [paused, speed]);

  return (
    <div className="spin-model">
      <div className="orbit" aria-hidden="true">
        <div className="rotor" ref={rotor} style={{ width: radius + "%" }} />
      </div>
      <div>
        <div className="model-heading">
          <h3>俯视模型</h3>
          <button type="button" className="button" onClick={() => setPaused(!paused)}>
            {paused ? "播放" : "暂停"}
          </button>
        </div>
        <p className="muted">两颗等质量小球绕同一轴旋转。假设合外力矩为零，拖动滑块模拟收拢和展开。</p>
        <label>
          <span className="model-heading">旋转半径 <b>{radius}%</b></span>
          <input type="range" min="50" max="100" step="5" value={radius}
            onChange={event => setRadius(event.currentTarget.valueAsNumber)} />
        </label>
        <div className="model-values">
          <span>转动惯量 <b>{Number((inertia * 100).toFixed(2))}%</b></span>
          <span>转速 <b>{Number(speed.toFixed(2))} 倍</b></span>
        </div>
        <p className="muted">相对初始值，I ∝ r²，ω ∝ 1/r²。小球模型只说明趋势，人体还包含躯干等质量。</p>
      </div>
    </div>
  );
}

export function SceneView({ scene, image, openSource }: {
  scene: Scene;
  image?: string;
  openSource: (url: string) => void;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const { photo, illustration } = scene;
  const display = [photo?.url, image].find(src => src && !failed.includes(src));
  const source = photo?.source ?? (photo?.pageId && "https://commons.wikimedia.org/?curid=" + photo.pageId);
  return (
    <section className="scene">
      {display && (
        <div className="photograph">
          <img src={display} alt={illustration?.alt ?? photo?.alt} referrerPolicy="no-referrer"
            onError={() => setFailed(previous => [...previous, display])} />
        </div>
      )}
      {scene.model === "angularMomentum" && <AngularMomentum />}
      <div className="scene-copy">
        <h2>{scene.title}</h2>
        <p className="observation">{scene.observation}</p>
        {scene.formula && <p className="formula">{scene.formula}</p>}
        <p>{scene.explanation}</p>
        {illustration && display && <small>{illustration.origin === "generated" ? "AI 示意图" : "用户提供的图片"}</small>}
        {illustration && !display && <small className="muted">本地插图不可用</small>}
        {photo && source && (
          <button
            type="button"
            className="photo-credit"
            onClick={() => openSource(source)}
          >
            {display ? photo.credit : "查看图片来源"} ↗
          </button>
        )}
      </div>
      {scene.visual && <Visual diagram={scene.visual} />}
    </section>
  );
}

export function Comparison({ data, position, onSelect }: { data: NonNullable<Lesson["comparison"]>; position?:number; onSelect?:(n:number)=>void }) {
  const [local, setLocal] = useState(0);
  const selected=position??local;
  const setSelected=onSelect??setLocal;
  const scenario = data.scenarios?.[selected];
  return (
    <section className="decision">
    {scenario && <div className="segments" role="group" aria-label="选择使用场景">
      {data.scenarios?.map((item, index) => (
        <button key={index} aria-pressed={index === selected} onClick={() => setSelected(index)}>{item.label}</button>
      ))}
    </div>}
    <table className="comparison" aria-label="逐项对照">
      <thead>
        <tr>
          <th scope="col">比较维度</th>
          {data.columns.map((name, index) => <th key={index} data-best={scenario?.column === index} scope="col">{name}</th>)}
        </tr>
      </thead>
      <tbody>
        {data.rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">{row.label}</th>
            {row.values.map((value, column) => (
              <td key={column} data-best={scenario?.column === column}><span>{data.columns[column]}</span>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {scenario && <p role="status"><strong>{data.columns[scenario.column]}</strong>　{scenario.why}</p>}
    </section>
  );
}

export function ReadingSteps({ lesson }: { lesson: Lesson }) {
  const [selected, setSelected] = useState(0);
  if (lesson.flow.length > 1) {
    return (
      <section className="steps-browser">
        <div role="group" aria-label="选择步骤">
          {lesson.flow.map((item, index) => (
            <button key={index} aria-pressed={index === selected} onClick={() => setSelected(index)}>
              <span>{index + 1}</span>{item.title}
            </button>
          ))}
        </div>
        <div className="frame-notes" aria-live="polite">
          {lesson.flow.map((item, index) => (
            <article key={index} aria-hidden={selected !== index}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              <Cells step={item} />
              {Object.entries(item.variables).map(([key, value]) => <p key={key}><b>{key}</b> {value}</p>)}
              {item.output && <pre className="step-output">{item.output}</pre>}
              {item.recovery && <p className="recovery">{item.recovery}</p>}
            </article>
          ))}
        </div>
      </section>
    );
  }
  return (
    <ol className={lesson.kind === "tutorial" ? "reading-steps tutorial" : "reading-steps"}>
      {lesson.flow.map((step, index) => (
        <li key={index}>
          <h3>{step.title}</h3>
          <p>{step.detail}</p>
          <Cells step={step} />
          {Object.entries(step.variables).map(([name, value]) => (
            <div className="fact" key={name}><strong>{name}</strong> {value}</div>
          ))}
          {step.output && <p className="step-output">{step.output}</p>}
          {step.recovery && <p className="recovery">{step.recovery}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Explanation({ lesson }: { lesson: Lesson }) {
  const [selected, setSelected] = useState(0);
  if (!lesson.concepts.length) return null;
  const comparison = lesson.kind === "comparison";
  const entries = lesson.concepts.map(({ name, role, relation }, index) => (
    <div key={index}>
      <dt>{name}</dt>
      <dd>{role}{relation && <p>{relation}</p>}</dd>
    </div>
  ));

  if (lesson.code) {
    return (
      <details className="supporting-notes">
        <summary>{lesson.kind === "cli" ? "命令用法与注意事项" : "相关原理"}</summary>
        <dl className="explanation">{entries}</dl>
      </details>
    );
  }
  if (!comparison && lesson.concepts.length > 1) {
    return <section className="concepts">
      <div className="concept-map" role="group" aria-label={lesson.title + "的组成"}>
        <strong>{lesson.title}</strong>
        <div>
          {lesson.concepts.map((item, index) => (
            <button type="button" key={index} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <div className="frame-notes" aria-live="polite">
        {lesson.concepts.map((item, index) => <div key={index} aria-hidden={selected !== index}>
          <h3>{item.name}</h3>
          <p>{item.role}</p>
          {item.relation && <p className="muted">{item.relation}</p>}
        </div>)}
      </div>
    </section>;
  }
  return (
    <dl className={comparison ? "comparison-notes" : "explanation"}>{entries}</dl>
  );
}

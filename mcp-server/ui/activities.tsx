import { Visual } from "./visual";
import { compose, presentation } from "../src/planner";
import type { Snapshot } from "../src/engine";
import {
  useEffect,
  useReducer,
  useState,
  useRef,
  type CSSProperties,
} from "react";
import type { App } from "@modelcontextprotocol/ext-apps";
import {
  curve,
  initial,
  layouts,
  lengthOf,
  pipeline,

  restore,
  transition,
  type Activity,
  type Action,
  type Model,
} from "../src/engine";
import { Comparison } from "./lesson-content";
import { Walkthrough, LessonReference } from "./walkthrough";
import type { Lesson } from "../src/lesson-schema";

function Plot({
  data,
  a,
  update,
}: {
  data: Model<"plot">;
  a: number;
  update: (v: number) => void;
}) {
  const f = (x: number) => curve(data, a, x);
  const bound = Math.max(1, Math.abs(f(-3)), Math.abs(f(3)), Math.abs(data.b));
  const y = (v: number) => 140 - (110 * v) / bound;
  const points = Array.from({ length: 121 }, (_, i) =>
    [40 + 3 * i, y(f(i / 20 - 3))].join(","),
  ).join(" ");
  return (
    <div className="lab-grid">
      <svg
        viewBox="0 0 440 280"
        role="img"
        aria-label={"函数图像，系数 " + a + "，横坐标从负三到三"}
      >
        {[30, 85, 140, 195, 250].map((h) => (
          <line key={h} x1="40" y1={h} x2="400" y2={h} stroke="var(--line)" />
        ))}
        <path d="M40 140H410 M220 15V260" stroke="var(--muted)" />
        <g fill="currentColor" fontSize="15">
          <text x="36" y="162">
            −3
          </text>
          <text x="400" y="162">
            3
          </text>
          <text x="203" y="159">
            0
          </text>
          <text x="415" y="145">
            x
          </text>
          <text x="228" y="17">
            y
          </text>
          <text x="38" y="23">
            {+bound.toFixed(2)}
          </text>
          <text x="38" y="271">
            −{+bound.toFixed(2)}
          </text>
        </g>
        <polyline
          stroke="var(--accent)"
          strokeWidth="3"
          fill="none"
          points={points}
        />
        <circle cx="280" cy={y(f(1))} r="6" fill="var(--reply)" />
      </svg>
      <div className="inspector">
        <h2>
          y = {a}x{data.power === 2 ? "²" : ""} {data.b < 0 ? "−" : "+"}{" "}
          {Math.abs(data.b)}
        </h2>
        <label>
          系数 a　{a}
          <input
            type="range"
            min="-5"
            max="5"
            step="1"
            value={a}
            onChange={(e) => update(e.target.valueAsNumber)}
          />
        </label>
        <output>标记点 (1, {+f(1).toFixed(6)})</output>
        <p className="muted">横轴范围固定，纵轴随取值范围调整。</p>
      </div>
    </div>
  );
}

function Graph({
  d,
  path,
  at,
  move,
  choose,
  structure,
}: {
  d: Model<"graph">;
  path: number;
  at: number;
  move: (i: number) => void;
  choose: (n: number) => void;
  structure: boolean;
}) {
  const [zoom, setZoom] = useState(1);
  const { visits } = d.paths[path];
  const current = visits[at],
    node = d.nodes[current.node];
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = frame.current,
      selected = box?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!box || !selected) return;
    const top = selected.offsetTop;
    if (
      top < box.scrollTop ||
      top + selected.offsetHeight > box.scrollTop + box.clientHeight
    )
      box.scrollTop = Math.max(0, top - 48);
  }, [at, path, zoom]);
  return (
    <div className="graph">
      <div className="segments">
        {d.paths.length > 1 &&
          d.paths.map((p, i) => (
            <button key={i} aria-pressed={path === i} onClick={() => choose(i)}>
              {p.label}
            </button>
          ))}
        {visits.length > 4 && (
          <label>
            缩放{" "}
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            >
              <option value="1">适配</option>
              <option value="1.3">130%</option>
              <option value="1.6">160%</option>
            </select>
          </label>
        )}
      </div>
      <div className="lab-grid">
        <div
          ref={frame}
          className="node-map"
          tabIndex={0}
          aria-label="路径节点"
        >
          <ol style={{ width: zoom * 100 + "%", fontSize: zoom + "em" }}>
            {visits.map((v, i) => (
              <li key={i} data-past={i <= at}>
                {i > 0 && <div className="edge">↓　{v.via}</div>}
                <button
                  aria-current={at === i ? "step" : undefined}
                  onClick={() => move(i)}
                >
                  <b>{i + 1}</b>
                  <span>{d.nodes[v.node].name}</span>
                  <small>{d.nodes[v.node].role}</small>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <article className="inspector" aria-live="polite">
          <small>
            {structure ? "当前层级" : "当前节点"} · {at + 1} / {visits.length}
          </small>
          <h2>{node.name}</h2>
          <p>{node.detail}</p>
          {current.detail && <p>{current.detail}</p>}
          {current.state && (
            <dl>
              {Object.entries(current.state).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </article>
      </div>
    </div>
  );
}

function Exchange({
  d,
  at,
  move,
}: {
  d: Model<"exchange">;
  at: number;
  move: (n: number) => void;
}) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = ref.current,
      row = list?.children[at] as HTMLElement;
    if (
      list &&
      row &&
      (row.offsetTop < list.scrollTop ||
        row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
    )
      list.scrollTop = row.offsetTop;
  }, [at]);
  const msg = d.messages[at];
  return (
    <div className="lab-grid">
      <figure className="sequence">
        <div className="participants">
          <strong>{d.left}</strong>
          <strong>{d.right}</strong>
        </div>
        <ol className="lifelines" ref={ref}>
          {d.messages.map((m, i) => (
            <li key={i} data-from={m.from} data-active={i === at}>
              <button
                aria-current={at === i ? "step" : undefined}
                onClick={() => move(i)}
              >
                {m.label}
              </button>
            </li>
          ))}
        </ol>
      </figure>
      <article className="inspector" aria-live="polite">
        <small>
          {msg.from === "left"
            ? d.left + " → " + d.right
            : d.right + " → " + d.left}
        </small>
        <h2>{msg.label}</h2>
        <p>{msg.detail}</p>
      </article>
    </div>
  );
}

const rules = {
  trim: "去除首尾空白",
  lowercase: "转换小写",
  unique: "去除重复值",
  nonempty: "过滤空字符串",
};
export function Activities({
  lesson,
  app,
  connected,
  notify,
  onNode,
}: {
  lesson: Lesson;
  app: App;
  connected: boolean;
  notify: (s: string) => void;
  onNode: (s: string) => void;
}) {
  const list = lesson.activities!;
  const [s, dispatch] = useReducer(transition.bind(null, list), list, initial);
  const [busy, setBusy] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const pause = () => setEpoch(n => n + 1);
  const nodes = useRef<(HTMLElement | null)[]>([]);
  function jump(index: number) {
    pause();
    dispatch({type: "go", value: index});
    nodes.current[index]?.focus({preventScroll:true});
    nodes.current[index]?.scrollIntoView({block:"start"});
  }
  useEffect(() => onNode(list[s.current].objective), [s.current, list, onNode]);
  async function checkpoint(save: boolean) {
    pause();
    setBusy(true);
    try {
      const result = await app.callServerTool({
        name: "learning_session",
        arguments: {
          lessonId: lesson.lessonId,
          ...(save ? { checkpoint: s } : {}),
        },
      });
      if (result.isError) throw Error();
      if (!save) {
        const raw = (result.structuredContent as { checkpoint?: unknown })
          ?.checkpoint;
        if (!raw) {
          notify("还没有保存的学习记录。");
          return;
        }
        const saved = restore(list, raw);
        dispatch({ type: "restore", value: saved });
        jump(saved.current);
      }
      notify(save ? "已保存进度与答题记录。" : "已恢复学习现场。");
    } catch {
      notify("操作失败，请检查服务连接及课程版本。");
    } finally {
      setBusy(false);
    }
  }
  const groups = compose(list);
  return <div className="course">
    {connected && <div className="engine-head"><div>
      <button disabled={busy} onClick={() => checkpoint(false)}>恢复进度</button>
      <button disabled={busy} onClick={() => checkpoint(true)}>保存进度</button>
    </div></div>}
    {groups.length > 2 && <details className="outline"><summary>学习路径 · {groups.length} 个主题</summary>
      <nav className="lesson-path">{groups.map(({indices:[k]}) => <button key={k} onClick={()=>jump(k)}>{list[k].objective}</button>)}</nav>
    </details>}
    {groups.map(({indices,layout}) => <div className="study-group" key={indices[0]} data-composition={layout}>
      {indices.map(i => <div key={list[i].id} tabIndex={-1} ref={el => {nodes.current[i]=el;}}
        data-activity={list[i].id} data-depth={list[i].depth}
        onFocusCapture={()=>{if(i!==s.current) dispatch({type:"go",value:i})}}>
        <ActivityView list={list} i={i} item={s.items[i]} active={s.current===i} epoch={epoch}
          jump={jump} notify={notify} dispatch={action=>{
            dispatch({type:"go",value:i});
            dispatch(action);
          }} />
      </div>)}
    </div>)}
  </div>;
}

const relations = { partOf:"所属主题", causedBy:"原因", related:"关联", applies:"应用原理" };
function ActivityView({list,i,item,active,epoch,jump,notify,dispatch}: {
  list: Activity[]; i:number; item:Snapshot["items"][number]; active:boolean; epoch:number;
  jump:(n:number)=>void; notify:(s:string)=>void; dispatch:(action:Action)=>void;
}) {
  const a = list[i], d = a.data, {at,path,param,answers}=item;
  const [playing, play] = useState(false), [speed, setSpeed] = useState(1);
  const [split, setSplit] = useState(56);
  const [resetKey, resetView] = useState(0);
  const {medium:mode, interaction} = presentation(a);
  const total = lengthOf(d,path), last = at===total-1;
  const timed = interaction === "replay" && total>1;
  const answer = answers[answers.length-1];
  const stage = useRef<HTMLDivElement>(null);
  function send(action:Action) {play(false); dispatch(action)}
  const move = (value:number)=>send({type:"step",value});
  useEffect(()=>play(false),[epoch]);
  useEffect(()=>{if(!active) play(false)},[active]);
  useEffect(() => {
    if (!playing) return;
    if (last) {
      play(false);
      return;
    }
    const timer = window.setTimeout(
      () => dispatch({ type: "step", value: at + 1 }),
      1300 / speed,
    );
    return () => window.clearTimeout(timer);
  }, [playing, last, at, speed]);
  async function copy(source: string) {
    try {
      await navigator.clipboard.writeText(source);
      notify("已复制。");
    } catch {
      notify("请选中内容手动复制。");
    }
  }
  function view() {
    switch (d.type) {
      case "diagram":
        return <Visual diagram={d.diagram} position={at} onSelect={move}/>;
      case "text":
        return <p>{d.body}</p>;
      case "plot":
        return (
          <Plot
            data={d}
            a={param}
            update={(value) => send({ type: "param", value })}
          />
        );
      case "graph":
        return (
          <Graph
            d={d}
            path={path}
            at={at}
            move={move}
            choose={(value) => send({ type: "path", value })}
            structure={mode === "inspect"}
          />
        );
      case "exchange":
        return <Exchange d={d} at={at} move={move} />;
      case "trace":
        return (
          <>
            <div className="focus-controls">
              <label>
                代码宽度{" "}
                <input
                  type="range"
                  min="40"
                  max="64"
                  value={split}
                  onChange={(e) => setSplit(e.target.valueAsNumber)}
                />
              </label>
              {["代码", "状态"].map((title, k) => (
                <button
                  key={k}
                  onClick={() =>
                    stage.current
                      ?.querySelector<HTMLElement>(
                        k ? ".state-body" : ".source-code",
                      )
                      ?.focus()
                  }
                >
                  {title}
                </button>
              ))}
            </div>
            <Walkthrough
              code={{
                language: d.language,
                source: d.source,
                fields: d.fields ?? [],
                purpose: "",
              }}
              position={at}
              steps={d.steps}
              cli={false}
              onCopy={() => copy(d.source)}
              onStepChange={() => {}}
            />
            <div className="console-line">
              <b>累计输出</b>
              <pre>
                {d.steps
                  .slice(0, at + 1)
                  .flatMap((v) => (v.output === undefined ? [] : [v.output]))
                  .join("\n") || "暂无输出"}
              </pre>
            </div>
          </>
        );
      case "pipeline": {
        const frames = pipeline(d);
        return (
          <>
            <div className="segments">
              {["原始输入", ...d.rules.map((r) => rules[r])].map((name, k) => (
                <button key={k} aria-pressed={at === k} onClick={() => move(k)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="lab-grid">
              {[Math.max(at - 1, 0), at].map((n, k) => (
                <article key={k}>
                  <h3>
                    {k ? "当前结果" : "输入"} · {frames[n].length} 项
                  </h3>
                  <pre className="data-preview">
                    {JSON.stringify(frames[n], null, 2)}
                  </pre>
                </article>
              ))}
            </div>
          </>
        );
      }
      case "matrix":
        return <Comparison data={d} position={at} onSelect={move} />;
      case "terminal": {
        const c = d.cases[at];
        return (
          <>
            <div className="segments">
              {d.cases.map((v, k) => (
                <button aria-pressed={at === k} key={k} onClick={() => move(k)}>
                  {v.label}
                </button>
              ))}
            </div>
            <div className="terminal">
              <button
                className="button copy-button"
                onClick={() => copy(c.command)}
              >
                复制命令
              </button>
              <pre>{c.command}</pre>
              <small>预期输出 · {c.abnormal ? "异常" : "正常"}</small>
              <pre>{c.output}</pre>
            </div>
            <p className={c.abnormal ? "recovery" : "application"}>
              {c.explain}
            </p>
          </>
        );
      }
    }
  }
  const fields =
    d.type === "trace"
      ? d.fields
      : d.type === "terminal"
        ? d.cases[at].fields
        : undefined;
  return (
    <section
      className="engine"
      data-layout={mode} data-interaction={interaction} aria-label={layouts[mode]}
      style={{ "--split": split + "%" } as CSSProperties}
    >
      <h2>{a.objective}</h2>
      {a.links?.map((link,k) => {
        const target = list.findIndex(v => v.id === link.target);
        return <div className="segments" key={k}><button onClick={()=>jump(target)}>{relations[link.relation]} · {list[target].objective}</button>{link.why}</div>;
      })}
      {!!a.requires?.length && (
        <div className="segments" aria-label="前置知识">
          回看前置知识{" "}
          {a.requires.map((key) => {
            const n = list.findIndex((v) => v.id === key);
            return (
              <button key={key} onClick={() => jump(n)}>
                {list[n].objective}
              </button>
            );
          })}
        </div>
      )}
      <div className="stage" key={a.id + "-" + resetKey} ref={stage}>
        {view()}
      </div>
      {timed && (
        <div className="transport">
          <input
            type="range"
            min="0"
            max={total - 1}
            value={at}
            aria-label="定位步骤"
            onChange={(e) => move(e.target.valueAsNumber)}
          />
          <div>
            <output>
              {at + 1} / {total}
            </output>
            <button disabled={!at} onClick={() => move(at - 1)}>
              上一步
            </button>
            <button
              aria-pressed={playing}
              onClick={() => {
                if (last) move(0);
                play(!playing);
              }}
            >
              {playing ? "暂停" : last ? "重播" : "播放"}
            </button>
            <button disabled={last} onClick={() => move(at + 1)}>
              下一步
            </button>
            <select
              aria-label="播放速度"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              {[0.5, 1, 2].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {(total > 1 || d.type === "plot") && (
        <button
          className="restart"
          onClick={() => {
            send({ type: "reset" });
            setSpeed(1);
            setSplit(56);
            resetView((n) => n + 1);
          }}
        >
          重置演示
        </button>
      )}
      {!!fields?.length && (
        <LessonReference
          code={{ source: "", purpose: "", fields, language: "" }}
          cli={d.type === "terminal"}
          fields={[]}
          steps={[]}
        />
      )}
      {a.check && (
        <div className="quiz">
          {answers.length > 0 && (
            <small className="muted">
              作答 {answers.length} 次 ·{" "}
              {answer === a.check.answer ? "本题已答对" : "建议回看当前演示"}
            </small>
          )}
          <h3>{a.check.question}</h3>
          <div className="choices">
            {a.check.choices.map((c, k) => (
              <button
                key={k}
                className="choice"
                aria-pressed={answer === k}
                onClick={() => send({ type: "answer", value: k })}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div
            role="status"
            className="feedback scroll-region"
            data-answer={
              answer === undefined
                ? undefined
                : answer === a.check.answer
                  ? "correct"
                  : "incorrect"
            }
          >
            {answer === undefined
              ? "选择答案查看原因。"
              : (answer === a.check.answer ? "正确。" : "再想想。") +
                a.check.choices[answer].feedback}
          </div>
        </div>
      )}
    </section>
  );
}

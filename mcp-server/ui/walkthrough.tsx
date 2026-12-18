import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { common, createLowlight } from "lowlight";
import { locateStep, type Lesson } from "../src/lesson-schema";

type Step = Lesson["flow"][number];
type LessonCode = Lesson["code"];
type HighlightNode = ReturnType<typeof highlighter.highlight>["children"][number];

const highlighter = createLowlight(common);
const phaseLabels = {
  sync: "同步执行",
  queue: "队列处理",
  callback: "回调执行",
  result: "结果",
  concept: "概念",
};

function highlightedLines(source: string, language: string) {
  const name = language.trim().toLowerCase();
  if (!highlighter.registered(name)) return source.split("\n");

  let tokens: HighlightNode[];
  try {
    tokens = highlighter.highlight(name, source).children;
  } catch {
    return source.split("\n");
  }

  const lines: ReactNode[][] = [[]];

  function append(node: HighlightNode, classes: string[]) {
    if (node.type === "text") {
      const parts = node.value.split("\n");
      parts.forEach((part, index) => {
        if (index > 0) lines.push([]);
        if (!part) return;
        const line = lines[lines.length - 1];
        line.push(classes.length > 0 ? <span className={classes.join(" ")} key={line.length}>{part}</span> : part);
      });
    } else if (node.type === "element") {
      const ownClasses = node.properties.className;
      const nextClasses = Array.isArray(ownClasses) ? [...classes, ...ownClasses.map(String)] : classes;
      node.children.forEach((child) => append(child, nextClasses));
    }
  }

  tokens.forEach((node) => append(node, []));
  return lines;
}

function SourceCode({ code, cli, range, onCopy }: {
  cli: boolean;
  code: NonNullable<LessonCode>;
  range: ReturnType<typeof locateStep>;
  onCopy: () => void;
}) {
  const scrollBox = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => highlightedLines(code.source, code.language), [code.source, code.language]);

  const start = range?.start;
  const end = range?.end;
  // Follow only when the highlighted range leaves the local viewport.
  useLayoutEffect(() => {
    const box = scrollBox.current;
    if (!box || !start || !end) return;
    const rows = box.firstElementChild?.children;
    const first = rows?.[start - 1] as HTMLElement | undefined;
    const last = rows?.[end - 1] as HTMLElement | undefined;
    if (!first || !last) return;
    const top = first.offsetTop;
    const bottom = last.offsetTop + last.offsetHeight;
    const height = box.clientHeight;
    if (top >= box.scrollTop && bottom <= box.scrollTop + height) return;
    const context = Math.max(0, Math.min(height / 4, height - (bottom - top)));
    box.scrollTop = Math.max(0, top - context);
  }, [start, end, lines]);

  return (
    <div className="source-pane">
      <div className="reader-header">
        <h3>{cli ? "命令" : "源代码"} <small>{code.language}</small></h3>
        <button className="button copy-button" type="button" onClick={onCopy}>{cli ? "复制命令" : "复制代码"}</button>
      </div>
      <pre className="source-code scroll-region" ref={scrollBox} aria-label={cli ? "命令" : "源代码"} tabIndex={0}>
        <code style={{ "--line-digits": `${String(lines.length).length}ch` } as CSSProperties}>
          {lines.map((line, index) => (
            <span
              className="code-line"
              key={index}
              aria-current={start === index + 1 ? "step" : undefined}
              data-highlight={range && index + 1 >= range.start && index + 1 <= range.end}
            >
              <span className="line-number" aria-hidden="true">{index + 1}</span>
              <span className="line-body">{line}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export function Cells({ step }: { step: Step }) {
  if (!step.cells) return null;
  return <div className="cells" aria-label="有序数据">
    {step.cells.length === 0 ? "空" : step.cells.map((cell, i) =>
      <span key={i} data-active={step.focus?.includes(i)}><small>{i}</small>{cell}</span>)}
  </div>;
}

export function Walkthrough({ code, cli, steps, onStepChange, onCopy, abnormal, position, initialStep=0, onMove }: {
  initialStep?: number;
  position?: number;
  onMove?: (n:number)=>void;
  abnormal?: boolean;
  code: NonNullable<LessonCode>;
  cli: boolean;
  steps: Step[];
  onStepChange: (title: string,index:number) => void;
  onCopy: () => void;
}) {
  const [local, setLocal] = useState(initialStep);
  const stepIndex = position ?? local;
  const step = steps[stepIndex];
  const ranges = useMemo(() => {
    const lines = code.source.split("\n");
    return steps.map(item => locateStep(lines, item));
  }, [code.source, steps]);
  const range = ranges[stepIndex];
  const stateBody = useRef<HTMLDivElement>(null);
  const variables = Object.entries(step?.variables ?? {});

  function goTo(index: number) {
    if (index === stepIndex) {
      if (stateBody.current) stateBody.current.scrollTop = 0;
      return;
    }
    if(onMove) onMove(index); else setLocal(index);
    onStepChange(steps[index].title,index);
  }

  useLayoutEffect(() => {
    if (stateBody.current?.scrollTop) stateBody.current.scrollTop = 0;
  }, [stepIndex]);

  return (
    <section className="panel walkthrough" data-abnormal={abnormal}>
      {code.purpose && <p className="muted">{code.purpose}</p>}
      <div className={step ? "workspace dual-pane" : "workspace"}>
        <SourceCode code={code} cli={cli} range={range} onCopy={onCopy} />
        {step && (
          <div className="state-pane">
            <div className="reader-header">
              <h3>{cli ? "命令解析" : "执行状态"} <small>教学模拟</small></h3>
              <span className="step-number">{stepIndex + 1} / {steps.length}</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="执行步骤"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={stepIndex + 1}
            >
              <div className="progress-fill" style={{ transform: `scaleX(${(stepIndex + 1) / steps.length})` }} />
            </div>
            <div className="state-body scroll-region" ref={stateBody} aria-label="当前步骤详情" tabIndex={0}>
              <div className="state-title" role="status">
                {(step.phase || range || step.actor) && (
                  <div className="state-meta">
                    {step.actor && <strong>{step.actor}</strong>}
                    {step.phase && <span className="phase">{phaseLabels[step.phase]}</span>}
                    {range && <span>第 {range.start}{range.end !== range.start && "–" + range.end} 行</span>}
                  </div>
                )}
                <h4>{step.title}</h4>
              </div>
              <p className="muted">{step.detail}</p>
              <Cells step={step} />
              {variables.length > 0 && (
                <>
                  <h4 className="snapshot-title">当前值</h4>
                  <dl className="variables">
                    {variables.map(([name, value]) => (
                      <div className="variable" key={name} data-changed={stepIndex > 0 && steps[stepIndex - 1].actor === step.actor && steps[stepIndex - 1].variables[name] !== value}>
                        <dt>{name}</dt>
                        <dd>{stepIndex > 0 && steps[stepIndex - 1].actor === step.actor &&
                          Object.hasOwn(steps[stepIndex - 1].variables, name) &&
                          steps[stepIndex - 1].variables[name] !== value &&
                          <span className="muted">{steps[stepIndex - 1].variables[name]} → </span>}{value}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
              {step.output !== undefined && (
                <>
                  <h4 className="snapshot-title">本步输出</h4>
                  <pre className="step-output">{step.output || "空字符串"}</pre>
                </>
              )}
              {step.recovery && <p className="recovery">{step.recovery}</p>}
            </div>
          </div>
        )}
      </div>

      {step && position === undefined && (
        <div className="step-controls" role="group" aria-label="执行控制">
          <button className="button" type="button" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex === 0}>上一步</button>
          <button className="button reset" type="button" onClick={() => goTo(0)}>重置</button>
          <button className="button primary" type="button" onClick={() => goTo(stepIndex + 1)} disabled={stepIndex === steps.length - 1}>下一步</button>
        </div>
      )}
    </section>
  );
}

export function LessonReference({ code, fields, steps, abnormal, cli }: {
  abnormal?: boolean;
  cli?: boolean;
  code: LessonCode;
  fields: Lesson["outputFields"];
  steps: Step[];
}) {
  const stepOutputs = steps.flatMap((step, index) =>
    step.output === undefined ? [] : [{ step, number: index + 1 }],
  );

  return (
    <>
      {!!code?.fields.length && (
        <section className="panel">
          <h2>{cli ? "命令参数" : "逐项读懂这段代码"}</h2>
          <table className="token-table">
            <thead><tr><th scope="col">{cli ? "参数" : "字段或表达式"}</th><th scope="col">作用与结果</th></tr></thead>
            <tbody>{code.fields.map((field, index) => (
              <tr key={index}>
                <th scope="row"><code>{field.token}</code>
                  {field.value && <code className="token-value">{field.value}</code>}
                </th>
                <td>{field.meaning}{field.effect && <p className="muted">{field.effect}</p>}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}

      {(code?.expectedOutput !== undefined || code?.outputNote || fields.length > 0 || stepOutputs.length > 0) && (
        <section className="panel">
          <h2>{abnormal === undefined ? "" : abnormal ? "异常示例 · " : "正常示例 · "}{code?.actual ? "实际输出" : "预期输出"}与解析</h2>
          {code?.expectedOutput !== undefined && (
            <pre className="expected-output scroll-region" aria-label="完整输出" tabIndex={0}>{code.expectedOutput || "空字符串"}</pre>
          )}
          {code?.outputNote && <p className={abnormal ? "recovery" : "muted"}>{code.outputNote}</p>}
          {fields.length > 0 && (
            <dl className="result-fields">
              {fields.map((field, index) => (
                <div key={index}>
                  <dt><code>{field.field}{field.unit ? ` (${field.unit})` : ""}</code></dt>
                  <dd>{field.meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {stepOutputs.length > 0 && (
            <details className="supporting-notes">
              <summary>逐步查看输出</summary>
              <ol className="output-steps scroll-region" aria-label="各步骤的输出" tabIndex={0}>
                {stepOutputs.map(({ step, number }) => (
                  <li key={number} value={number}>
                    <span>{step.title}</span>
                    <code>{step.output || "空字符串"}</code>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      )}
    </>
  );
}

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { common, createLowlight } from "lowlight";
import type { Lesson } from "../src/lesson-schema";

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

function SourceCode({ code, activeLine, onCopy }: {
  code: NonNullable<LessonCode>;
  activeLine?: number;
  onCopy: () => void;
}) {
  const scrollBox = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => highlightedLines(code.source, code.language), [code.source, code.language]);

  useLayoutEffect(() => {
    const box = scrollBox.current;
    if (!box || activeLine === undefined) return;
    const row = box.querySelector<HTMLElement>('.code-line[aria-current="step"]');
    if (!row) return;

    // A single source line can span several display rows after the host resizes.
    function revealLine(container: HTMLElement, line: HTMLElement) {
      const top = line.offsetTop;
      const bottom = top + line.offsetHeight;
      if (top < container.scrollTop || line.offsetHeight >= container.clientHeight) {
        container.scrollTop = top;
      } else if (bottom > container.scrollTop + container.clientHeight) {
        container.scrollTop = bottom - container.clientHeight;
      }
    }

    revealLine(box, row);
    const observer = new ResizeObserver(() => revealLine(box, row));
    observer.observe(box);
    return () => observer.disconnect();
  }, [activeLine, lines]);

  return (
    <div className="source-pane">
      <div className="reader-header">
        <h3>源代码 <small>{code.language}</small></h3>
        <button className="button copy-button" type="button" onClick={onCopy}>复制代码</button>
      </div>
      <pre className="source-code scroll-region" ref={scrollBox} aria-label="源代码" tabIndex={0}>
        <code style={{ "--line-digits": `${String(lines.length).length}ch` } as CSSProperties}>
          {lines.map((line, index) => (
            <span
              className="code-line"
              key={index}
              aria-current={activeLine === index + 1 ? "step" : undefined}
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

export function Walkthrough({ code, steps, onStepChange, onCopy }: {
  code: LessonCode;
  steps: Step[];
  onStepChange: (title: string) => void;
  onCopy: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const step = steps[stepIndex];
  const stateBody = useRef<HTMLDivElement>(null);
  const variables = Object.entries(step?.variables ?? {});

  function goTo(index: number) {
    if (index === stepIndex) {
      if (stateBody.current) stateBody.current.scrollTop = 0;
      return;
    }
    setStepIndex(index);
    onStepChange(steps[index].title);
  }

  useLayoutEffect(() => {
    if (stateBody.current) stateBody.current.scrollTop = 0;
  }, [stepIndex]);

  return (
    <section className="panel walkthrough">
      <div className="section-heading">
        <h2>{step ? "执行演示" : "代码示例"}</h2>
        {step && <span className="trace-note">教学模拟</span>}
      </div>
      {code?.purpose && <p className="muted">{code.purpose}</p>}
      <div className={code && step ? "workspace dual-pane" : "workspace"}>
        {code && <SourceCode code={code} activeLine={step?.codeLine} onCopy={onCopy} />}
        {step && (
          <div className="state-pane">
            <div className="reader-header">
              <h3>执行状态</h3>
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
                {(step.phase || (code && step.codeLine)) && (
                  <div className="state-meta">
                    {step.phase && <span className="phase">{phaseLabels[step.phase]}</span>}
                    {code && step.codeLine && <span>第 {step.codeLine} 行</span>}
                  </div>
                )}
                <h4>{step.title}</h4>
              </div>
              <p className="muted">{step.detail}</p>
              {variables.length > 0 && (
                <>
                  <h4 className="snapshot-title">变量快照</h4>
                  <dl className="variables">
                    {variables.map(([name, value]) => (
                      <div className="variable" key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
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
            </div>
          </div>
        )}
      </div>

      {step && (
        <div className="step-controls" role="group" aria-label="执行控制">
          <button className="button" type="button" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex === 0}>上一步</button>
          <button className="button reset" type="button" onClick={() => goTo(0)}>重置</button>
          <button className="button primary" type="button" onClick={() => goTo(stepIndex + 1)} disabled={stepIndex === steps.length - 1}>下一步</button>
        </div>
      )}
    </section>
  );
}

export function LessonReference({ code, fields, steps }: {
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
          <h2>关键字段</h2>
          <div
            className="field-list scroll-region"
            role="region"
            aria-label="关键字段列表"
            style={{ "--field-count": code.fields.length } as CSSProperties}
            tabIndex={0}
          >
            {code.fields.map((field, index) => (
              <details className="field-details" key={index}>
                <summary><code>{field.token}</code></summary>
                <p>{field.meaning}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {(code?.expectedOutput !== undefined || code?.outputNote || fields.length > 0 || stepOutputs.length > 0) && (
        <section className="panel">
          <h2>预期输出与解析</h2>
          {code?.expectedOutput !== undefined && (
            <pre className="expected-output scroll-region" aria-label="完整预期输出" tabIndex={0}>{code.expectedOutput || "空字符串"}</pre>
          )}
          {code?.outputNote && <p className="muted">{code.outputNote}</p>}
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
            <>
              <h3 className="snapshot-title">产生输出的步骤</h3>
              <ol className="output-steps scroll-region" aria-label="各步骤的输出" tabIndex={0}>
                {stepOutputs.map(({ step, number }) => (
                  <li key={number} value={number}>
                    <span>{step.title}</span>
                    <code>{step.output || "空字符串"}</code>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </>
  );
}

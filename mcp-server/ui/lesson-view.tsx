import { useEffect, useRef, useState } from "react";
import type { App } from "@modelcontextprotocol/ext-apps";
import type { Lesson } from "../src/lesson-schema";
import { Walkthrough, LessonReference } from "./walkthrough";

type LessonViewProps = { lesson: Lesson; connected: boolean; app: App };

function SequenceDiagram({ sequence }: { sequence: Lesson["sequences"][number] }) {
  const { title, left, right, messages } = sequence;
  return (
    <figure className="sequence">
      <figcaption>{title}</figcaption>
      <div className="participants">
        <strong>{left}</strong>
        <strong>{right}</strong>
      </div>
      <ol className="lifelines">
        {messages.map(({ from, label }, index) => (
          <li key={index} data-from={from}>
            <span className="sr-only">
              {from === "left" ? `${left} → ${right}` : `${right} → ${left}`}，
            </span>
            {label}
          </li>
        ))}
      </ol>
    </figure>
  );
}

function ParameterLab({ lab }: { lab: NonNullable<Lesson["parameterLab"]> }) {
  const [parameter, setParameter] = useState(lab.initial);

  let result: number | null;
  switch (lab.operation) {
    case "multiply": result = parameter * lab.operand; break;
    case "divide": result = lab.operand === 0 ? null : parameter / lab.operand; break;
    case "percent_of": result = parameter * lab.operand / 100; break;
    case "add": result = parameter + lab.operand; break;
  }

  const parameterText = `${parameter}${lab.unit ?? ""}`;
  const resultText = result === null || !Number.isFinite(result)
    ? "无法计算"
    : `${Number(result.toFixed(3))}${lab.resultUnit ?? ""}`;

  return (
    <section className="panel">
      <h2>参数实验</h2>
      {lab.description && <p className="muted">{lab.description}</p>}
      <div className="lab-control">
        <label htmlFor="parameter">{lab.label}</label>
        <output htmlFor="parameter" className="lab-value" aria-live="off" title={parameterText}>{parameterText}</output>
      </div>
      <input
        id="parameter"
        type="range"
        min={lab.min}
        max={lab.max}
        step={lab.step}
        value={parameter}
        onChange={(event) => setParameter(event.currentTarget.valueAsNumber)}
      />
      <div className="range-labels"><span>{lab.min}{lab.unit}</span><span>{lab.max}{lab.unit}</span></div>
      <div className="lab-result">
        <span>{lab.resultLabel}</span>
        <output htmlFor="parameter" className="lab-value" aria-live="off" title={resultText}>{resultText}</output>
      </div>
      {lab.interpretation && <p className="muted lab-note">{lab.interpretation}</p>}
    </section>
  );
}

function QuizQuestion({ quiz }: { quiz: Lesson["quiz"][number] }) {
  const [answer, setAnswer] = useState<number>();
  const correct = answer === quiz.answerIndex;

  return (
    <div className="quiz">
      <h3>{quiz.question}</h3>
      <div className="choices">
        {quiz.choices.map((choice, index) => (
          <button type="button" className="choice" key={index} aria-pressed={answer === index} onClick={() => setAnswer(index)}>
            {choice}
          </button>
        ))}
      </div>
      <div className="feedback scroll-region" data-answer={answer === undefined ? undefined : correct ? "correct" : "incorrect"} role="status" tabIndex={0}>
        {answer === undefined ? "选择一个答案查看解析。" : <><strong>{correct ? "回答正确。" : "还差一点。"}</strong> {quiz.explanation}</>}
      </div>
    </div>
  );
}

export function LessonView({ lesson, connected, app }: LessonViewProps) {
  const activeStepTitle = useRef(lesson.flow[0]?.title);
  const [recall, setRecall] = useState("");
  const [notice, setNotice] = useState<{ message: string }>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(undefined), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function notify(message: string) {
    setNotice({ message });
  }

  async function sendToChat(text: string, successMessage: string) {
    if (!connected) {
      notify("请在 Codex 对话中打开课程，以发送学习请求。");
      return;
    }
    setPending(true);
    try {
      const result = await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
      notify(result.isError ? "宿主未接受这条学习请求。" : successMessage);
    } catch {
      notify("发送失败，可以直接在对话中继续学习。");
    } finally {
      setPending(false);
    }
  }

  async function saveProgress() {
    if (!connected) {
      notify("本地预览未连接 MCP Server，无法保存进度。");
      return;
    }
    setPending(true);
    try {
      const result = await app.callServerTool({
        name: "save_learning_progress",
        arguments: {
          topic: lesson.title,
          node: activeStepTitle.current ?? "整体认知",
          status: "practiced",
          notes: recall.slice(0, 500),
        },
      });
      notify(result.isError ? "保存失败，请检查 MCP Server。" : "学习进度已保存。");
    } catch {
      notify("保存失败，请检查 MCP Server 是否已连接。");
    } finally {
      setPending(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(lesson.code?.source ?? "");
      notify("代码已复制。");
    } catch {
      notify("当前宿主未提供剪贴板权限，请选择代码后复制。");
    }
  }

  return (
    <>
      <header className="lesson-header">
        <div>
          <h1>{lesson.title}</h1>
          {lesson.subtitle && <p className="muted">{lesson.subtitle}</p>}
        </div>
        {!connected && <span className="preview-label">本地预览</span>}
      </header>

      <section className="panel overview">
        <h2>核心概念</h2>
        <p className="summary">{lesson.summary}</p>
        <ul className="concept-map">
          {lesson.concepts.map((concept, index) => (
            <li className="concept-card" key={index}>
              <h3>{concept.name}</h3>
              <p>{concept.role}</p>
              {concept.relation && <p className="relation">{concept.relation}</p>}
            </li>
          ))}
        </ul>
      </section>

      {lesson.sequences.length > 0 && (
        <section className="panel">
          <h2>交互时序</h2>
          <div className="sequence-grid">
            {lesson.sequences.map((sequence, index) => (
              <SequenceDiagram key={index} sequence={sequence} />
            ))}
          </div>
        </section>
      )}

      {(lesson.code || lesson.flow.length > 0) && (
        <Walkthrough
          code={lesson.code}
          steps={lesson.flow}
          onStepChange={(title) => { activeStepTitle.current = title; }}
          onCopy={copyCode}
        />
      )}
      <LessonReference code={lesson.code} fields={lesson.outputFields} steps={lesson.flow} />

      {lesson.parameterLab && <ParameterLab lab={lesson.parameterLab} />}

      {lesson.branches.length > 0 && (
        <section className="panel">
          <h2>知识分支</h2>
          <div className="branch-list">
            {lesson.branches.map((branch, index) => (
              <button
                className="branch-button"
                type="button"
                key={index}
                disabled={pending}
                onClick={() => sendToChat(branch.prompt, "已在当前对话发起分支学习。")}
              >
                <span>{branch.label}</span>
                <span className="branch-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {lesson.quiz.length > 0 && (
        <section className="panel">
          <h2>理解检查</h2>
          {lesson.quiz.map((quiz, index) => <QuizQuestion key={index} quiz={quiz} />)}
        </section>
      )}

      <section className="panel">
        <h2>复述</h2>
        <label className="muted recall-label" htmlFor="recall">用自己的话解释关键因果关系。</label>
        <textarea id="recall" value={recall} onChange={(event) => setRecall(event.currentTarget.value)} />
        <div className="recall-actions">
          <button
            className="button"
            type="button"
            disabled={!recall.trim() || pending}
            onClick={() => sendToChat(
              `请检查我对「${lesson.title}」的复述，指出理解正确之处、盲区和最短纠正示例：\n${recall}`,
              "复述已发送到当前对话。",
            )}
          >
            提交复述
          </button>
          <button className="button primary" type="button" disabled={!recall.trim() || pending} onClick={saveProgress}>
            保存练习进度
          </button>
        </div>
      </section>
      <div className="notice" role="status">{notice?.message}</div>
    </>
  );
}

import { Activities } from './activities';
import { useEffect, useRef, useState } from "react";
import type { App } from "@modelcontextprotocol/ext-apps";
import type { Lesson } from "../src/lesson-schema";
import { Walkthrough, LessonReference } from "./walkthrough";
import { Comparison, Explanation, ReadingSteps, SceneView } from "./lesson-content";
import { Routes } from "./routes";
import { Visual } from "./visual";
import { IntegralExplorer } from "./integrals";

type LessonViewProps = { lesson: Lesson; images: string[]; connected: boolean; app: App };

function SequenceDiagram({ sequence }: { sequence: Lesson["sequences"][number] }) {
  const { title, left, right, messages } = sequence;
  const [position, setPosition] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const last = position === messages.length - 1;
  useEffect(() => {
    if (!playing) return;
    if (last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setPosition(i => i + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [playing, position, last]);

  function select(index: number) {
    setPlaying(false);
    setPosition(index);
  }
  return (
    <figure className="sequence">
      <figcaption>{title}</figcaption>
      <div className="participants">
        <strong>{left}</strong>
        <strong>{right}</strong>
      </div>
      <ol className="lifelines">
        {messages.map(({ from, label }, index) => (
          <li key={index} data-from={from} data-active={position === index}>
            <button type="button" onClick={() => select(index)} aria-current={position === index ? "step" : undefined}>
            <span className="sr-only">
              {from === "left" ? `${left} → ${right}` : `${right} → ${left}`}，
            </span>
            {label}
            </button>
          </li>
        ))}
      </ol>
      {messages.length > 1 && <div className="playback" role="group" aria-label={title + "播放控制"}>
        <button className="button" type="button" onClick={() => {
          if (position < 0 || last) setPosition(0);
          setPlaying(!playing);
        }}>{playing ? "暂停" : last ? "重播" : "播放"}</button>
        <button className="button" type="button" onClick={() => select(position + 1)} disabled={last}>下一条</button>
        <button className="button reset" type="button" onClick={() => select(-1)}>重置</button>
        <output>{position + 1} / {messages.length}</output>
      </div>}
    </figure>
  );
}

function ParameterLab({ lab }: { lab: NonNullable<Lesson["parameterLab"]> }) {
  const [parameter, setParameter] = useState(lab.initial);

  let result: number | null;
  switch (lab.operation) {
    case "multiply": result = parameter * lab.operand; break;
    case "divide": result = lab.operand === 0 ? null : parameter / lab.operand; break;
    case "inverse": result = parameter === 0 ? null : lab.operand / parameter; break;
    case "percent_of": result = parameter * lab.operand / 100; break;
    case "add": result = parameter + lab.operand; break;
  }

  const parameterText = `${parameter}${lab.unit ?? ""}`;
  const resultText = result === null || !Number.isFinite(result)
    ? "无法计算"
    : `${Number(result.toFixed(3))}${lab.resultUnit ?? ""}`;

  return (
    <section className="panel lab">
      <div className="model-heading">
        <h2>{lab.label}</h2>
        <button className="button" type="button" onClick={() => setParameter(lab.initial)}>重置</button>
      </div>
      {lab.description && <p className="muted">{lab.description}</p>}
      <div className="lab-control">
        <label htmlFor="parameter">调整数值</label>
        <output htmlFor="parameter" className="lab-value" aria-live="off" title={parameterText}>{parameterText}</output>
      </div>
      <input
        id="parameter"
        aria-label={lab.label}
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

export function LessonView({ lesson, images, connected, app }: LessonViewProps) {
  const activeStepTitle = useRef(lesson.code ? lesson.flow[0]?.title : undefined);
  const [positions,setPositions]=useState<Record<number,number>>({});
  const [example, setExample] = useState(0);
  const [branchIndex, setBranchIndex] = useState(-1);
  const branch = lesson.branches[branchIndex];
  const path = [...lesson.path, lesson.title];
  const variant = lesson.code?.variants?.[example - 1];
  const steps = variant?.flow ?? lesson.flow;
  const code = variant && lesson.code ? {
    ...lesson.code, language: variant.language ?? lesson.code.language,
    purpose: variant.purpose ?? variant.label, source: variant.source, expectedOutput: variant.output, actual: false,
    outputNote: variant.interpretation, fields: variant.fields ?? [],
  } : lesson.code;
  const cli = lesson.kind === "cli" || code?.command === true;
  const [recall, setRecall] = useState("");
  const [notice, setNotice] = useState<{ message: string }>();
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(undefined), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function notify(message: string) {
    setNotice({ message });
  }

  async function openSource(url: string) {
    if (!connected) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const result = await app.openLink({ url });
      if (result.isError) notify("无法打开来源 " + url);
    } catch {
      notify("无法打开来源 " + url);
    }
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
    setSaving(true);
    try {
      const result = await app.callServerTool({
        name: "save_learning_progress",
        arguments: {
          topic: lesson.title,
          node: (branch?.label ?? activeStepTitle.current ?? "整体认知").slice(0,160),
          status: "practiced",
          notes: recall.slice(0, 500),
        },
      });
      notify(result.isError ? "保存失败，请检查 MCP Server。" : "学习进度已保存。");
    } catch {
      notify("保存失败，请检查 MCP Server 是否已连接。");
    } finally {
      setSaving(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code?.source ?? "");
      notify(cli ? "命令已复制。" : "代码已复制。");
    } catch {
      notify("当前宿主未提供剪贴板权限，请选择代码后复制。");
    }
  }

  return (
    <>
      <header className="lesson-header">
        <div>
          {lesson.path.length > 0 && <nav className="crumbs" aria-label="上级主题">
            {lesson.path.map((label, index) => (
              <button type="button" key={index} disabled={pending} onClick={() => sendToChat(
                `$vibe-learning 从「${path.join(" › ")}」返回「${lesson.path.slice(0, index + 1).join(" › ")}」，衔接已学内容，给出其他可探索分支。`,
                "已请求返回上级主题。",
              )}>{label} <span aria-hidden="true">›</span></button>
            ))}
          </nav>}
          <h1>{lesson.title}</h1>
          {lesson.subtitle && <p className="muted">{lesson.subtitle}</p>}
          <p className="summary">{lesson.summary}</p>
        </div>
        {!connected && <span className="preview-label">本地预览</span>}
      </header>

      {lesson.activities && <Activities lesson={lesson} app={app} connected={connected} notify={notify} onNode={title=>{activeStepTitle.current=title;}} />}
      {lesson.overview && <Visual diagram={lesson.overview} />}
      {lesson.explorer && <IntegralExplorer mode={lesson.explorer} />}

      {lesson.scenes.map((scene, index) => (
        <SceneView key={index} scene={scene} image={images[index]} openSource={openSource} />
      ))}

      {!!lesson.routes?.length && <Routes routes={lesson.routes} />}
      {lesson.sequences.length > 0 && (
        <section aria-label="交互时序">
          <div className="sequence-grid">
            {lesson.sequences.map((sequence, index) => (
              <SequenceDiagram key={index} sequence={sequence} />
            ))}
          </div>
        </section>
      )}

      {lesson.comparison && <Comparison data={lesson.comparison} />}
      {code && (
        <div className="example">
          {!!code.variants?.length && <div className="segments" role="group" aria-label={cli ? "切换命令" : "切换示例"}>
            {[code.label ?? "基础示例", ...code.variants.map(item => item.label)].map((label, index) => (
              <button type="button" key={index} aria-pressed={example === index} onClick={() => {
                if (example === index) return;
                setExample(index);
                activeStepTitle.current = (code.variants?.[index - 1]?.flow ?? lesson.flow)[positions[index]??0]?.title;
              }}>{label}</button>
            ))}
          </div>}
          <Walkthrough
            initialStep={positions[example]??0}
            key={example}
            code={code}
            cli={cli}
            steps={steps}
            abnormal={variant?.abnormal}
            onStepChange={(title,index) => { activeStepTitle.current = title; setPositions(prev=>({...prev,[example]:index})); }}
            onCopy={copyCode}
          />
          <LessonReference key={"output-" + example} code={code} fields={variant?.outputFields ?? (variant ? [] : lesson.outputFields)}
            steps={steps} abnormal={variant?.abnormal} cli={cli} />
        </div>
      )}
      {!lesson.code && lesson.flow.length > 0 && <ReadingSteps lesson={lesson} />}
      {lesson.parameterLab && <ParameterLab lab={lesson.parameterLab} />}
      <Explanation lesson={lesson} />
      {!code && <LessonReference fields={lesson.outputFields} steps={[]} code={undefined} />}
      {lesson.application && <aside className="application"><h2>用在实际场景中</h2><p>{lesson.application}</p></aside>}

      {lesson.branches.length > 0 && (
        <section className="panel branches">
          <h2>{lesson.title}</h2>
          <div className="branch-list" role="group" aria-label="知识分支">
            {lesson.branches.map((branch, index) => (
              <button
                className="branch-button"
                type="button"
                key={index}
                aria-pressed={index === branchIndex}
                onClick={() => setBranchIndex(index === branchIndex ? -1 : index)}
              >
                <span>{branch.label}</span>
                <span className="branch-arrow" aria-hidden="true">{index === branchIndex ? "−" : "+"}</span>
              </button>
            ))}
          </div>
          <div hidden={!branch}>
          <article className="branch-content">
            <p>{branch?.detail ?? branch?.prompt}</p>
            {lesson.branches.map((item, i) => item.visual && (
              <div key={i} hidden={i !== branchIndex}><Visual diagram={item.visual} /></div>
            ))}
            <div className="recall-actions">
              <button className="button" type="button" onClick={() => setBranchIndex(-1)}>返回主干</button>
              <button className="button primary" type="button" disabled={pending} onClick={() => sendToChat(
                `$vibe-learning 沿「${path.join(" › ")}」深入「${branch.label}」。${branch.prompt}\n已学到：${branch.detail ?? lesson.summary}`,
                "已在当前对话发起分支学习。",
              )}>在对话中深入 ↗</button>
            </div>
          </article>
          </div>
        </section>
      )}

      {lesson.quiz.length > 0 && (
        <section className="panel">
          <h2>理解检查</h2>
          {lesson.quiz.map((quiz, index) => <QuizQuestion key={index} quiz={quiz} />)}
        </section>
      )}

      {lesson.recall && <details className="supporting-notes">
        <summary>用自己的话讲一遍</summary>
        <label className="muted recall-label" htmlFor="recall">{lesson.recall}</label>
        <textarea id="recall" value={recall} onChange={(event) => setRecall(event.currentTarget.value)} />
        <div className="recall-actions">
          <button
            className="button"
            type="button"
            disabled={!recall.trim() || pending}
            onClick={() => sendToChat(
              `请检查我对「${path.join(" › ")}」的复述。当前活动是「${activeStepTitle.current ?? lesson.title}」，问题是「${lesson.recall}」。指出理解正确之处、盲区和最短纠正示例。\n${recall}`,
              "复述已发送到当前对话。",
            )}
          >
            提交复述
          </button>
          <button className="button primary" type="button" disabled={!recall.trim() || saving} onClick={saveProgress}>
            保存复述笔记
          </button>
        </div>
      </details>}
      {!!lesson.sources?.length && <nav className="sources" aria-label="参考来源">
        <strong>参考来源</strong>
        {lesson.sources.map(item => <button key={item.url} className="photo-credit" type="button"
          onClick={() => openSource(item.url)}>{item.title} · {new URL(item.url).hostname} ↗</button>)}
      </nav>}
      <div className="notice" role="status">{notice?.message}</div>
    </>
  );
}

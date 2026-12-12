import { Fragment, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { demoLesson } from "./demo-lesson";
import "./styles.css";

type Step = { title: string; detail: string; codeLine?: number; variables?: Record<string, string | undefined>; output?: string; phase?: string };
type Lesson = typeof demoLesson & { [key: string]: any };

const app = new App({ name: "Vibe Learning", version: "1.0.0" }, {}, { autoResize: true });

function AppView() {
  const [lesson, setLesson] = useState<Lesson>(demoLesson);
  const [stepIndex, setStepIndex] = useState(0);
  const [tab, setTab] = useState("walkthrough");
  const [connected, setConnected] = useState(false);
  const [hostTheme, setHostTheme] = useState("light");
  const [parameter, setParameter] = useState<number>(demoLesson.parameterLab.initial);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [recall, setRecall] = useState("");
  const [notice, setNotice] = useState("");
  const steps: Step[] = lesson.flow ?? [];
  const current = steps[stepIndex];
  const sourceLines: string[] = lesson.code?.source?.split("\n") ?? [];

  useEffect(() => {
    app.ontoolinput = ({ arguments: args }) => {
      const incoming = (args as any)?.lesson;
      if (incoming?.title) {
        setLesson(incoming);
        setStepIndex(0);
        setParameter(incoming.parameterLab?.initial ?? 0);
        setQuizAnswers({});
      }
    };
    app.ontoolresult = (result: any) => {
      const incoming = result?.structuredContent?.lesson;
      if (incoming?.title) {
        setLesson(incoming);
        setStepIndex(0);
        setParameter(incoming.parameterLab?.initial ?? 0);
        setQuizAnswers({});
      }
    };
    app.onhostcontextchanged = (context: any) => setHostTheme(context?.theme ?? "light");
    app.connect().then(() => {
      setConnected(true);
      setHostTheme((app.getHostContext() as any)?.theme ?? "light");
    }).catch(() => setConnected(false));
  }, []);

  const parameterResult = useMemo(() => {
    const lab = lesson.parameterLab;
    if (!lab) return null;
    switch (lab.operation) {
      case "multiply": return parameter * lab.operand;
      case "divide": return lab.operand === 0 ? null : parameter / lab.operand;
      case "percent_of": return parameter * lab.operand / 100;
      default: return parameter + lab.operand;
    }
  }, [lesson, parameter]);

  async function sendToChat(text: string) {
    if (!connected) {
      setNotice("当前为本地预览，尚未连接 Codex 对话宿主。请在 Codex 对话中打开此学习组件。");
      return;
    }
    try {
      const result = await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
      setNotice(result.isError ? "宿主未接受这条学习请求。" : "已将当前学习分支发送到对话。");
    } catch {
      setNotice("发送失败；可以直接在对话框输入分支名称继续学习。");
    }
  }

  async function saveProgress(status: "explained" | "practiced" | "mastered" | "review") {
    if (!connected) {
      setNotice("本地预览未连接 MCP Server，无法保存进度。");
      return;
    }
    try {
      const result = await app.callServerTool({
        name: "save_learning_progress",
        arguments: { topic: lesson.title, node: current?.title ?? "整体认知", status, notes: recall.slice(0, 500) },
      });
      setNotice(result.isError ? "保存失败，请检查 MCP Server。" : "学习进度已保存。");
    } catch {
      setNotice("保存失败，请检查 MCP Server 是否已连接。");
    }
  }

  const isDark = hostTheme === "dark";
  return (
    <main className={isDark ? "app dark" : "app"}>
      <header className="topbar">
        <div className="brand-mark">V</div>
        <div className="heading"><div className="eyebrow">VIBE LEARNING</div><h1>{lesson.title}</h1><p>{lesson.subtitle}</p></div>
        <span className={connected ? "status connected" : "status"}>{connected ? "已连接" : "本地预览"}</span>
      </header>

      <section className="summary-card">
        <div className="section-kicker">核心认知</div>
        <p className="summary">{lesson.summary}</p>
        <div className="concept-map">
          {lesson.concepts?.map((concept: any, index: number) => (
            <Fragment key={`${concept.name}-${index}`}>
              <article className="concept-card">
                <div className="concept-index">0{index + 1}</div>
                <h3>{concept.name}</h3>
                <p>{concept.role}</p>
                {concept.relation && <div className="relation">{concept.relation}</div>}
              </article>
              {index < lesson.concepts.length - 1 && <div className="concept-connector" aria-hidden="true"><span>→</span></div>}
            </Fragment>
          ))}
        </div>
      </section>

      {lesson.code && <section className="panel code-panel">
        <div className="panel-head"><div><div className="section-kicker">代码与执行轨迹</div><h2>从代码看到状态变化</h2></div><span className="language-pill">{lesson.code.language}</span></div>
        <p className="muted purpose">{lesson.code.purpose}</p>
        <div className="tabs" role="tablist">
          <button className={tab === "walkthrough" ? "tab active" : "tab"} onClick={() => setTab("walkthrough")}>执行演示</button>
          <button className={tab === "fields" ? "tab active" : "tab"} onClick={() => setTab("fields")}>关键字段</button>
          <button className={tab === "output" ? "tab active" : "tab"} onClick={() => setTab("output")}>预期输出</button>
        </div>
        {tab === "walkthrough" && <div className="walkthrough-grid">
          <div className="code-block">
            {sourceLines.map((line, index) => <div className={current?.codeLine === index + 1 ? "code-line current" : "code-line"} key={index}><span className="line-no">{index + 1}</span><code>{line || " "}</code></div>)}
          </div>
          <div className="trace-card">
            <div className="trace-top"><span>执行步骤</span><span>{steps.length ? `${stepIndex + 1} / ${steps.length}` : "无轨迹"}</span></div>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${steps.length ? ((stepIndex + 1) / steps.length) * 100 : 0}%` }} /></div>
            <div className="phase">{current?.phase ?? "概念"}</div>
            <h3>{current?.title ?? "整体理解"}</h3>
            <p>{current?.detail ?? "当前主题没有提供逐步执行轨迹。"}</p>
            <div className="variable-title">当前状态</div>
            <div className="variables">
              {Object.entries(current?.variables ?? {}).map(([key, value]) => <div className="variable" key={key}><span>{key}</span><strong>{value}</strong></div>)}
              {!Object.keys(current?.variables ?? {}).length && <span className="muted">当前步骤没有变量快照</span>}
            </div>
            {current?.output && <div className="output-chip"><span>本步输出</span><code>{current.output}</code></div>}
            <div className="step-controls">
              <button className="button secondary" onClick={() => setStepIndex((n) => Math.max(0, n - 1))} disabled={stepIndex === 0}>上一步</button>
              <button className="button secondary" onClick={() => setStepIndex(0)}>重置</button>
              <button className="button primary" onClick={() => setStepIndex((n) => Math.min(steps.length - 1, n + 1))} disabled={!steps.length || stepIndex >= steps.length - 1}>下一步</button>
            </div>
            <div className="trace-caption">教学执行模拟 · 不代表实际运行结果</div>
          </div>
        </div>}
        {tab === "fields" && <div className="field-list">{lesson.code.fields?.map((field: any, index: number) => <div className="field-row" key={index}><code>{field.token}</code><p>{field.meaning}</p></div>)}</div>}
        {tab === "output" && <div className="output-view"><pre>{lesson.code.expectedOutput ?? "未提供预期输出"}</pre><p>{lesson.code.outputNote ?? "请根据实际运行结果核对。"}</p>{lesson.outputFields?.length > 0 && <div className="field-list output-fields">{lesson.outputFields.map((field: any, index: number) => <div className="field-row" key={index}><code>{field.field}{field.unit ? ` (${field.unit})` : ""}</code><p>{field.meaning}</p></div>)}</div>}</div>}
      </section>}

      {lesson.parameterLab && <section className="panel lab-panel">
        <div className="section-kicker">参数实验</div><h2>{lesson.parameterLab.label}</h2><p className="muted">{lesson.parameterLab.description}</p>
        <div className="lab-control"><label htmlFor="parameter">{lesson.parameterLab.label}</label><strong>{parameter}{lesson.parameterLab.unit ?? ""}</strong></div>
        <input id="parameter" type="range" min={lesson.parameterLab.min} max={lesson.parameterLab.max} step={lesson.parameterLab.step} value={parameter} onChange={(event) => setParameter(Number(event.target.value))} />
        <div className="range-labels"><span>{lesson.parameterLab.min}{lesson.parameterLab.unit ?? ""}</span><span>{lesson.parameterLab.max}{lesson.parameterLab.unit ?? ""}</span></div>
        <div className="lab-result"><span>{lesson.parameterLab.resultLabel}</span><strong>{parameterResult === null ? "无法计算" : `${Number(parameterResult.toFixed(3))}${lesson.parameterLab.resultUnit ?? ""}`}</strong></div>
        <p className="lab-note">{lesson.parameterLab.interpretation}</p>
      </section>}

      {lesson.quiz?.length > 0 && <section className="panel quiz-panel">
        <div className="section-kicker">理解检查</div><h2>检验关键因果关系</h2>
        {lesson.quiz.map((quiz: any, qIndex: number) => <div className="quiz" key={qIndex}>
          <h3>{quiz.question}</h3>
          <div className="choices">{quiz.choices.map((choice: string, choiceIndex: number) => <button key={choiceIndex} className={quizAnswers[qIndex] === choiceIndex ? "choice selected" : "choice"} onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIndex]: choiceIndex }))}>{String.fromCharCode(65 + choiceIndex)}. {choice}</button>)}</div>
          {quizAnswers[qIndex] !== undefined && <div className={quizAnswers[qIndex] === quiz.answerIndex ? "feedback correct" : "feedback incorrect"}>{quizAnswers[qIndex] === quiz.answerIndex ? "回答正确。" : "还差一点。"} {quiz.explanation}</div>}
        </div>)}
      </section>}

      <section className="panel branch-panel">
        <div className="section-kicker">知识分支</div><h2>沿着当前知识继续</h2>
        <div className="branch-list">{lesson.branches?.map((branch: any, index: number) => <button className="branch-button" key={index} onClick={() => sendToChat(branch.prompt)}><span>{branch.label}</span><span className="arrow">↗</span></button>)}</div>
      </section>

      <section className="panel recall-panel">
        <div className="section-kicker">复述与沉淀</div><h2>用自己的话解释</h2>
        <p className="muted">写下你的理解，再发送给 Codex 进行纠偏；也可以按需保存学习进度。</p>
        <textarea value={recall} onChange={(event) => setRecall(event.target.value)} placeholder="例如：setTimeout 先登记回调，当前同步代码执行完后，回调才会被调度……" />
        <div className="recall-actions"><button className="button secondary" onClick={() => sendToChat(`请检查我对「${lesson.title}」的复述，指出理解正确之处、盲区和最短纠正示例：\n${recall}`)} disabled={!recall.trim()}>提交复述</button><button className="button primary" onClick={() => saveProgress("practiced")} disabled={!recall.trim()}>保存练习进度</button></div>
      </section>
      {notice && <div className="notice" role="status">{notice}</div>}
      <footer>Vibe Learning · 交互轨迹为教学模拟；只有明确标注实际执行的结果才属于真实运行结果。</footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<AppView />);

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { App, type McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { lessonSchema, type Lesson } from "../src/lesson-schema";
import { LessonView } from "./lesson-view";
import demoLesson from "./demo-lesson.json";
import "./styles.css";

const initialLesson = lessonSchema.parse(demoLesson);
const app = new App({ name: "Vibe Learning", version: "1.0.0" }, {}, { autoResize: true });

function AppView() {
  const [lesson, setLesson] = useState<Lesson | null>(window.parent === window ? initialLesson : null);
  const [connected, setConnected] = useState(false);
  const [hostContext, setHostContext] = useState<McpUiHostContext>();
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    if (window.parent === window) return;

    function receiveLesson(value: unknown) {
      const parsed = lessonSchema.safeParse(value);
      if (parsed.success) setLesson(parsed.data);
    }

    app.ontoolinput = ({ arguments: args }) => receiveLesson(args?.lesson);
    app.ontoolresult = (result) => {
      if (result.isError) setConnectionError(true);
      const content = result.structuredContent;
      if (content && typeof content === "object" && "lesson" in content) receiveLesson(content.lesson);
    };
    app.onhostcontextchanged = (context) => {
      setHostContext((previous) => ({ ...previous, ...context }));
    };

    app.connect().then(() => {
      setConnected(true);
      setHostContext(app.getHostContext());
    }).catch(() => setConnectionError(true));
  }, []);

  // A tool result can repeat the tool input. Keep the learner's place for the same lesson.
  const lessonKey = useMemo(() => JSON.stringify(lesson), [lesson]);
  const insets = hostContext?.safeAreaInsets;
  const style = insets && {
    "--safe-top": `${insets.top}px`,
    "--safe-right": `${insets.right}px`,
    "--safe-bottom": `${insets.bottom}px`,
    "--safe-left": `${insets.left}px`,
  } as CSSProperties;

  return (
    <main className="app" data-theme={hostContext?.theme} style={style}>
      {lesson ? (
        <LessonView key={lessonKey} lesson={lesson} connected={connected} app={app} />
      ) : (
        <p className="loading" role="status">{connectionError ? "课程加载失败，请在 Codex 中重新打开课程。" : "正在加载课程…"}</p>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<AppView />);

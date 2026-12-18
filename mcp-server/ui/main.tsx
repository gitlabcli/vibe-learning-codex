import { Component, type ReactNode, useEffect, useMemo, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { App, type McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { lessonSchema, type Lesson } from "../src/lesson-schema";
import { LessonView } from "./lesson-view";
import samples from '../examples/activities.json';
import demoLesson from "./demo-lesson.json";
import "./styles.css";
import "./visuals.css";
import "./engine.css";

const initialLesson = lessonSchema.parse(demoLesson);
const app = new App({ name: "Vibe Learning", version: "1.0.0" }, {}, { autoResize: true });

class LessonBoundary extends Component<{lesson:Lesson; children:ReactNode}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<section role="alert"><h1>{this.props.lesson.title}</h1>
    <p>{this.props.lesson.summary}</p><p>交互组件加载失败。可按以下目标继续学习。</p>
    {this.props.lesson.activities?.map(a=><p key={a.id}>{a.objective}</p>)}</section>:this.props.children;}
}

function AppView() {
  const [lesson, setLesson] = useState<Lesson | null>(window.parent === window ? initialLesson : null);
  const [connected, setConnected] = useState(false);
  const [hostContext, setHostContext] = useState<McpUiHostContext>();
  const [connectionError, setConnectionError] = useState(false);
  const [fallback,setFallback]=useState('');
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (window.parent === window) return;

    function receiveLesson(value: unknown, images?: unknown) {
      const parsed = lessonSchema.safeParse(value);
      if (parsed.success) {
        setFallback('');
        setLesson(parsed.data);
        setImages(Array.isArray(images) ? images.map(item =>
          typeof item === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(item) ? item : ""
        ) : []);
        setConnectionError(false);
      } else if (value !== undefined) {
        setLesson(null);
        const raw=value as Partial<Lesson> | null;
        setFallback([raw?.title,raw?.summary].filter(v=>typeof v==='string').join(' · ').slice(0,1000));
        setConnectionError(true);
      }
    }

    app.ontoolinput = ({ arguments: args }) => receiveLesson(args?.lesson);
    app.ontoolresult = (result) => {
      if (result.isError) setConnectionError(true);
      const content = result.structuredContent;
      const meta = result._meta;
      const images = meta && typeof meta === "object" && "sceneImages" in meta ? meta.sceneImages : undefined;
      if (content && typeof content === "object" && "lesson" in content) receiveLesson(content.lesson, images);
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
      {window.parent===window && <label className="preview-picker">本地示例　<select defaultValue="" onChange={e=>{
        const value=e.target.value;
        setLesson(value===''?initialLesson:lessonSchema.parse(samples[Number(value)]));
      }}><option value="">Node.js · 兼容模式</option>{samples.map((l,i)=><option key={l.lessonId} value={i}>{l.title}</option>)}</select></label>}
      {lesson ? (
        <LessonBoundary key={lessonKey} lesson={lesson}><LessonView lesson={lesson} images={images} connected={connected} app={app} /></LessonBoundary>
      ) : (
        <p className="loading" role="status">{connectionError ? "课程数据或连接异常，已停止交互。" + fallback : "正在加载课程…"}</p>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<AppView />);

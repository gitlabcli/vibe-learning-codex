import { useLayoutEffect, useRef, useState } from "react";
import type { Lesson } from "../src/lesson-schema";

type Diagram = NonNullable<Lesson["overview"]>;
type Mark = Diagram["base"][number];

function drawMark(ctx: CanvasRenderingContext2D, mark: Mark, style: CSSStyleDeclaration) {
  const { shape, points, tone, text } = mark;
  const [x, y, a, b] = points;
  const color = style.getPropertyValue("--draw-" + tone).trim();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = tone === "muted" ? 1.5 : 2.5;
  ctx.setLineDash(mark.dashed ? [6, 5] : []);
  ctx.beginPath();
  if (shape === "label") {
    const width = Math.min(590, ctx.measureText(text!).width);
    const center = Math.max(width / 2 + 4, Math.min(596 - width / 2, x));
    ctx.fillText(text!, center, Math.max(12, Math.min(308, y)), 590);
    return;
  }
  if (shape === "ellipse") {
    ctx.ellipse(x, y, Math.abs(a), Math.abs(b), 0, 0, Math.PI * 2);
  } else if (shape === "box") {
    ctx.roundRect(x, y, a, b, 10);
  } else {
    ctx.moveTo(x, y);
    if (shape === "curve") {
      ctx.quadraticCurveTo(a, b, points[4], points[5]);
    } else {
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      if (shape === "polygon") ctx.closePath();
    }
  }
  if (mark.fill) {
    ctx.globalAlpha = 0.2;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.stroke();
  if (shape === "arrow") {
    const [startX, startY, endX, endY] = points.slice(-4);
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(Math.atan2(endY - startY, endX - startX));
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-12, 6);
    ctx.fill();
    ctx.restore();
  }
}

export function Visual({ diagram, position, onSelect }: { diagram: Diagram; position?: number; onSelect?: (n: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [local, setIndex] = useState(0);
  const index = position ?? local;
  const frame = diagram.frames[index];

  useLayoutEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    function paint() {
      if (!context || !element) return;
      const style = getComputedStyle(element);
      context.setTransform(2, 0, 0, 2, 0, 0);
      context.clearRect(0, 0, 600, 320);
      context.lineCap = context.lineJoin = "round";
      context.font = '600 21px "Segoe UI", "Microsoft YaHei", sans-serif';
      context.textAlign = "center";
      context.textBaseline = "middle";
      for (const mark of [...diagram.base, ...frame.marks]) drawMark(context, mark, style);
    }
    paint();
    const theme = matchMedia("(prefers-color-scheme: dark)");
    theme.addEventListener("change", paint);
    const observer = new MutationObserver(paint);
    const app = element.closest(".app");
    if (app) observer.observe(app, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      theme.removeEventListener("change", paint);
      observer.disconnect();
    };
  }, [diagram, frame]);

  return (
    <figure className="visual">
      <header>
        <h2>{diagram.title}</h2>
        {diagram.frames.length > 1 && <div className="segments" role="group" aria-label="切换图示">
          {diagram.frames.map((item, i) => (
            <button key={i} aria-pressed={i === index} onClick={() => (onSelect ?? setIndex)(i)}>{item.label}</button>
          ))}
        </div>}
      </header>
      <div className="visual-body">
        <canvas ref={canvas} width={1200} height={640} role="img"
          aria-label={[frame.label, ...diagram.base.concat(frame.marks).map(m => m.text), frame.caption].filter(Boolean).join("，")} />
        <div className="frame-notes" aria-live="polite">
          {diagram.frames.map((item, i) => (
            <div key={i} aria-hidden={i !== index}>
              <h3>{item.label}</h3>
              {item.formula && <p className="formula">{item.formula}</p>}
              <p>{item.caption}</p>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}

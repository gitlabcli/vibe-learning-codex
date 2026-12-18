import { useLayoutEffect, useRef, useState } from "react";
import type { Lesson } from "../src/lesson-schema";

const labels = { volume: "体积", surface: "曲面", flux: "通量" };
type Mode = keyof typeof labels;
const modes = Object.keys(labels) as Mode[];

function paintSphere(canvas: HTMLCanvasElement, mode: Mode, value: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 480, 330);
  ctx.clearRect(-240, -165, 480, 330);
  const style = getComputedStyle(canvas);
  const color = (tone: string) => style.getPropertyValue("--draw-" + tone).trim();
  const R = 122;
  function ring(x: number, y: number, rx: number, ry: number, tone: string, fill = false) {
    if (!ctx) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = ctx.fillStyle = color(tone);
    ctx.lineWidth = 1.6;
    if (fill) {
      ctx.globalAlpha = 0.4;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  }

  const shade = ctx.createRadialGradient(-48, -62, 8, 6, 8, 135);
  shade.addColorStop(0, "#c5edff");
  shade.addColorStop(1, "#678aea");
  ctx.fillStyle = shade;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;
  ring(0, 0, R, R, "blue");

  if (mode === "volume") {
    // Orthographic projection of latitudes with a slight tilt.
    const tilt = 0.26;
    const circle = (z: number, active: boolean) => {
      const radius = R * Math.sqrt(1 - z * z);
      ring(0, -z * R * Math.sqrt(1 - tilt ** 2), radius, radius * tilt, active ? "blue" : "muted", active);
    };
    ctx.globalAlpha = 0.38;
    for (let i = -4; i <= 4; i++) circle(i / 5, false);
    ctx.globalAlpha = 1;
    circle(value / 100, true);
  } else if (mode === "surface") {
    const n = value;
    ctx.globalAlpha = 0.65;
    for (let i = 1; i < n; i++) {
      const phi = Math.PI * i / n;
      const y = R * Math.cos(phi);
      const x = R * Math.sin(phi);
      ctx.strokeStyle = color("teal");
      ctx.beginPath();
      ctx.moveTo(-x, y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ring(0, 0, Math.abs(R * Math.cos(phi)), R, "teal");
    }
    ctx.globalAlpha = 1;
    const angle = Math.PI / n;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let j = 0; j <= 20; j++) {
      const offset = j * angle / 20;
      ctx.lineTo(R * Math.sin(angle) * Math.cos(offset), -R * Math.sin(offset));
    }
    ctx.lineTo(0, -R * Math.sin(angle));
    ctx.fillStyle = color("teal");
    ctx.fill();
  } else {
    const theta = value * Math.PI / 180;
    const direction = Math.cos(theta);
    ring(0, 0, R, 32, "muted");
    ctx.font = '600 17px "Segoe UI", sans-serif';
    ctx.translate(94, -78);
    ctx.rotate(-Math.PI * 0.22);
    ctx.lineWidth = 6;
    ctx.strokeStyle = color("teal");
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(0, 23);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color("ink");
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(100, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color("ink");
    ctx.fillText("n", 91, 16);
    ctx.strokeStyle = ctx.fillStyle = color("orange");
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(84 * direction, 84 * Math.sin(theta));
    ctx.stroke();
    ctx.rotate(theta);
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(72, -7);
    ctx.lineTo(72, 7);
    ctx.fill();
  }
}

export function IntegralExplorer({ mode }: { mode: NonNullable<Lesson["explorer"]> }) {
  const [selected, setSelected] = useState<Mode>(mode === "integrals" ? "volume" : mode);
  const [values, setValues] = useState({ volume: 40, surface: 8, flux: 45 });
  const value = values[selected];
  const canvas = useRef<HTMLCanvasElement>(null);
  const options = {
    volume: {
      min: -100, max: 100, step: 5, label: "切片高度 z", display: (value / 100).toFixed(2),
      result: "截面积 " + (Math.PI * (1 - (value / 100) ** 2)).toFixed(3),
      formula: "V = ∭ dV = ∫₋₁¹ π(1 − z²) dz",
      detail: "在单位球里上下移动切片。蓝色圆盘越大，这一层对体积的贡献越大。将所有薄层相加，得到 4π/3。",
    },
    surface: {
      min: 4, max: 20, step: 2, label: "纬向分段", display: String(value),
      result: "赤道旁面片面积 " + (Math.PI / value * Math.sin(Math.PI / value)).toFixed(4),
      formula: "M = ∬ σ dS",
      detail: "单位球面沿经度分成两倍数量的格子。绿色面片随细分而缩小。每片的实际面积乘面密度，再加总得到薄壳质量。",
    },
    flux: {
      min: 0, max: 180, step: 5, label: "流速与外法向夹角", display: value + "°",
      result: "局部通量密度 " + Number(Math.cos(value * Math.PI / 180).toFixed(3)) + " m/s",
      formula: "Q = ∬ (F · n) dS",
      detail: "橙色流速大小为 1 m/s，虚线是外法向。夹角 90° 时水流沿面片擦过。将每片通量密度乘面积再加总，得到净流量。",
    },
  }[selected];
  useLayoutEffect(() => {
    if (!canvas.current) return;
    const node = canvas.current;
    const redraw = () => paintSphere(node, selected, value);
    redraw();
    const observer = new MutationObserver(redraw);
    const parent = node.closest(".app");
    if (parent) observer.observe(parent, { attributes: true, attributeFilter: ["data-theme"] });
    const theme = matchMedia("(prefers-color-scheme: dark)");
    theme.addEventListener("change", redraw);
    return () => {
      observer.disconnect();
      theme.removeEventListener("change", redraw);
    };
  }, [selected, value]);
  return (
    <section className="visual">
      <header>
        <h2>单位球上的积分</h2>
        {mode === "integrals" && <div className="segments" role="group" aria-label="积分类型">
          {modes.map(item => <button key={item} aria-pressed={item === selected} onClick={() => setSelected(item)}>
            {labels[item]}
          </button>)}
        </div>}
      </header>
      <div className="visual-body">
        <canvas ref={canvas} role="img" aria-label={options.detail} width="960" height="660" />
        <div className="model-panel">
          <p className="formula">{options.formula}</p>
          <p>{options.detail}</p>
          <label>
            <span className="model-heading">{options.label} <b>{options.display}</b></span>
            <input type="range" min={options.min} max={options.max} step={options.step}
              value={value} onChange={event => setValues({ ...values, [selected]: event.currentTarget.valueAsNumber })} />
          </label>
          <output>{options.result}</output>
        </div>
      </div>
    </section>
  );
}

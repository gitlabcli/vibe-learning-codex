import lesson from "./demo-lesson.json";
export const demoLesson = lesson as typeof lesson & { [key: string]: any };

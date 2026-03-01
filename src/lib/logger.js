import { cfg } from "./config.js";

export function safeErr(err) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    String(err)
  );
}

function levelRank(lvl) {
  const v = String(lvl || "info").toLowerCase();
  if (v === "debug") return 10;
  if (v === "info") return 20;
  if (v === "warn" || v === "warning") return 30;
  if (v === "error") return 40;
  return 20;
}

const current = levelRank(cfg.LOG_LEVEL || "info");

function shouldLog(lvl) {
  return levelRank(lvl) >= current;
}

function emit(lvl, msg, meta) {
  if (!shouldLog(lvl)) return;
  const base = {
    level: lvl,
    msg,
    ts: new Date().toISOString(),
  };
  const line = meta ? { ...base, ...meta } : base;
  if (lvl === "error") console.error(JSON.stringify(line));
  else if (lvl === "warn") console.warn(JSON.stringify(line));
  else console.log(JSON.stringify(line));
}

export const log = {
  debug: (msg, meta) => emit("debug", msg, meta),
  info: (msg, meta) => emit("info", msg, meta),
  warn: (msg, meta) => emit("warn", msg, meta),
  error: (msg, meta) => emit("error", msg, meta),
};

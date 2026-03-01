import { cfg } from "../lib/config.js";
import { getDb } from "../lib/mongo.js";
import { log, safeErr } from "../lib/logger.js";

const COL = "pending_states";

export async function setPendingSave({ userId, chatId, url, normalizedUrl, recentCategories = [] }) {
  const db = await getDb(cfg.MONGODB_URI);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const doc = {
    userId: String(userId),
    chatId: String(chatId || ""),
    type: "save_link",
    url: String(url || ""),
    normalizedUrl: String(normalizedUrl || ""),
    recentCategories: Array.isArray(recentCategories) ? recentCategories.slice(0, 6) : [],
    expiresAt,
    updatedAt: new Date(),
  };

  if (!db) {
    log.warn("pending state not persisted (no mongodb)", { userId: String(userId) });
    return { ok: false, code: "NO_DB" };
  }

  try {
    await db.collection(COL).updateOne(
      { userId: String(userId) },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: doc,
      },
      { upsert: true }
    );
    return { ok: true };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "setPendingSave", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

export async function setPendingDeleteCat({ userId, chatId, categoryKey, categoryDisplay }) {
  const db = await getDb(cfg.MONGODB_URI);
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

  const doc = {
    userId: String(userId),
    chatId: String(chatId || ""),
    type: "delete_category",
    categoryKey: String(categoryKey || ""),
    categoryDisplay: String(categoryDisplay || categoryKey || ""),
    expiresAt,
    updatedAt: new Date(),
  };

  if (!db) {
    log.warn("pending deletecat not persisted (no mongodb)", { userId: String(userId) });
    return { ok: false, code: "NO_DB" };
  }

  try {
    await db.collection(COL).updateOne(
      { userId: String(userId) },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: doc,
      },
      { upsert: true }
    );
    return { ok: true };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "setPendingDeleteCat", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

export async function getPending(userId) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB", pending: null };

  try {
    const row = await db.collection(COL).findOne({ userId: String(userId) });
    if (!row) return { ok: true, pending: null };

    if (row.expiresAt && new Date(row.expiresAt).getTime() < Date.now()) {
      await clearPending(userId);
      return { ok: true, pending: null, expired: true };
    }

    return { ok: true, pending: row };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "getPending", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR", pending: null };
  }
}

export async function clearPending(userId) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB" };

  try {
    await db.collection(COL).deleteOne({ userId: String(userId) });
    return { ok: true };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "clearPending", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

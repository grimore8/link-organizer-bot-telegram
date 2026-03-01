import { cfg } from "../lib/config.js";
import { getDb } from "../lib/mongo.js";
import { log, safeErr } from "../lib/logger.js";

const COL = "user_links";
const DEFAULT_CATEGORY = "uncategorized";

export function defaultCategory() {
  return DEFAULT_CATEGORY;
}

export async function addLink({ userId, categoryKey, categoryDisplay, url, normalizedUrl }) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB" };

  const now = new Date();
  const filter = { userId: String(userId), categoryKey: String(categoryKey || DEFAULT_CATEGORY) };

  try {
    const linkItem = {
      url: String(url),
      normalizedUrl: String(normalizedUrl || ""),
      createdAt: now,
    };

    const update = {
      $setOnInsert: { createdAt: now },
      $set: {
        userId: String(userId),
        categoryKey: String(categoryKey || DEFAULT_CATEGORY),
        categoryDisplay: String(categoryDisplay || categoryKey || DEFAULT_CATEGORY),
        updatedAt: now,
      },
      $push: { links: linkItem },
    };

    await db.collection(COL).updateOne(filter, update, { upsert: true });

    const doc = await db.collection(COL).findOne(filter, { projection: { links: 1 } });
    const index = (doc?.links?.length || 0);

    return { ok: true, index };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "addLink", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

export async function listCategories(userId) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB", categories: [] };

  try {
    const rows = await db
      .collection(COL)
      .find({ userId: String(userId) }, { projection: { categoryKey: 1, categoryDisplay: 1, links: 1 } })
      .toArray();

    const categories = rows
      .map((r) => ({
        key: r.categoryKey,
        display: r.categoryDisplay || r.categoryKey,
        count: Array.isArray(r.links) ? r.links.length : 0,
      }))
      .sort((a, b) => String(a.display).localeCompare(String(b.display), undefined, { sensitivity: "base" }));

    return { ok: true, categories };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "listCategories", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR", categories: [] };
  }
}

export async function listLinks(userId, categoryKey) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB", links: [], display: categoryKey };

  try {
    const doc = await db.collection(COL).findOne(
      { userId: String(userId), categoryKey: String(categoryKey || DEFAULT_CATEGORY) },
      { projection: { links: 1, categoryDisplay: 1 } }
    );

    const links = Array.isArray(doc?.links) ? doc.links : [];
    return {
      ok: true,
      links,
      display: doc?.categoryDisplay || categoryKey || DEFAULT_CATEGORY,
    };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "listLinks", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR", links: [], display: categoryKey };
  }
}

export async function deleteByIndex(userId, categoryKey, index1) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB" };

  try {
    const idx = Number(index1) - 1;
    if (!Number.isInteger(idx) || idx < 0) return { ok: false, code: "BAD_INDEX" };

    const filter = { userId: String(userId), categoryKey: String(categoryKey || DEFAULT_CATEGORY) };
    const doc = await db.collection(COL).findOne(filter, { projection: { links: 1, categoryDisplay: 1 } });
    const links = Array.isArray(doc?.links) ? doc.links : [];

    if (idx >= links.length) {
      return { ok: false, code: "OUT_OF_RANGE", min: 1, max: links.length };
    }

    const removed = links[idx];
    links.splice(idx, 1);

    await db.collection(COL).updateOne(
      filter,
      {
        $set: { links, updatedAt: new Date() },
      }
    );

    return { ok: true, removed, categoryDisplay: doc?.categoryDisplay || categoryKey };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "deleteByIndex", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

export async function randomLink(userId, categoryKey) {
  const r = await listLinks(userId, categoryKey);
  if (!r.ok) return r;
  if (!r.links.length) return { ok: true, link: null, display: r.display };

  const i = Math.floor(Math.random() * r.links.length);
  return { ok: true, link: r.links[i], display: r.display };
}

export async function deleteCategory(userId, categoryKey) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB" };

  try {
    const filter = { userId: String(userId), categoryKey: String(categoryKey || "") };
    const doc = await db.collection(COL).findOne(filter, { projection: { links: 1, categoryDisplay: 1 } });
    const count = Array.isArray(doc?.links) ? doc.links.length : 0;

    const res = await db.collection(COL).deleteOne(filter);
    return { ok: true, deleted: res.deletedCount || 0, count, display: doc?.categoryDisplay || categoryKey };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "deleteCategory", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR" };
  }
}

export async function searchLinks(userId, keyword, limit = 15) {
  const db = await getDb(cfg.MONGODB_URI);
  if (!db) return { ok: false, code: "NO_DB", results: [] };

  const kw = String(keyword || "").trim();
  if (!kw) return { ok: true, results: [] };

  try {
    const rx = new RegExp(escapeRegex(kw), "i");

    const rows = await db
      .collection(COL)
      .find(
        {
          userId: String(userId),
          $or: [{ "links.url": rx }, { "links.normalizedUrl": rx }],
        },
        { projection: { categoryKey: 1, categoryDisplay: 1, links: 1 } }
      )
      .toArray();

    const results = [];

    for (const row of rows) {
      const links = Array.isArray(row.links) ? row.links : [];
      for (let i = 0; i < links.length; i++) {
        const l = links[i];
        const u = String(l?.url || "");
        const nu = String(l?.normalizedUrl || "");
        if (rx.test(u) || (nu && rx.test(nu))) {
          results.push({
            categoryKey: row.categoryKey,
            categoryDisplay: row.categoryDisplay || row.categoryKey,
            index: i + 1,
            url: u,
          });
          if (results.length >= limit) return { ok: true, results, capped: true };
        }
      }
    }

    return { ok: true, results, capped: false };
  } catch (e) {
    log.error("db op failed", { collection: COL, op: "searchLinks", err: safeErr(e) });
    return { ok: false, code: "DB_ERROR", results: [] };
  }
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

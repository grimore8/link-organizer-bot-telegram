import { MongoClient } from "mongodb";
import { log, safeErr } from "./logger.js";

let _client = null;
let _db = null;
let _ensured = false;

export async function getDb(mongoUri) {
  if (!mongoUri) return null;
  if (_db) return _db;

  try {
    _client = new MongoClient(mongoUri, {
      maxPoolSize: 5,
      ignoreUndefined: true,
    });

    await _client.connect();
    _db = _client.db();

    log.info("db connected", { mongoConfigured: true });

    if (!_ensured) {
      _ensured = true;
      await ensureIndexes(_db);
    }

    return _db;
  } catch (e) {
    log.error("db connect failed", { err: safeErr(e) });
    _client = null;
    _db = null;
    return null;
  }
}

async function ensureIndexes(db) {
  try {
    await db.collection("user_links").createIndex(
      { userId: 1, categoryKey: 1 },
      { unique: true }
    );
    await db.collection("user_links").createIndex({ userId: 1, updatedAt: -1 });

    await db.collection("pending_states").createIndex(
      { userId: 1 },
      { unique: true }
    );
    await db.collection("pending_states").createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0 }
    );

    log.info("db indexes ensured");
  } catch (e) {
    log.error("db ensureIndexes failed", { err: safeErr(e) });
  }
}

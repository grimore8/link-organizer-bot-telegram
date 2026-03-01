import "dotenv/config";

import { run } from "@grammyjs/runner";

import { cfg } from "./lib/config.js";
import { log, safeErr } from "./lib/logger.js";
import { createBot } from "./bot.js";
import { registerCommands } from "./commands/loader.js";
import { buildBotProfile } from "./lib/botProfile.js";

process.on("unhandledRejection", (e) => {
  log.error("unhandledRejection", { err: safeErr(e) });
  process.exit(1);
});

process.on("uncaughtException", (e) => {
  log.error("uncaughtException", { err: safeErr(e) });
  process.exit(1);
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function boot() {
  log.info("boot start", {
    TELEGRAM_BOT_TOKEN_set: !!cfg.TELEGRAM_BOT_TOKEN,
    MONGODB_URI_set: !!cfg.MONGODB_URI,
    LOG_LEVEL: cfg.LOG_LEVEL || "info",
  });

  if (!cfg.TELEGRAM_BOT_TOKEN) {
    console.error("TELEGRAM_BOT_TOKEN is required. Add it in your environment and redeploy.");
    process.exit(1);
  }

  const botProfile = buildBotProfile();

  const bot = createBot(cfg.TELEGRAM_BOT_TOKEN, { botProfile });

  log.info("grammy init");
  await bot.init();

  await registerCommands(bot);

  try {
    await bot.api.setMyCommands([
      { command: "start", description: "Welcome and examples" },
      { command: "help", description: "Command reference" },
      { command: "save", description: "Save a link" },
      { command: "categories", description: "List categories" },
      { command: "links", description: "List links in a category" },
      { command: "random", description: "Random link from a category" },
      { command: "delete", description: "Delete a link by index" },
      { command: "deletecat", description: "Delete a whole category" },
      { command: "search", description: "Search your links" },
    ]);
  } catch (e) {
    log.warn("setMyCommands failed", { err: safeErr(e) });
  }

  let attempt = 0;
  let backoffMs = 2000;

  while (true) {
    attempt++;
    try {
      log.info("polling start", { attempt });

      await bot.api.deleteWebhook({ drop_pending_updates: true }).catch((e) => {
        log.warn("deleteWebhook failed", { err: safeErr(e) });
      });

      const runner = run(bot, { runner: { concurrency: 1 } });
      await runner.task();

      log.warn("polling stopped unexpectedly");
    } catch (e) {
      const msg = safeErr(e);
      const isConflict = String(msg || "").includes("409") || String(msg || "").toLowerCase().includes("conflict");

      log.error("polling error", { attempt, err: msg, isConflict });

      await sleep(backoffMs);
      backoffMs = Math.min(20000, Math.floor(backoffMs * 1.7));
      continue;
    }

    await sleep(backoffMs);
    backoffMs = Math.min(20000, Math.floor(backoffMs * 1.7));
  }
}

boot().catch((e) => {
  log.error("boot failed", { err: safeErr(e) });
  process.exit(1);
});

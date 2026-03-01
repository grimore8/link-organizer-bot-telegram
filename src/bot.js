import { Bot } from "grammy";
import { log, safeErr } from "./lib/logger.js";
import { registerMessageLinkHandler } from "./handlers/messageLinkHandler.js";

export function createBot(token, { botProfile = "" } = {}) {
  const bot = new Bot(token);

  bot.use(async (ctx, next) => {
    const updateId = ctx.update?.update_id;
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    log.debug("update", { updateId, userId, chatId, type: Object.keys(ctx.update || {})[1] });
    await next();
  });

  bot.catch((err) => {
    log.error("bot error", {
      err: safeErr(err?.error || err),
      updateId: err?.ctx?.update?.update_id,
    });
  });

  registerMessageLinkHandler(bot);

  bot.on("message:text", async (ctx, next) => {
    const raw = ctx.message?.text || "";
    if (raw.startsWith("/")) return next();

    const chatType = ctx.chat?.type || "private";
    const isPrivate = chatType === "private";

    if (!isPrivate) return next();

    const msg = [
      "I can save links for you 🔗",
      "Try /save work https://example.com or paste a link.",
      "Use /help for all commands.",
    ].join("\n");

    await ctx.reply(msg);
  });

  bot.api.setMyDescription?.(botProfile || "").catch(() => {});

  return bot;
}

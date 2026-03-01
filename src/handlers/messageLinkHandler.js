import { InlineKeyboard } from "grammy";
import { cfg } from "../lib/config.js";
import { log } from "../lib/logger.js";
import { extractFirstUrl, isValidHttpUrl, normalizeCategory, normalizeUrl, shortUrl } from "../lib/text.js";
import { listCategories, addLink } from "../services/linkStore.js";
import { setPendingSave, getPending, clearPending } from "../services/pendingState.js";

function isGroupChat(ctx) {
  const t = ctx.chat?.type;
  return t === "group" || t === "supergroup";
}

function isAddressedInGroup(ctx, raw) {
  if (!isGroupChat(ctx)) return true;

  const botUsername = ctx.me?.username || ctx.botInfo?.username || "";
  if (!botUsername) return false;

  const replyTo = ctx.message?.reply_to_message;
  const isReplyToBot =
    !!(replyTo?.from?.is_bot) &&
    String(replyTo?.from?.username || "").toLowerCase() === String(botUsername).toLowerCase();

  if (isReplyToBot) return true;

  const ents = Array.isArray(ctx.message?.entities) ? ctx.message.entities : [];
  const mentioned = ents.some((e) => {
    if (!e || e.type !== "mention") return false;
    const s = String(raw || "").slice(e.offset, e.offset + e.length);
    return s.toLowerCase() === ("@" + String(botUsername).toLowerCase());
  });

  return mentioned;
}

function buildCategoryKeyboard(categories) {
  const kb = new InlineKeyboard();

  const uniq = [];
  const seen = new Set();
  for (const c of categories) {
    if (!c) continue;
    const { key, display } = normalizeCategory(c);
    if (seen.has(key)) continue;
    seen.add(key);
    uniq.push({ key, display });
    if (uniq.length >= 6) break;
  }

  const withUncat = [{ key: "uncategorized", display: "uncategorized" }, ...uniq.filter((c) => c.key !== "uncategorized")];

  for (let i = 0; i < withUncat.length; i++) {
    const c = withUncat[i];
    kb.text(c.display, `savecat:${encodeURIComponent(c.key)}`);
    if ((i + 1) % 2 === 0) kb.row();
  }

  kb.row();
  kb.text("Cancel", "savecat:cancel");

  return kb;
}

export function registerMessageLinkHandler(bot) {
  bot.on("message:text", async (ctx, next) => {
    const raw = ctx.message?.text || "";
    if (raw.startsWith("/")) return next();

    if (isGroupChat(ctx) && !isAddressedInGroup(ctx, raw)) return next();

    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    if (!userId || !chatId) return next();

    const pendingRes = await getPending(userId);
    const pending = pendingRes.ok ? pendingRes.pending : null;

    if (pending && pending.type === "save_link") {
      const categoryText = String(raw || "").trim();
      if (!categoryText) {
        await ctx.reply("Tell me a category name, or tap a button 🙂");
        return;
      }

      if (/^cancel$/i.test(categoryText)) {
        await clearPending(userId);
        await ctx.reply("Okay, canceled.");
        return;
      }

      const cat = normalizeCategory(categoryText);
      const saveRes = await addLink({
        userId,
        categoryKey: cat.key,
        categoryDisplay: cat.display,
        url: pending.url,
        normalizedUrl: pending.normalizedUrl,
      });

      await clearPending(userId);

      if (!saveRes.ok) {
        await ctx.reply("Couldn’t save that right now. Try again in a moment.");
        return;
      }

      await ctx.reply(`Saved to “${cat.display}” as #${saveRes.index} ✅\n${shortUrl(pending.url)}`);
      return;
    }

    const url = extractFirstUrl(raw);
    if (!url) return next();

    if (!isValidHttpUrl(url)) {
      await ctx.reply("That link doesn’t look valid. Try a full http/https URL.");
      return;
    }

    const normalizedUrl = normalizeUrl(url);

    const catsRes = await listCategories(userId);
    const recent = (catsRes.ok ? catsRes.categories : [])
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 6)
      .map((c) => c.display);

    await setPendingSave({ userId, chatId, url, normalizedUrl, recentCategories: recent });

    const kb = buildCategoryKeyboard(recent);
    await ctx.reply(`Got it 👍 Where should I save this link?\n${shortUrl(url)}`, { reply_markup: kb });
  });

  bot.callbackQuery(/^savecat:/, async (ctx) => {
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    if (!userId || !chatId) return;

    const data = String(ctx.callbackQuery?.data || "");
    const payload = data.slice("savecat:".length);

    if (payload === "cancel") {
      await clearPending(userId);
      await ctx.answerCallbackQuery({ text: "Canceled" });
      try {
        await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      } catch (e) {
        log.debug("editMessageReplyMarkup failed", { err: String(e?.message || e) });
      }
      return;
    }

    const key = decodeURIComponent(payload || "");
    const pendingRes = await getPending(userId);
    const pending = pendingRes.ok ? pendingRes.pending : null;

    if (!pending || pending.type !== "save_link") {
      await ctx.answerCallbackQuery({ text: "That request expired. Send the link again." });
      return;
    }

    const cat = normalizeCategory(key);

    const saveRes = await addLink({
      userId,
      categoryKey: cat.key,
      categoryDisplay: cat.display,
      url: pending.url,
      normalizedUrl: pending.normalizedUrl,
    });

    await clearPending(userId);

    if (!saveRes.ok) {
      await ctx.answerCallbackQuery({ text: "Couldn’t save right now" });
      await ctx.reply("Couldn’t save that right now. Try again in a moment.");
      return;
    }

    await ctx.answerCallbackQuery({ text: "Saved" });
    try {
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
    } catch (e) {
      log.debug("editMessageReplyMarkup failed", { err: String(e?.message || e) });
    }

    await ctx.reply(`Saved to “${cat.display}” as #${saveRes.index} ✅\n${shortUrl(pending.url)}`);
  });
}

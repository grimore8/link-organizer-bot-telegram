import { InlineKeyboard } from "grammy";
import { normalizeCategory } from "../lib/text.js";
import { listLinks, deleteCategory } from "../services/linkStore.js";
import { setPendingDeleteCat, getPending, clearPending } from "../services/pendingState.js";

export default function register(bot) {
  bot.command("deletecat", async (ctx) => {
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    if (!userId || !chatId) return;

    const raw = String(ctx.message?.text || "");
    const arg = raw.split(/\s+/).slice(1).join(" ").trim();

    if (!arg) {
      await ctx.reply("Which category should I delete?\nExample: /deletecat work");
      return;
    }

    const cat = normalizeCategory(arg);

    const linksRes = await listLinks(userId, cat.key);
    if (!linksRes.ok) {
      await ctx.reply("I can’t access the database right now, sorry.");
      return;
    }

    const count = linksRes.links.length;
    if (!count) {
      await ctx.reply(`“${cat.display}” is empty (or doesn’t exist). Nothing to delete.`);
      return;
    }

    await setPendingDeleteCat({
      userId,
      chatId,
      categoryKey: cat.key,
      categoryDisplay: linksRes.display || cat.display,
    });

    const kb = new InlineKeyboard()
      .text("Confirm", `delcat:confirm:${encodeURIComponent(cat.key)}`)
      .text("Cancel", `delcat:cancel:${encodeURIComponent(cat.key)}`);

    await ctx.reply(
      `Are you sure you want to delete “${linksRes.display || cat.display}” and its ${count} link(s)?`,
      { reply_markup: kb }
    );
  });

  bot.callbackQuery(/^delcat:(confirm|cancel):/, async (ctx) => {
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    if (!userId || !chatId) return;

    const data = String(ctx.callbackQuery?.data || "");
    const parts = data.split(":");
    const action = parts[1];
    const key = decodeURIComponent(parts.slice(2).join(":"));

    const pendingRes = await getPending(userId);
    const pending = pendingRes.ok ? pendingRes.pending : null;

    if (!pending || pending.type !== "delete_category" || pending.categoryKey !== key) {
      await ctx.answerCallbackQuery({ text: "That confirmation expired. Run /deletecat again." });
      return;
    }

    if (action === "cancel") {
      await clearPending(userId);
      await ctx.answerCallbackQuery({ text: "Canceled" });
      try {
        await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      } catch {}
      await ctx.reply("Okay, canceled.");
      return;
    }

    const res = await deleteCategory(userId, key);
    await clearPending(userId);

    if (!res.ok) {
      await ctx.answerCallbackQuery({ text: "Failed" });
      await ctx.reply("Couldn’t delete that category right now. Try again in a moment.");
      return;
    }

    await ctx.answerCallbackQuery({ text: "Deleted" });
    try {
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
    } catch {}

    await ctx.reply(`Deleted category “${res.display || key}” ✅ (${res.count || 0} link(s) removed)`);
  });
}

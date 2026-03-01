import { normalizeCategory, shortUrl } from "../lib/text.js";
import { randomLink } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("random", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const raw = String(ctx.message?.text || "");
    const arg = raw.split(/\s+/).slice(1).join(" ").trim();

    if (!arg) {
      await ctx.reply("Pick from which category?\nExample: /random work");
      return;
    }

    const cat = normalizeCategory(arg);
    const res = await randomLink(userId, cat.key);

    if (!res.ok) {
      await ctx.reply("I can’t access the database right now, sorry.");
      return;
    }

    if (!res.link) {
      await ctx.reply(`No links in “${cat.display}”. Try /links ${cat.display}`);
      return;
    }

    await ctx.reply(`🎲 ${shortUrl(res.link.url, 150)}`);
  });
}

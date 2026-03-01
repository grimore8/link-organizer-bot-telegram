import { shortUrl } from "../lib/text.js";
import { searchLinks } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("search", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const raw = String(ctx.message?.text || "");
    const keyword = raw.split(/\s+/).slice(1).join(" ").trim();

    if (!keyword) {
      await ctx.reply("Usage: /search <keyword>\nExample: /search github");
      return;
    }

    const limit = 15;
    const res = await searchLinks(userId, keyword, limit);

    if (!res.ok) {
      await ctx.reply("I can’t search right now, sorry.");
      return;
    }

    if (!res.results.length) {
      await ctx.reply("No matches found. Try a shorter keyword?");
      return;
    }

    const lines = res.results.map((r) => `${r.categoryDisplay} — ${r.index} — ${shortUrl(r.url)}`);

    const footer = res.capped ? `\n\nShowing first ${limit}.` : "";
    await ctx.reply(lines.join("\n") + footer);
  });
}

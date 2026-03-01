import { normalizeCategory, shortUrl } from "../lib/text.js";
import { listLinks } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("links", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const raw = String(ctx.message?.text || "");
    const arg = raw.split(/\s+/).slice(1).join(" ").trim();

    if (!arg) {
      await ctx.reply("Which category?\nExample: /links work");
      return;
    }

    const cat = normalizeCategory(arg);
    const res = await listLinks(userId, cat.key);

    if (!res.ok) {
      await ctx.reply("I can’t access the database right now, sorry.");
      return;
    }

    if (!res.links.length) {
      await ctx.reply(`No links in “${cat.display}”. Save one with /save ${cat.display} https://example.com`);
      return;
    }

    const cap = 30;
    const slice = res.links.slice(0, cap);
    const lines = slice.map((l, i) => `${i + 1}) ${shortUrl(l.url)}`);

    let footer = "";
    if (res.links.length > cap) footer = `\n\nShowing first ${cap} of ${res.links.length}.`;

    await ctx.reply(`Links in “${res.display}”:\n` + lines.join("\n") + footer);
  });
}

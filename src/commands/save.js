import { normalizeCategory, isValidHttpUrl, normalizeUrl, shortUrl } from "../lib/text.js";
import { addLink, defaultCategory } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("save", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const raw = String(ctx.message?.text || "");
    const args = raw.split(/\s+/).slice(1);

    if (!args.length) {
      await ctx.reply("Usage: /save <category> <link>\nExample: /save work https://example.com");
      return;
    }

    let category = "";
    let url = "";

    if (args.length === 1) {
      category = defaultCategory();
      url = args[0];
    } else {
      category = args[0];
      url = args[1];
    }

    const cat = normalizeCategory(category);

    if (!url || !isValidHttpUrl(url)) {
      await ctx.reply("I need a valid link.\nTry: /save work https://example.com");
      return;
    }

    const normalizedUrl = normalizeUrl(url);

    const res = await addLink({
      userId,
      categoryKey: cat.key,
      categoryDisplay: cat.display,
      url,
      normalizedUrl,
    });

    if (!res.ok) {
      await ctx.reply("Couldn’t save that right now. Try again in a moment.");
      return;
    }

    await ctx.reply(`Saved to “${cat.display}” as #${res.index} ✅\n${shortUrl(url)}`);
  });
}

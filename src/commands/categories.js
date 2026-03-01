import { listCategories } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("categories", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const res = await listCategories(userId);
    if (!res.ok) {
      await ctx.reply("I can’t access the database right now, sorry.");
      return;
    }

    if (!res.categories.length) {
      await ctx.reply("No categories yet. Save your first link with /save work https://example.com 🙂");
      return;
    }

    const lines = res.categories.map((c) => `${c.display} (${c.count})`);
    await ctx.reply(lines.join("\n"));
  });
}

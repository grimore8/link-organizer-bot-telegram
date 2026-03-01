import { normalizeCategory, shortUrl } from "../lib/text.js";
import { deleteByIndex } from "../services/linkStore.js";

export default function register(bot) {
  bot.command("delete", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const raw = String(ctx.message?.text || "");
    const args = raw.split(/\s+/).slice(1);

    if (args.length < 2) {
      await ctx.reply("Usage: /delete <category> <index>\nExample: /delete work 2");
      return;
    }

    const cat = normalizeCategory(args[0]);
    const index1 = Number(args[1]);

    if (!Number.isInteger(index1) || index1 <= 0) {
      await ctx.reply("Index must be a number from /links.\nExample: /delete work 2");
      return;
    }

    const res = await deleteByIndex(userId, cat.key, index1);

    if (!res.ok) {
      if (res.code === "OUT_OF_RANGE") {
        await ctx.reply(`That index is out of range. Use 1 to ${res.max}.`);
        return;
      }
      await ctx.reply("Couldn’t delete that right now. Try again in a moment.");
      return;
    }

    await ctx.reply(`Deleted #${index1} from “${res.categoryDisplay || cat.display}” ✅\n${shortUrl(res.removed?.url)}`);
  });
}

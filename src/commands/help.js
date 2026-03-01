export default function register(bot) {
  bot.command("help", async (ctx) => {
    const text = [
      "Here’s what I can do 👇",
      "",
      "/start",
      "/help",
      "/save <category> <link> (category defaults to uncategorized)",
      "/categories",
      "/links <category>",
      "/random <category>",
      "/delete <category> <index> (index comes from /links)",
      "/deletecat <category> (asks to confirm)",
      "/search <keyword>",
      "",
      "Tip: You can also just paste a http/https link and I’ll prompt for a category.",
    ].join("\n");

    await ctx.reply(text);
  });
}

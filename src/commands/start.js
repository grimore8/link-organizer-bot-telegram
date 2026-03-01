export default function register(bot) {
  bot.command("start", async (ctx) => {
    const text = [
      "Hey! I’m Link Organizer Bot 👋🔗",
      "Send me links and I’ll help you save them into categories.",
      "",
      "Try these:",
      "/save work https://example.com",
      "/categories",
      "Or just paste a link and I’ll ask where to save it 🙂",
    ].join("\n");

    await ctx.reply(text);
  });
}

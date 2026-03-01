export function buildBotProfile() {
  return [
    "Purpose: Save, organize, and manage your links by category. Everything is stored per Telegram user.",
    "",
    "Public commands:",
    "/start - Quick intro and examples",
    "/help - Command reference",
    "/save <category> <link> - Save a link (category defaults to uncategorized)",
    "/categories - List your categories with counts",
    "/links <category> - List links in a category with 1-based indexes",
    "/random <category> - Pick a random link from a category",
    "/delete <category> <index> - Delete a link by its index",
    "/deletecat <category> - Delete a whole category (requires confirm button)",
    "/search <keyword> - Search across all your links",
    "",
    "Key rules:",
    "1) Default category is uncategorized when you don’t provide one.",
    "2) In groups, the bot only reacts to explicit commands, or link messages when you mention the bot or reply to it.",
    "3) Deleting a category requires confirmation and expires after about 2 minutes.",
    "4) If you paste a link (not a command), the bot will ask which category to save it in.",
  ].join("\n");
}

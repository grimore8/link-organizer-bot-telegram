Link Organizer Bot

What it does
This bot helps you save, organize, and manage links by category. Your links are stored per Telegram user.

Commands
/start
Sends a quick intro and examples.

/help
Shows all commands and usage notes.

/save <category> <link>
Saves a link to a category.
Example: /save work https://example.com
Note: If you only provide a link, the bot uses the default category uncategorized.

/categories
Lists your categories sorted by name with link counts.

/links <category>
Lists links in a category with 1-based indexes.
Example: /links work

/random <category>
Returns one random link from that category.
Example: /random work

/delete <category> <index>
Deletes a link by its 1-based index within that category.
Example: /delete work 2

/deletecat <category>
Deletes a whole category and all its links. Requires confirmation via inline buttons. The confirmation expires after about 2 minutes.
Example: /deletecat work

/search <keyword>
Searches across all your categories.
Example: /search github
Output format: category — index — link

Non-command behavior (paste a link)
If you send a message that contains a http/https URL (and it is not a slash command), the bot will ask which category to save it in.
You can:
1) Tap a suggested category button
2) Type a category name as your next message

Group chat behavior
To reduce noise in groups, the bot only reacts to:
1) Direct commands like /save, /links, etc.
2) Link messages that mention the bot (like @YourBotName) or reply to the bot

Environment variables
TELEGRAM_BOT_TOKEN
Your Telegram bot token.

MONGODB_URI
MongoDB connection string. This is required for saving links and for pending link/category prompts to survive restarts.

LOG_LEVEL
Optional. One of debug, info, warn, error. Default is info.

Setup
1) npm run install:root
2) Copy .env.sample to .env and fill in TELEGRAM_BOT_TOKEN and MONGODB_URI
3) Run locally: npm run dev
4) Production: npm start

Troubleshooting
If the bot does not respond:
1) Verify TELEGRAM_BOT_TOKEN is set
2) Check logs for polling errors (409 Conflict usually means two instances are running)
3) If link saving doesn’t work, verify MONGODB_URI is set and reachable

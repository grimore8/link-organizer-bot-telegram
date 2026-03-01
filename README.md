Link Organizer Bot

A simple Telegram bot to save and manage your links by category.

Features
1) Save links to categories
2) List categories with counts
3) List links in a category with stable 1-based indexes
4) Delete a link by index
5) Delete a whole category with confirmation
6) Search across your links
7) Paste a link and the bot will ask which category to use

Project layout
src/index.js: boot + polling runner
src/bot.js: bot wiring and handlers
src/commands/*.js: command modules
src/handlers/messageLinkHandler.js: paste-a-link flow and inline buttons
src/lib/mongo.js: MongoDB connection + indexes
src/lib/logger.js: structured logs + safeErr
src/services/: persistence helpers

Setup
1) Install
npm run install:root

2) Configure env
Copy .env.sample to .env and set:
TELEGRAM_BOT_TOKEN
MONGODB_URI
LOG_LEVEL (optional)

3) Run
Dev: npm run dev
Prod: npm start

Commands
/start
/help
/save <category> <link>
/categories
/links <category>
/random <category>
/delete <category> <index>
/deletecat <category>
/search <keyword>

Deployment notes (Render)
1) Use a single service instance to avoid Telegram 409 polling conflicts
2) Set TELEGRAM_BOT_TOKEN and MONGODB_URI in the environment
3) Watch logs for "polling error" entries if deploy overlaps happen

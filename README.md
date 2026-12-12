# Hobbymaxxer

A Discord bot that keeps a personal list of hobbies with priorities and suggests one to do.

## Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications), create an application, open **Bot**, and copy the token. No privileged intents are needed.
2. Invite the bot: **OAuth2 > URL Generator**, tick the `bot` and `applications.commands` scopes, then open the generated URL.
3. `cp .env.example .env` and fill in:
   - `DISCORD_TOKEN`: the bot token (required).
   - `GUILD_ID`: optional server ID. If set, commands register instantly in that server. If empty, they register globally, which can take a while to show up, and also work in DMs with the bot.
4. `npm install`, then `npm start` (this compiles TypeScript and runs the bot). `npm run build` compiles only.

Data is saved to `hobbies.json` in the project folder.

## Commands

Each user has their own list.

- `/hobby add name:<text> [priority:1-5]`: add a hobby. Priority 1 is low, 5 is high, default 3.
- `/hobby remove name:<text>`: remove a hobby (case-insensitive).
- `/hobby list`: show your hobbies.
- `/hobby suggest`: pick a hobby, favoring higher priority and ones not suggested for a while.

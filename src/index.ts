import "dotenv/config";
import {
  Client,
  Events,
  GatewayIntentBits,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { Hobby, load, pickHobby, save } from "./hobbies";

const token = process.env.DISCORD_TOKEN;
const guildId = process.env.GUILD_ID;
if (!token) {
  console.error("DISCORD_TOKEN is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}

const MAX_HOBBIES = 20; // 20 lines x ~90 chars stays under Discord's 2000-char message limit
const MAX_NAME = 40;
const store = load();

const command = new SlashCommandBuilder()
  .setName("hobby")
  .setDescription("Manage your hobby list")
  .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
  .addSubcommand((s) =>
    s
      .setName("add")
      .setDescription("Add a hobby")
      .addStringOption((o) => o.setName("name").setDescription("Hobby name").setRequired(true).setMaxLength(MAX_NAME))
      .addIntegerOption((o) =>
        o.setName("priority").setDescription("1 (low) to 5 (high), default 3").setMinValue(1).setMaxValue(5),
      ),
  )
  .addSubcommand((s) =>
    s
      .setName("remove")
      .setDescription("Remove a hobby")
      .addStringOption((o) => o.setName("name").setDescription("Hobby name").setRequired(true)),
  )
  .addSubcommand((s) => s.setName("list").setDescription("Show your hobbies"))
  .addSubcommand((s) => s.setName("suggest").setDescription("Suggest a hobby to do"));

const when = (h: Hobby) => (h.lastSuggested === null ? "never" : `<t:${Math.floor(h.lastSuggested / 1000)}:R>`);

const client = new Client({ intents: [GatewayIntentBits.Guilds], allowedMentions: { parse: [] } }); // hobby names never ping anyone

client.once(Events.ClientReady, async (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  const defs = [command.toJSON()];
  if (guildId) {
    await (await c.guilds.fetch(guildId)).commands.set(defs);
  } else {
    await c.application.commands.set(defs);
  }
  console.log(`Registered ${defs.length} command(s) (${guildId ? `guild ${guildId}` : "global"})`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "hobby") return;
  const ephemeral = (content: string) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  try {
    const hobbies = (store[interaction.user.id] ??= []);
    const sub = interaction.options.getSubcommand();

    if (sub === "add") {
      const name = interaction.options.getString("name", true).trim();
      const priority = interaction.options.getInteger("priority") ?? 3;
      if (!name) return void (await ephemeral("Name can't be empty."));
      if (hobbies.some((h) => h.name.toLowerCase() === name.toLowerCase()))
        return void (await ephemeral(`**${name}** already exists.`));
      if (hobbies.length >= MAX_HOBBIES) return void (await ephemeral(`You can have at most ${MAX_HOBBIES} hobbies.`));
      hobbies.push({ name, priority, addedAt: Date.now(), lastSuggested: null });
      save(store);
      await interaction.reply(`Added **${name}** (priority ${priority}).`);
    } else if (sub === "remove") {
      const name = interaction.options.getString("name", true).trim().toLowerCase();
      const i = hobbies.findIndex((h) => h.name.toLowerCase() === name);
      if (i === -1) return void (await ephemeral("Hobby not found."));
      const [removed] = hobbies.splice(i, 1);
      save(store);
      await interaction.reply(`Removed **${removed.name}**.`);
    } else if (sub === "list") {
      if (hobbies.length === 0) return void (await ephemeral("No hobbies yet. Use /hobby add"));
      const lines = [...hobbies]
        .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name))
        .map((h) => `**${h.name}**: priority ${h.priority}, last suggested ${when(h)}`);
      await interaction.reply(lines.join("\n"));
    } else if (sub === "suggest") {
      const now = Date.now();
      const pick = pickHobby(hobbies, now);
      if (!pick) return void (await ephemeral("No hobbies yet. Use /hobby add"));
      const last = when(pick);
      pick.lastSuggested = now;
      save(store);
      await interaction.reply(`Try **${pick.name}** (priority ${pick.priority})! Last suggested: ${last}.`);
    }
  } catch (err) {
    console.error(err);
    const msg = { content: "Something went wrong.", flags: MessageFlags.Ephemeral } as const;
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

client.login(token);

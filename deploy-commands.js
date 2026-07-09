import "dotenv/config";
import {REST, Routes, SlashCommandBuilder } from "discord.js";

if (!process.env.DISCORD_TOKEN) {
  throw new Error("Missing DISCORD_TOKEN in .env");
}
if (!process.env.CLIENT_ID) {
  throw new Error("Missing CLIENT_ID in .env");
}
if (!process.env.GUILD_ID) {
  throw new Error("Missing GUILD_ID in .env");
}

const langChoices = [
  { name: "ENGLISH", value: "EN" },
  { name: "FRENCH", value: "FR" },
  { name: "GERMAN", value: "DE" },
  { name: "ITALIAN", value: "IT" },
  { name: "SPANISH", value: "ES" },
];



// TODO more commands here
const commands = [
  new SlashCommandBuilder()
    .setName("setup_threads")
    .setDescription("Create/repair the 5 language threads in the info channel and store their IDs in the database."),

  new SlashCommandBuilder()
    .setName("purge_chats")
    .setDescription("clears all ragnarok group text channels"),

  new SlashCommandBuilder()
    .setName("create_server")
    .setDescription("Create the next server for a given language")
    .addStringOption((o) =>
      o.setName("language")
      .setDescription("language")
      .setRequired(true)
      .addChoices(...langChoices)
    ),

  new SlashCommandBuilder()
    .setName("list_servers")
    .setDescription("list server names (optionally filtered by lang)")
    .addStringOption((o) =>
      o.setName("language")
      .setDescription("filter by language")
      .setRequired(false)
      .addChoices(...langChoices)
    ),

  new SlashCommandBuilder()
    .setName("add_guild")
    .setDescription("add a guild to the contact list")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("server name (e.g. EC-1)")
      .setRequired(true)
      .setAutocomplete(true)
    )
    .addStringOption((o) =>
      o.setName("guild")
      .setDescription("name of the guild")
      .setRequired(true)
    ),

   new SlashCommandBuilder()
    .setName("remove_guild")
    .setDescription("Remove a guild under a server.")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("Server name (e.g., EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("guild")
      .setDescription("Guild name")
      .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("set_guild_note")
    .setDescription("set additional note for guilds")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("server name (e.g. EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) =>
      o.setName("guild")
      .setDescription("name of the guild")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("note")
      .setDescription("guild note")
      .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("list_guilds")
    .setDescription("list all guilds recorded in specified server")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("server name (e.g. EC-1)")
      .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("clear_guild_note")
    .setDescription("clear guild note")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("server name (e.g. EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) =>
      o.setName("guild")
      .setDescription("name of the guild")
      .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("add_contact")
    .setDescription("Add/update a user in a guild with a role label.")
    .addUserOption((o) => 
      o.setName("user")
      .setDescription("User")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("Server name (e.g., EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("guild")
      .setDescription("Guild name")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("role")
      .setDescription("Role label (free text)")
      .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("remove_contact")
    .setDescription("Remove a user from a guild.")
    .addUserOption((o) => 
      o.setName("user")
      .setDescription("User")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("Server name (e.g., EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("guild")
      .setDescription("Guild name")
      .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("list_contacts")
    .setDescription("list all contacts of a given guild from a given server")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("Server the guild is in (e.g., EC-1)")
      .setRequired(true)
    )
    .addStringOption((o) => 
      o.setName("guild")
      .setDescription("Guild name")
      .setRequired(true)
    ),
].map((c) => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

await rest.put(
  Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
  { body: commands }
);

console.log("registered guild slash commands:", commands.map((c) => c.name).join(", "));

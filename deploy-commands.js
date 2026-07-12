import "dotenv/config";
import {REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from "discord.js";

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

const roles = [
  { name: "Captain", value: "Captain" },
  { name: "Vice-Captain", value: "Vice-Cap" },
  { name: "Strategist", value: "Strategist" },
  { name: "Liaison", value: "Liaison" },
  { name: "Mentor", value: "Mentor" },
  { name: "Contact", value: "Contact" },
];


const commands = [
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("what can i do for u on this fine day"),

  new SlashCommandBuilder()
    .setName("setup_threads")
    .setDescription("Create/repair the 5 language threads in the info channel and store their IDs in the database.")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),

  new SlashCommandBuilder()
    .setName("purge_chats")
    .setDescription("clears all ragnarok group text channels")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),

  /*
  new SlashCommandBuilder()
    .setName("tidy_users")
    .setDescription("removes users who left the server")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),
  */

  new SlashCommandBuilder()
    .setName("create_server")
    .setDescription("Create the next server for a given language")
    .addStringOption((o) =>
      o.setName("language")
      .setDescription("language")
      .setRequired(true)
      .addChoices(...langChoices)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),

  new SlashCommandBuilder()
    .setName("list_servers")
    .setDescription("list server names (optionally filtered by lang)")
    .addStringOption((o) =>
      o.setName("language")
      .setDescription("filter by language")
      .setRequired(false)
      .addChoices(...langChoices)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),

  new SlashCommandBuilder()
    .setName("add_guild")
    .setDescription("add a guild to the contact list")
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
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    )
    .addStringOption((o) => 
      o.setName("note")
      .setDescription("guild note")
      .setRequired(true)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    ),

  new SlashCommandBuilder()
    .setName("list_guilds")
    .setDescription("list all guilds recorded in specified server")
    .addStringOption((o) => 
      o.setName("server")
      .setDescription("server name (e.g. EC-1)")
      .setRequired(true)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    )
    .addStringOption((o) => 
      o.setName("role")
      .setDescription("Role label (free text)")
      .setRequired(true)
      .addChoices(...roles)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    )
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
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
      .setAutocomplete(true)
    ),

/* TODO
  new SlashCommandBuilder()
    .setName("server_guide")
    .setDescription("gives u a quick guide of the ragnarok server :3")
    .addStringOption((o) =>
      o.setName("language")
      .setDescription("language of the guide")
      .setRequired(true)
      .addChoices(...langChoices)
    ),
    */
].map((c) => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

await rest.put(
  Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
  { body: commands }
);

console.log("registered guild slash commands:", commands.map((c) => c.name).join(", "));

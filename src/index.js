// src/index.js
import "dotenv/config";
import { Client, GatewayIntentBits, MessageFlags } from "discord.js";
import { readdirSync } from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";


if (!process.env.DISCORD_TOKEN) {
  throw new Error("Missing DISCORD_TOKEN in .env");
}
if (!process.env.CONTACT_LIST_ID) {
  throw new Error("Missing CONTACT_LIST_ID in .env");
}


const MANAGER_ROLE_IDS = (process.env.MANAGER_ROLE_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Per-command policy: decide once, enforce in the router
const COMMAND_POLICY = new Map([
  ["setup_threads", { managerOnly: true }],
  ["create_server", { managerOnly: true }],
  ["list_servers", { managerOnly: true }], // flip to true if you want it restricted
  ["add_guild", { managerOnly: true }],
  ["remove_guild", { managerOnly: true }],
  ["add_contact", { managerOnly: true }],
  ["remove_contact", { managerOnly: true }],
  ["list_contacts", { managerOnly: false }],
  ["list_guilds", { managerOnly: false }],
  ["set_guild_note", { managerOnly: true }],
  ["clear_guild_note", { managerOnly: true }],
  ["purge_chats", {managerOnly: true }],
]);


function hasAnyRole(member, roleIds) {
  return roleIds.some((id) => member?.roles?.cache?.has(id));
}


function checkPolicy(interaction) {
  const policy = COMMAND_POLICY.get(interaction.commandName) ?? { managerOnly: false };

  if (!policy.managerOnly) {return { ok: true }};
  if (MANAGER_ROLE_IDS.length === 0) {
    return { ok: false, reason: "Bot misconfigured: MANAGER_ROLE_IDS is not set." };
  }
  if (!interaction.inGuild()) {
    return { ok: false, reason: "This command can only be used in a server (not DMs)." };
  }
  if (!hasAnyRole(interaction.member, MANAGER_ROLE_IDS)) {
    return { ok: false, reason: "You do not have permission to use this command." };
  }
  return { ok: true };
}


const client = new Client({ intents: [GatewayIntentBits.Guilds] });


// --- Load Commands ---
const commands = new Map();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const commandFiles = readdirSync(path.join(__dirname, "commands")).filter(f => f.endsWith(".js"));

for (const file of commandFiles) {
  const mod = await import(pathToFileURL(path.join(__dirname, "commands", file)).href);
  commands.set(mod.name, mod);
}

client.once("clientReady", () => console.log(`Logged in as ${client.user.tag}`));

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand() && !interaction.isAutocomplete()) { return; }

  const cmd = commands.get(interaction.commandName);
  if (!cmd) { return; }

  // --- autocomplete ---
  if (interaction.isAutocomplete()) {
    if (cmd?.autocomplete) {
      try { await cmd.autocomplete(interaction); }
      catch (err) { console.error("autocomplete error:", err); }
    }
    return;
  }


  // --- slash commands ---
  const perm = checkPolicy(interaction);
  if (!perm.ok) {
    await interaction.reply({ content: perm.reason, flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(err);
    const msg = "command failed. check logs";
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(msg);
    } else {
      await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);


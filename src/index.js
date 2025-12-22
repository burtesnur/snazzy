// src/index.js
import "dotenv/config";
import { Client, GatewayIntentBits, MessageFlags } from "discord.js";
import { ensureLanguageThreads } from "./ensureThreads.js"
import { 
  createNewServer,
  listAllServers,
  listServersForLang,
  addGuild,
  removeGuild,
  setMember,
  removeMember,
} from "./db.js";
import { syncOneServer } from "./sync.js"


if (!process.env.DISCORD_TOKEN) {
  throw new Error("Missing DISCORD_TOKEN in .env");
}
if (!process.env.CONTACT_LIST_ID) {
  throw new Error("Missing CONTACT_LIST_ID in .env");
}


// ------------------------
// Helpers
// ------------------------

function normServerName(s) {
  return String(s).trim().toUpperCase();
}

async function syncAfterChange(serverName) {
  // Keeps behavior consistent: DB is truth, Discord is regenerated.
  // This will throw if language_threads not set up.
  await syncOneServer(client, serverName);
}


const MANAGER_ROLE_IDS = (process.env.MANAGER_ROLE_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);


function hasAnyRole(member, roleIds) {
  const roleCache = member?.roles?.cache;
  if (!roleCache) {return false;}
  return roleIds.some((id) => roleCache.has(id));
}

// Per-command policy: decide once, enforce in the router
const COMMAND_POLICY = new Map([
  ["setup_threads", { managerOnly: true }],
  ["server_create", { managerOnly: true }],
  ["servers_list", { managerOnly: true }], // flip to true if you want it restricted
  ["add_guild", { managerOnly: true }],
  ["remove_guild", { managerOnly: true }],
  ["add_contact", { managerOnly: true }],
  ["remove_contact", { managerOnly: true }],
]);

function checkPolicy(interaction) {
  const policy = COMMAND_POLICY.get(interaction.commandName) ?? { managerOnly: false };

  if (!policy.managerOnly) {return { ok: true }};

  // Fail closed if misconfigured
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


// Minimal client: only needs Guilds intent for slash commands
const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once("clientReady", () => {
  console.log(`Logged in as ${client.user.tag}`);
});


// ----------------------------
// Command handlers
// ----------------------------

async function handleSetupThreads(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const channel = await client.channels.fetch(process.env.CONTACT_LIST_ID);
  if (!channel || !channel.isTextBased()) {
    await interaction.editReply("CONTACT_LIST_ID must be a text channel I can read/write.");
    return;
  }

  const results = await ensureLanguageThreads(channel);

  const lines = results.map((r) => {
    const action = r.created ? "created" : "found";
    return `- ${r.language}: ${action} thread **${r.threadName}** (id: ${r.threadId})`;
  });

  await interaction.editReply(`Setup complete. Stored thread IDs in the database:\n${lines.join("\n")}`);
}// handleSetupThreads


async function handleServerCreate(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const language = interaction.options.getString("language", true);
  const serverRow = createNewServer(language);

  await  interaction.editReply(`created server **${serverRow.name}** for language **${serverRow.language}**.`);
}// handleServerCreate


async function handleServersList(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const language = interaction.options.getString("language", false);

  const names = language
    ? listServersForLang(language)
    : listAllServers();

  if (names.length === 0) {
    await interaction.editReply(language ? `No servers found for **${language}**.` : "No servers found.");
    return;
  }

  // Discord message length limit: keep it compact
  const content = names.join(", ");
  await interaction.editReply(
    language ? `Servers for **${language}**:\n${content}` : `All servers:\n${content}`
  );
}// handleServersList


async function handleAddGuild(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();

  addGuild(server, guild);
  await syncAfterChange(server);

  await interaction.editReply(`Added guild **${guild}** under **${server}** and synced.`);
}// handleAddGuild


async function handleRemoveGuild(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();

  removeGuild(server, guild);
  await syncAfterChange(server);

  await interaction.editReply(`Removed guild **${guild}** under **${server}** and synced.`);
}// handleRemoveGuild


async function handleAddContact(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser("user", true);
  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();
  const role = interaction.options.getString("role", true).trim();

  setMember(server, guild, user.id, role);
  await syncAfterChange(server);

  await interaction.editReply(`Set <@${user.id}> in **${server} / ${guild}** as **${role}** and synced.`);
}// handleAddContact


async function handleRemoveContact(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser("user", true);
  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();

  removeMember(server, guild, user.id);
  await syncAfterChange(server);

  await interaction.editReply(`Removed <@${user.id}> from **${server} / ${guild}** and synced.`);
}// handleRemoveContact



// ----------------------------
// Router handlers
// ----------------------------


// Router: commandName -> handler
const handlers = new Map([
  ["setup_threads", handleSetupThreads],
  ["server_create", handleServerCreate],
  ["servers_list", handleServersList],
  ["add_guild", handleAddGuild],
  ["remove_guild", handleRemoveGuild],
  ["add_contact", handleAddContact],
  ["remove_contact", handleRemoveContact],
]);

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  const handler = handlers.get(interaction.commandName);
  if (!handler) {
    return
  };

  const perm = checkPolicy(interaction);
  if (!perm.ok) {
    await interaction.reply({ content: perm.reason, flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await handler(interaction);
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


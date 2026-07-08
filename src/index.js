// src/index.js
import "dotenv/config";
import { Client, GatewayIntentBits, MessageFlags } from "discord.js";
import { ensureLanguageThreads } from "./ensureThreads.js"
import { 
  createNewServer,
  listAllServers,
  listServersForLang,
  addGuild,
  listGuilds,
  removeGuild,
  setMember,
  removeMember,
  listMembersForGuild,
  addNote,
  clearNote,
  getNote,
} from "./db.js";
import { syncOneServer, syncAllServers} from "./sync.js"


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

const C_CHANNEL_IDS = (process.env.C_CHANNELS ?? "")
  .split('\n')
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

  let msg = 
    "Threads ensured and stored:\n" + 
    results
      .map((r) => `- ${r.language}: ${r.created ? "created" : "found"} thread: **${r.threadName}** (id: ${r.threadID})`)
      .join("\n");

  const syncResult = await syncAllServers(client);
  msg += `\n\nSync complete: ${syncResult.ok}/${syncResult.total} servers updated`;

  if (syncResult.failed.length) {
    const preview = syncResult.failed.slice(0, 10).map((f) => `- ${f.name}: ${f.error}`).join("\n");
    msg += `\nFailures (first ${Math.min(10, syncResult.failed.length)}):\n${preview}`;
  }// if

  await interaction.editReply(msg);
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
  const lines = names.map((r) => `**${r.name}**`);
  const content = lines.join(", ");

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


async function handleAddNote(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();
  const note = interaction.options.getString("note", true).trim();

  addNote(server, guild, note);
  await syncAfterChange(server);
  await interaction.editReply(`set note *${note}* to guild **${guild}** under **${server}** and synced.`);
}// handleAddNote


async function handleClearNote(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();
  clearNote(server, guild);
  await syncAfterChange(server);
  await interaction.editReply(`cleared note of guild **${guild}** under **${server}** and synced.`);
}// handleAddNote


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


async function handleListGuilds(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));

  const rows = listGuilds(server);

  if (!rows || rows.length === 0) {
    await interaction.editReply(`no guilds found for **${server}**.`);
    return;
  }

  const lines = rows.map((name) => `- ${name}`);

    // Discord message limit safety
  const header = `### Guids in **${server}**:\n`;
  const content = header + lines.join("\n");

  await interaction.editReply(content.length > 1900 ? `${header}${lines.slice(0, 50).join("\n")}\n…` : content);

}// handleListGuilds


async function handleListContact(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = normServerName(interaction.options.getString("server", true));
  const guild = interaction.options.getString("guild", true).trim();
  
  const rows = listMembersForGuild(server, guild);

  if (!rows || rows.length === 0) {
    await interaction.editReply(`no contacts found for **${server} / ${guild}**.`);
    return;
  }

  const lines = rows.map((r) => `- <@${r.user_id}> — ${r.role}`);
  const note = getNote(server, guild);
  if (note) {
    lines.push(`-# note: *${note}*`);
  }

    // Discord message limit safety
  const header = `### Contacts for **${server} / ${guild}**:\n`;
  const content = header + lines.join("\n");


  await interaction.editReply(content.length > 1900 ? `${header}${lines.slice(0, 50).join("\n")}\n…` : content);
}// handleListContact


async function handlePurgeChats(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const results = [];
  async function purgeChannel(channel) {
    while (true) {
      const messages = await channel.messages.fetch({ limit:100 });
      if (messages.size === 0) {break;}
      
      await channel.bulkDelete(messages, true);

      await new Promise((res) => setTimeout(res, 1000));
    }
  }// purgeChannel

  for(const channelID of C_CHANNEL_IDS) {
    const channel = interaction.guild.channels.cache.get(channelID);

    if (!channel) {
      results.push(`⚠️ Channel \`${channelID}\` not found.`);
      continue;
    }
    try {
      await purgeChannel(channel);
    } catch (err) {
        results.push(`❌ <#${channelID}> — error: ${err.message}`);
    }
  }
  await interaction.editReply(`**Purge complete"**\n${results.join(`\n`)}`);
}// handlePurgeChats


// ----------------------------
// Router handlers
// ----------------------------


// Router: commandName -> handler
const handlers = new Map([
  ["setup_threads", handleSetupThreads],
  ["create_server", handleServerCreate],
  ["list_servers", handleServersList],
  ["add_guild", handleAddGuild],
  ["remove_guild", handleRemoveGuild],
  ["add_contact", handleAddContact],
  ["list_guilds", handleListGuilds],
  ["remove_contact", handleRemoveContact],
  ["list_contacts", handleListContact],
  ["set_guild_note", handleAddNote],
  ["clear_guild_note", handleClearNote],
  ["purge_chats", handlePurgeChats],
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


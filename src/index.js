// src/index.js
import "dotenv/config";
import { Client, GatewayIntentBits, MessageFlags } from "discord.js";
import { readdirSync } from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { autoRemoveMember, listServersForMember } from "./db.js"
import { syncOneServer } from "./sync.js";


if (!process.env.DISCORD_TOKEN) {
  throw new Error("Missing DISCORD_TOKEN in .env");
}
if (!process.env.CONTACT_LIST_ID) {
  throw new Error("Missing CONTACT_LIST_ID in .env");
}


const client = new Client({ 
  intents: [GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMembers,
  ] 
});


// --- Load Commands ---
const commands = new Map();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const commandFiles = readdirSync(path.join(__dirname, "commands")).filter(f => f.endsWith(".js"));

for (const file of commandFiles) {
  const mod = await import(pathToFileURL(path.join(__dirname, "commands", file)).href);
  commands.set(mod.name, mod);
}

client.once("clientReady", () => console.log(`Logged in as ${client.user.tag}`));

client.on("guildMemberRemove", async (member) => {
  const servers = listServersForMember(member.id);
  autoRemoveMember(member.id);
  for (const server in servers) {
    await syncOneServer(client, server);
  }
  console.log(`removed member ${member.tag} and synced the following servers: ${servers}`);
});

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


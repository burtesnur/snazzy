//list_guilds
import { MessageFlags } from "discord.js";
import { listGuilds } from "../db.js";

export const name = "list_guilds";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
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

}// interaction

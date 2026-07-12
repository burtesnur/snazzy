//add_guild.js
import { MessageFlags } from "discord.js";
import { syncOneServer } from "../sync.js";
import { addGuild } from "../db.js";

export const name = "add_guild";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();

  addGuild(server, guild);
  await syncOneServer(interaction.client, server);

  await interaction.editReply(`Added guild **${guild}** under **${server}** and synced.`);
}// interaction


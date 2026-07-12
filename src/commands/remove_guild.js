//remove_guild.js
import { MessageFlags } from "discord.js";
import { removeGuild } from "../db.js";
import { syncOneServer } from "../sync.js";
import { completeGuild } from "../autocomplete.js";

export const name = "remove_guild";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();

  removeGuild(server, guild);
  await syncOneServer(interaction.client, server);

  await interaction.editReply(`Removed guild **${guild}** under **${server}** and synced.`);
}// interaction

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

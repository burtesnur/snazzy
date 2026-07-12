//clear_guild_note.js
import { MessageFlags } from "discord.js";
import { syncOneServer } from "../sync.js";
import { clearNote } from "../db.js";
import { completeGuild } from "../autocomplete.js";

export const name = "clear_guild_note";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();
  clearNote(server, guild);
  await syncOneServer(interaction.client, server);
  await interaction.editReply(`cleared note of guild **${guild}** under **${server}** and synced.`);
}// interaction

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

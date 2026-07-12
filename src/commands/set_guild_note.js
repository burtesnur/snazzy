//set_guild_note.js
import { MessageFlags } from "discord.js";
import { addNote } from "../db.js";
import { syncOneServer } from "../sync.js";
import { completeGuild } from "../autocomplete.js";

export const name = "set_guild_note";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();
  const note = interaction.options.getString("note", true).trim();

  addNote(server, guild, note);
  await syncOneServer(interaction.client, server);
  await interaction.editReply(`set note *${note}* to guild **${guild}** under **${server}** and synced.`);
}// interaction

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

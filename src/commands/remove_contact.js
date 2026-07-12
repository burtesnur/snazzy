//remove_contact
import { MessageFlags } from "discord.js";
import { syncOneServer } from "../sync.js";
import { removeMember } from "../db.js";
import { completeGuild } from "../autocomplete.js";

export const name = "remove_contact";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser("user", true);
  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();

  removeMember(server, guild, user.id);
  await syncOneServer(interaction.client, server);

  await interaction.editReply(`Removed <@${user.id}> from **${server} / ${guild}** and synced.`);
}// interaction

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

//add_contact.js
import { MessageFlags } from "discord.js";
import { syncOneServer } from "../sync.js";
import { setMember } from "../db.js";
import { completeGuild } from "../autocomplete.js";

export const name = "add_contact";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser("user", true);
  const server = interaction.options.getString("server", true).trim().toUpperCase();
  const guild = interaction.options.getString("guild", true).trim();
  const role = interaction.options.getString("role", true).trim();

  setMember(server, guild, user.id, role);
  await syncOneServer(interaction.client, server);

  await interaction.editReply(`Set <@${user.id}> in **${server} / ${guild}** as **${role}** and synced.`);
}// interaction

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

//list_contacts
import { MessageFlags } from "discord.js";
import { listMembersForGuild } from "../db.js";
import { getNote } from "../db.js";
import { completeGuild } from "../autocomplete.js";

export const name = "list_contacts";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const server = interaction.options.getString("server", true).trim().toUpperCase();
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
}// execute

export async function autocomplete(interaction) {
  await completeGuild(interaction);
}// autocomplete

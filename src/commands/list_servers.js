//list_servers.js
import { MessageFlags } from "discord.js";
import { listServersForLang, listAllServers } from "../db.js";

export const name = "list_servers";

export async function execute(interaction) {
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
}// interaction



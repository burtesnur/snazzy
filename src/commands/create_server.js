// create_server.js
import { MessageFlags } from "discord.js";
import { createNewServer } from "../db.js";

export const name = "create_server";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const language = interaction.options.getString("language", true);
  const serverRow = createNewServer(language);

  await  interaction.editReply(`created server **${serverRow.name}** for language **${serverRow.language}**.`);
}// execute


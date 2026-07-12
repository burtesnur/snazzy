//server_guide
import { MessageFlags, ButtonBuilder, ButtonStyle, ActionRowBuilder } from "discord.js";

export const name = "server_guide";

export async function execute(interaction) {
  const language = interaction.options.getString("language", true);

}// execute

//purge_chats.js
import "dotenv/config";
import { MessageFlags } from "discord.js";

const C_CHANNEL_IDS = (process.env.C_CHANNELS ?? "")
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

export const name = "purge_chats";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const results = [];

  async function purgeChannel(channel) {
    while (true) {
      const messages = await channel.messages.fetch({ limit:100 });
      if (messages.size === 0) {break;}
      
      await channel.bulkDelete(messages, true);

      await new Promise((res) => setTimeout(res, 1000));
    }
  }// purgeChannel

  for(const channelID of C_CHANNEL_IDS) {
    const channel = interaction.guild.channels.cache.get(channelID);

    if (!channel) {
      results.push(`⚠️ Channel \`${channelID}\` not found.`);
      continue;
    }
    try {
      await purgeChannel(channel);
    } catch (err) {
        results.push(`❌ <#${channelID}> — error: ${err.message}`);
    }
  }
  await interaction.editReply(`**Purge complete"**\n${results.join(`\n`)}`);
}// execute

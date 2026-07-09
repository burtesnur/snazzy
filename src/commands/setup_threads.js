//setup_threads.js
import "dotenv/config";
import { MessageFlags } from "discord.js";
import { ensureLanguageThreads } from "../ensureThreads.js"
import { syncAllServers } from "../sync.js";

export const name = "setup_threads";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const channel = await interaction.client.channels.fetch(process.env.CONTACT_LIST_ID);
  if (!channel || !channel.isTextBased()) {
    await interaction.editReply("CONTACT_LIST_ID must be a text channel I can read/write.");
    return;
  }

  const results = await ensureLanguageThreads(channel);

  let msg = 
    "Threads ensured and stored:\n" + 
    results
      .map((r) => `- ${r.language}: ${r.created ? "created" : "found"} thread: **${r.threadName}** (id: ${r.threadID})`)
      .join("\n");

  const syncResult = await syncAllServers(interaction.client);
  msg += `\n\nSync complete: ${syncResult.ok}/${syncResult.total} servers updated`;

  if (syncResult.failed.length) {
    const preview = syncResult.failed.slice(0, 10).map((f) => `- ${f.name}: ${f.error}`).join("\n");
    msg += `\nFailures (first ${Math.min(10, syncResult.failed.length)}):\n${preview}`;
  }// if

  await interaction.editReply(msg);
}// execute

import { listAllServers } from "./db.js";
import { listGuilds } from "./db.js";

export async function completeServer(interaction) {
  const focused = interaction.options.getFocused();
  const servers = listAllServers();
  const filtered = servers
    .filter(s => s.name.toLowerCase().includes(focused.toLowerCase()))
    .slice(0, 25);

  await interaction.respond(filtered.map(s => ({ name: s.name, value: s.name })));

}//completeServer

export async function completeGuild(interaction) {
  const focused = interaction.options.getFocused();
  const server = interaction.options.getString('server');

  if (!server) {
    await  interaction.respond([]);
    return;
  }

  const guilds = listGuilds(server);
  const filtered = guilds
    .filter(g => g.toLowerCase().includes(focused.toLowerCase()))
    .slice(0, 25);

  await interaction.respond(filtered.map(g => ({ name: g, value: g })));
}//completeGuild

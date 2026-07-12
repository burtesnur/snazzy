//help.js
import { 
  MessageFlags, 
  EmbedBuilder, 
  PermissionFlagsBits 
} from "discord.js";

const commands = [
  {
    name: ':blue_circle: /help',
    description: 'help command',
    permissions: null
  },
  {
    name: ':blue_circle: /list_contacts',
    description: 'shows the contacts of given guild \n > usage: `/list_contacts server guildname`',
    permissions: null
  },
  {
    name: ':red_circle: /add_guild',
    description: 'adds a guild to a server \n > usage: `/add_guild server guildname`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':red_circle: /remove_guild',
    description: 'removes a guild and its contacts from the contact list \n > usage: `/remove_guild server guildname`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':red_circle: /add_contact',
    description: 'adds contact person to a guild \n > usage: `/add_contact user server guildname role` \n *if the guild of said name is not yet in the contact list it will create one* \n *if the user is already in the contact list with a different role it will update the role*',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':red_circle: /remove_contact',
    description: 'removes a contact from the list \n > usage: `/remove_contact user server guildname`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':red_circle: /set_guild_note',
    description: 'sets an additional note of information to a guild \n > usage: `/set_guild_note server guildname note`\n *setting a new note will replace the current note of a guild*', 
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':red_circle: /clear_guild_note',
    description: 'removes a note of a guild\n > usage: `/clear_guild_note server guild`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':purple_circle: /purge_chats',
    description: 'clears the ragna group chats (to be used at map resets)\n > usage: `/purge_chats`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':purple_circle: /create_server',
    description: 'adds a new server to the list of servers we have\n > usage: `/create_server language`',
    permissions: PermissionFlagsBits.ManageRoles
  },
  {
    name: ':purple_circle: /setup_threads',
    description: 'refreshes the entire contact list\n > usage: `/setup_threads`',
    permissions: PermissionFlagsBits.ManageRoles
  },
];

export const name = "help";

export async function execute(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const member = interaction.member;
  const visible = commands.filter(
    cmd => cmd.permissions === null || member.permissions.has(cmd.permissions)
  );

  const embed = new EmbedBuilder()
    .setTitle('snazzy help')
    .setAuthor({
      name: 'snazzy',
      icon_url: 'https://static.wikia.nocookie.net/tokyodebunker/images/3/3d/Snazzy.png/revision/latest?cb=20240707063812'
    })
    .setDescription('all the commands snazzy can use to help you in this server!\n ────────────────────────────────────────────');
  visible.forEach(cmd => {embed.addFields({ name: cmd.name, value: cmd.description });
  });

  await interaction.editReply({ embeds: [embed] })
}// execute

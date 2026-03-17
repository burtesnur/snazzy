// src/sync.js
import { 
  getServerTree, 
  getServer, 
  getLanguageThread, 
  setServerMessageId,
  listAllServerNamesOrdered,
  getNote,
} from "./db.js";


function renderServer(serverName) {
  const header = `_ _\n─────────────────────────────
                         ⋆⋅**${serverName}**⋅⋆
─────────────────────────────`

  const tree = getServerTree(serverName);
  if (!tree) {
    return header; 
  }

  const lines =  [header];
  for (const g of tree.guilds) {
    lines.push(`✧ **${g}**`);
    const entries = tree.entriesByGuild.get(g) ?? [];
    if (entries.length === 0) {
      lines.push('-');
    }// if
    for (const e of entries) {
      lines.push(` <@${e.user_id}> — ${e.role}`);
    }// for
    const note = getNote(serverName, g);
    if (note) {
      lines.push(`-# note: *${note}*`);
    }
  }// for
  return lines.join('\n').slice(0, 1999);
}// renderServer


export async function syncOneServer(client, serverName) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`server not found: ${serverName}`);
  }

  const threadRow = getLanguageThread(s.language);
  if (!threadRow) {
    throw new  Error(`Missing language thread for ${s.language}, Run /setup_threads first.`);
  }

  const thread = await client.channels.fetch(threadRow.thread_id);
  if (!thread || !thread.isThread()) {
    throw new Error(`Thread not found for ${s.language} (id=${threadRow.thread_id}).`);
  }

  const content = renderServer(s.name);

  if (s.message_id) {
    try {
      const  msg = await thread.messages.fetch(s.message_id);
      await  msg.edit({ content });
      return;
    } catch (err) {
      if (err.code !== 10008) {
        throw new Error(`Failed to edit message for ${serverName}: ${err.message}`);
      }
    }
  }// if

  const msg = await thread.send({ content });
  setServerMessageId(s.name, msg.id);
}// syncOneServer


export async function syncAllServers(client) {
  const names = listAllServerNamesOrdered();
  let ok = 0;
  const failed = [];

  for (const name of names) {
    try {
      await syncOneServer(client, name);
      ok += 1;
    } catch (e) {
      failed.push({ name, error: e?.message ?? String(e) });
    }
  }

  return { total: names.length, ok, failed };
}// syncAllServers


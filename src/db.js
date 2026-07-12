import Database from "better-sqlite3";

export const db = new Database("bot.db");

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL")


const LANG_TO_PREFIX = {
  EN: "EC",
  FR: "FC",
  DE: "GC",
  IT: "IC",
  ES: "SC",
};


// -----------------------------------------------------------------------
// --                                                                   --
// --                           STATEMENTS                              --
// --                                                                   --
// -----------------------------------------------------------------------


/*
 * === LANGUAGE_THREADS ===
 * language TEXT PRIMARY KEY,
 * thread_id TEXT NOT NULL
 */
const stmtUpsertLanguageThread = db.prepare(`
  INSERT INTO language_threads(language, thread_id)
  VALUES(?, ?)
  ON CONFLICT(language) 
  DO UPDATE SET thread_id = excluded.thread_id
`);


const stmtGetLanguageThread = db.prepare(`
  SELECT thread_id 
  FROM language_threads
  WHERE language = ?
`);


const stmtListLanguageThreads = db.prepare(`
  SELECT language, thread_id 
  FROM language_threads 
  ORDER BY language
`);

/* 
 * == SERVERS ==
 * name TEXT PRIMARY KEY,
 * language TEXT NOT NULL,
 * server_num INTEGER NOT NULL CHECK (server_num >= 1),
 * message_id TEXT,
 * FOREIGN KEY (language) 
 *   REFERENCES language_threads(language) ON DELETE RESTRICT,
 *  UNIQUE (language, server_num)
 */
const stmtNextNum = db.prepare(`
  SELECT COALESCE(MAX(server_num), 0) + 1 AS next_num
  FROM servers
  WHERE language = ?
`);


const stmtInsertServer = db.prepare(`
  INSERT INTO SERVERS (name, language, server_num, message_id)
  VALUES (?, ?, ?, NULL)
`);


const stmtServerByName = db.prepare(`
  SELECT name, language, server_num, message_id
  FROM servers
  WHERE name = ?
`);


const stmtListAllServerNamesOrdered = db.prepare(`
  SELECT name
  FROM servers
  ORDER BY language ASC, server_num ASC
`);


const stmtUpdateServerMessageId = db.prepare(`
  UPDATE servers 
  SET message_id = ? WHERE name = ?
`);


const stmtListServers = db.prepare(`
  SELECT name
  FROM servers
  ORDER BY language, server_num
`);


const stmtListServersByLanguage = db.prepare(`
  SELECT name
  FROM servers
  WHERE language = ?
  ORDER BY server_num
`);


// guilds
const stmtUpsertGuild = db.prepare(`
  INSERT INTO guilds(server_name, name)
  VALUES(?, ?)
  ON CONFLICT(server_name, name) DO NOTHING
`);

// TODO for when im less pussy abt it
const stmtRenameGuild = db.prepare(`
  UPDATE guilds SET name = ? WHERE server_name = ? AND name = ?
`);


const stmtDeleteGuild = db.prepare(`
  DELETE FROM guilds WHERE server_name = ? AND name = ?
`);


const stmtListServerGuilds = db.prepare(`
  SELECT name FROM guilds
  WHERE server_name = ?
  ORDER BY name
`);


const stmtAddNote = db.prepare(`
  UPDATE guilds SET comments = ? WHERE server_name = ? AND name = ?
`);

const stmtClearNote = db.prepare(`
  UPDATE guilds SET comments = NULL WHERE server_name = ? AND name = ?
`);


const stmtGetNote = db.prepare(`
  SELECT comments FROM guilds WHERE server_name = ? AND name = ?
`);


// entries
const stmtUpsertEntry = db.prepare(`
  INSERT INTO entries(server_name, guild_name, user_id, role)
  VALUES(?, ?, ?, ?)
  ON CONFLICT(server_name, guild_name, user_id)
  DO UPDATE SET role = excluded.role
`);


const stmtDeleteEntry = db.prepare(`
  DELETE FROM entries
  WHERE server_name = ? AND guild_name = ? AND user_id = ?
`);

const stmtListEntriesForServer = db.prepare(`
  SELECT guild_name, user_id, role
  FROM entries
  WHERE server_name = ?
  ORDER BY guild_name, user_id
`);


const stmtGetServerByUID = db.prepare(`
  SELECT DISTINCT server_name
  FROM entries
  WHERE user_id = ?
`);

// XXX maybe do this idk m lazy tho
const stmtListAllEntries = db.prepare(`
  SELECT user_id
  FROM entries
`);

const stmtRemoveByUserId = db.prepare(`
  DELETE FROM entries
  WHERE user_id = ?
`);

const stmtListEntriesForGuild = db.prepare(`
  SELECT user_id, role
  FROM entries
  WHERE server_name = ? AND guild_name = ?
  ORDER BY user_id
`);

// -----------------------------------------------------------------------
// --                                                                   --
// --                         LANG-THREAD FCT                           --
// --                                                                   --
// -----------------------------------------------------------------------


export function setLanguageThread(language, threadId) {
  const lang = String(language).trim().toUpperCase();
  if (!LANG_TO_PREFIX[lang]) {
    throw new Error(`invalid language '${language}`);
  }
  stmtUpsertLanguageThread.run(lang, String(threadId));
}// setLanguageThread


export function getLanguageThread(language) {
  const lang = String(language).trim().toUpperCase();
  if (!LANG_TO_PREFIX[lang]) {
    throw new Error(`invalid language '${language}`);
  }
  return stmtGetLanguageThread.get(lang)
}// getLanguageThread


export function listLanguageThreads() {
  return stmtListLanguageThreads.all();
}// listLanguageThreads


// -----------------------------------------------------------------------
// --                                                                   --
// --                           SERVER FCT                              --
// --                                                                   --
// -----------------------------------------------------------------------


/*
 * Create new server for the given language (EN/FR/DE/IT/ES). Server name is
 * generated automatically
 */
export const createNewServer = db.transaction((language) => {
  const lang = String(language).trim().toUpperCase();
  const prefix = LANG_TO_PREFIX[lang];
  if (!prefix) {
    throw new Error(`unsupported language '${language}'.`); 
  }// if

  // ensure lang exists in lang_threads, if you havent inserted it into 
  // language_threads yet, insert them first

  const { next_num: nextNum } = stmtNextNum.get(lang);
  const serverName = `${prefix}-${nextNum}`;

  stmtInsertServer.run(serverName, lang, nextNum);

  return {
    name: serverName,
    language: lang,
    server_num: nextNum,
    message_id: null,
  };
});// createNewServer


export function getServer(serverName) {
  const name = String(serverName).trim().toUpperCase();
  return stmtServerByName.get(name) ?? null;
}


export function setServerMessageId(serverName, messageId) {
  const name = String(serverName).trim().toUpperCase();
  stmtUpdateServerMessageId.run(String(messageId), name);
}// setServerMessageId


export function listServersForMember(userId) {
  return stmtGetServerByUID.all(String(userId));
}

/*
 * lists all servers
 */
export function listAllServers() {
  return stmtListServers.all();
}// listAllServers


export  function listAllServerNamesOrdered() {
  return stmtListAllServerNamesOrdered.all().map((r) => r.name);
}//listAllServerNamesOrdered


/*
 * list servers per language
 */
export function listServersForLang(language) {
  const lang = String(language).trim().toUpperCase();
  return stmtListServersByLanguage.all(lang);
}// listServersForLang


// -----------------------------------------------------------------------
// --                                                                   --
// --                           GUILD FCT                               --
// --                                                                   --
// -----------------------------------------------------------------------


/*
 * adds guild under a server
 * requires the server to exist
 */
export function addGuild(serverName, guildName) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`server not found: ${serverName}`);
  }
  const g = String(guildName).trim();
  if (!g) {
    throw new Error("guild name cannot be empty.");
  }

  stmtUpsertGuild.run(s.name, g);
  return { server_name: s.name, name: g};
}// addGuild


export function removeGuild(serverName, guildName) {
  const s = getServer(serverName);
  if (!s) {
    return;
  }
  stmtDeleteGuild.run(s.name, String(guildName).trim());
}// removeGuild


export function listGuilds(serverName) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`Server not found: ${serverName}`);
  }
  return stmtListServerGuilds.all(s.name).map(r => r.name);
}// listGuilds


export function addNote(serverName, guildName, note) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`Server not found: ${serverName}`);
  }
  stmtAddNote.run(note, serverName, guildName);
}// addNote


export function clearNote(serverName, guildName) {
  const s = getServer(serverName);
  if (!s) {
    return;
  }
  stmtClearNote.run(serverName, guildName);
}// clearNote


export function getNote(serverName, guildName) {
  const s = getServer(serverName);
  if (!s) {
    return;
  }
  const row = stmtGetNote.get(serverName, guildName);
  return row ? row.comments : null;
}


// -----------------------------------------------------------------------
// --                                                                   --
// --                           ENTRY FCT                               --
// --                                                                   --
// -----------------------------------------------------------------------


/**
 * Adds or updates a user in a guild with a role label (upsert).
 * Requires server + guild to exist.
 */
export function setMember(serverName, guildName, userId, roleText) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`Server not found: ${serverName}`);
  }

  const g = String(guildName).trim();
  if (!g) {
    throw new Error("Guild name cannot be empty.");
  }

  // Ensure guild exists; alternatively, you can require it and fail if missing.
  stmtUpsertGuild.run(s.name, g);

  const uid = String(userId).trim();
  if (!uid) {
    throw new Error("User ID cannot be empty.");
  }

  const role = String(roleText).trim();
  if (!role) {
    throw new Error("Role cannot be empty.");
  }

  stmtUpsertEntry.run(s.name, g, uid, role);
  return { server_name: s.name, guild_name: g, user_id: uid, role };
}

export function removeMember(serverName, guildName, userId) {
  const s = getServer(serverName);
  if (!s) {
    return;
  }
  stmtDeleteEntry.run(s.name, String(guildName).trim(), String(userId).trim());
}

export function autoRemoveMember(userId) {
  stmtRemoveByUserId.run(String(userId).trim());
}

export function listMembersForGuild(serverName, guildName) {
  const s = getServer(serverName);
  if (!s) {
    throw new Error(`Server not found: ${serverName}`);
  }
  return stmtListEntriesForGuild.all(s.name, String(guildName).trim());
}

/**
 * Fetch a full server "tree" for rendering:
 * - server row
 * - list of guilds
 * - entries grouped by guild_name
 */
export function getServerTree(serverName) {
  const s = getServer(serverName);
  if (!s) {return null;}

  const guilds = stmtListServerGuilds.all(s.name).map(r => r.name);
  const entries = stmtListEntriesForServer.all(s.name);

  const byGuild = new Map();
  for (const e of entries) {
    if (!byGuild.has(e.guild_name)) {
      byGuild.set(e.guild_name, []);
    }
    byGuild.get(e.guild_name).push({ user_id: e.user_id, role: e.role });
  }

  return { server: s, guilds, entriesByGuild: byGuild };
}


import Database from "better-sqlite3";

export const db = new Database("bot.db");

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL")


// -----------------------------------------------------------------------
// --                                                                   --
// --                           SERVER CMDS                             --
// --                                                                   --
// -----------------------------------------------------------------------


const LANG_TO_PREFIX = {
  English: "EC",
  French: "FC",
  German: "GC",
  Italian: "IC",
  Spanish: "SC",
};


// ---------
// Satements
// ---------


const stmtNextNum = db.prepare(`
  SELECT COALESCE(MAX(server_num, 0) + 1 AS next_num
  FROM servers
  WHERE language = ?
`);


const stmtInsertServer = db.prepare(`
  INSERT INTO SERVERS (name, language, server_num, message_id)
  VALUES (?, ?, ?, NULL)
`);


const stmtListServers = db.prepare(`
  SELECT name, language, server_num, message_id
  FROM servers
  ORDER BY langugae, server_num
`);


const stmtListServersByLanguage = db.prepare(`
  SELECT name, server_num, message_id
  FROM servers
  ORDER BY server_num
`);

// --------------
// core functions
// --------------


/*
 */

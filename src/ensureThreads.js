//  src/ensureThreads.js
import { setLanguageThread } from "./db.js";

const LANG_THREADS = [
  ["EN", "English Servers"],
  ["FR", "French Servers"],
  ["DE", "German Servers"],
  ["IT", "Italian Servers"],
  ["ES", "Spanish Servers"],
];


export async function ensureLanguageThreads(channel) {
  const active = await channel.threads.fetchActive();
  const archived = await channel.threads.fetchArchived({ limit: 100 });

  const threadsByName = new Map()

  for (const t of active.threads.values()) {
    threadsByName.set(t.name, t);
  }
  for (const t of archived.threads.values()) {
    if (!threadsByName.has(t.name)) {
      threadsByName.set(t.name, t);
    }// if
  }// for

  const results = [];

  for (const [lang, threadName] of LANG_THREADS) {
    let thread = threadsByName.get(threadName);
    let created = false;
    
    if (!thread) {
      thread = await channel.threads.create({
        name: threadName,
        autoArchiveDuration: 10080,
        reason: `Bootstrap language thread ${lang}`,
      });
      created = true;
    }// if

    setLanguageThread(lang, thread.id);

    results.push({
      language: lang,
      threadName: threadName,
      threadID: thread.id,
      created,
    });
  }
  return results;
}// ensureLanguageThreads

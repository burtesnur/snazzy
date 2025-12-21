//  src/ensureThreads.js
import { setLanguageThread } from "./db.js";

const LANG_THREADS = [
  ["EN", "English Servers"],
  ["FR", "French Servers"],
  ["DE", "German Servers"],
  ["IT", "Italian Servers"],
  ["ES", "Spanish Servers"],
];


export async function ensureLanguageThreads(client) {
  const channel = await client.channels.fetch(process.env.INFO_CHANNEL_ID);
  if (!channel || !channel.isTextBased()) {
    throw new Error("log channel needs to be a text channel.");
  }// if

  const active = await channel.threads.fetchActive();
  const threadsByName = new Map(active.threads.map(t => [t.name, t]));

  const archived = await channel.threads.fetchArchived({ limit: 100 });
  for (const t of archived.threads.values()) {
    if (!threadsByName.has(t.name)) {
      threadsByName.set(t.name, t);
    }// if
  }// for

  const out = new Map();

  for (const [lang, threadName] of LANG_THREADS) {
    let thread = threadsByName.get(threadName);
    if (!thread) {
      thread = await channel.threads.create({
        name: threadName,
        autoArchiveDuration: 10080,
        reason: `Bootstrap language thread ${lang}`,
      });
    }// if

    setLanguageThread(lang, thread.id);
    out.set(lang, thread);
  }
  return out;
}// ensureLanguageThreads

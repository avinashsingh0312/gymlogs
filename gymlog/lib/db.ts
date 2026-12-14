import "server-only";
import { MongoClient, type Db } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var _gymlogMongo: Promise<MongoClient> | undefined;
}

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (local) or your Vercel project settings.");
  if (!global._gymlogMongo) {
    global._gymlogMongo = new MongoClient(uri, { maxPoolSize: 5 }).connect().catch((e) => {
      global._gymlogMongo = undefined;
      throw e;
    });
  }
  const client = await global._gymlogMongo;
  return client.db(process.env.MONGODB_DB || "gymlog");
}

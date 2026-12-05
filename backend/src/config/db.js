import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connect to MongoDB.
 * - If MONGO_URI is set, connect to that database (Atlas or local).
 * - Otherwise (development only) start a throwaway in-memory MongoDB,
 *   so the project runs without installing anything.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGO_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    // MongoDB has no Windows-ARM build; the x64 build runs fine under emulation there.
    const isWinArm = process.platform === 'win32' && process.arch === 'arm64';
    memoryServer = await MongoMemoryServer.create(isWinArm ? { binary: { arch: 'x64' } } : {});
    uri = memoryServer.getUri();
    console.warn('⚠  No MONGO_URI set — using an in-memory database (data is lost on restart).');
  }

  await mongoose.connect(uri);
  console.log(`✔  MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

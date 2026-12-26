import mongoose from 'mongoose';

/**
 * Connects Mongoose to MongoDB using the supplied URI.
 */
export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Gracefully closes the active Mongoose connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

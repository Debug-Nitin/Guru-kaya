import mongoose from 'mongoose'

/**
 * Cached Mongoose connection promise for Vercel serverless.
 * Re-uses the existing connection across warm function invocations.
 */
let cached = global.__mongooseConn

if (!cached) {
  cached = global.__mongooseConn = { conn: null, promise: null }
}

export async function connectDB() {
  if (cached.conn) return cached.conn

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI
    if (!uri) {
      throw new Error('MONGODB_URI is not defined in environment variables.')
    }

    cached.promise = mongoose
      .connect(uri, {
        dbName: 'guru_kaya',
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      })
      .then((m) => {
        console.log('MongoDB connected to guru_kaya')
        return m
      })
  }

  cached.conn = await cached.promise
  return cached.conn
}

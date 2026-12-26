import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});

export const Counter = mongoose.model('Counter', counterSchema);

/**
 * Generates sequential human-friendly identifiers such as INC-1001.
 */
export async function getNextSequence(counterName, startAt = 1000) {
  const existing = await Counter.findById(counterName);
  if (!existing) {
    try {
      await Counter.create({ _id: counterName, seq: startAt });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }

  const updated = await Counter.findByIdAndUpdate(
    counterName,
    { $inc: { seq: 1 } },
    { new: true }
  );
  return updated.seq;
}

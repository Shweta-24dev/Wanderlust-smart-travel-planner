import mongoose from 'mongoose';

// Every JSON response gets `id` instead of `_id`/`__v`.
mongoose.set('toJSON', {
  transform: (_doc, ret) => {
    if (ret._id !== undefined) ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

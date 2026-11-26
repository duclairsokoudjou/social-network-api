import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  departurePlace: { type: String, required: true, trim: true },
  departureTime: { type: Date, required: true },
  price: { type: Number, required: true, min: 0 },
  seats: { type: Number, required: true, min: 1 },
  // Temps d'écart maximum accepté, en minutes (ex : 30)
  maxDetourMinutes: { type: Number, required: true, min: 0 }
}, {
  collection: 'carpools',
  minimize: false,
  versionKey: false,
  timestamps: true
}).set('toJSON', {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  }
});

export default Schema;
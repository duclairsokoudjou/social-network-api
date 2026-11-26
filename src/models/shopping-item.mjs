import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  arrivalTime: { type: Date, required: true }
}, {
  collection: 'shopping_items',
  minimize: false,
  versionKey: false,
  timestamps: true
});

// Chaque chose apportée doit être unique par événement
// (strength: 2 -> "Chips" et "chips" sont considérés comme identiques)
Schema.index(
  { event: 1, name: 1 },
  { unique: true, collation: { locale: 'fr', strength: 2 } }
);

Schema.set('toJSON', {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  }
});

export default Schema;
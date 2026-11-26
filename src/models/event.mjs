import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: {
    type: Date,
    required: true,
    validate: {
      validator(value) {
        return !this.startDate || value >= this.startDate;
      },
      message: 'endDate must be after startDate'
    }
  },
  location: { type: String, required: true },
  coverPhoto: String,
  visibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'public'
  },
  organizers: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    validate: {
      validator: (value) => value.length > 0,
      message: 'An event needs at least one organizer'
    }
  },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  hasTicketing: { type: Boolean, default: false },
  hasShoppingList: { type: Boolean, default: false },
  hasCarpool: { type: Boolean, default: false }
}, {
  collection: 'events',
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
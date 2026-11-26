import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  title: { type: String, default: '' },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null }
}, {
  collection: 'threads',
  minimize: false,
  versionKey: false,
  timestamps: true
});

// Règle du sujet : lié à 1 groupe OU 1 événement, mais pas les deux
Schema.pre('validate', function checkGroupOrEvent(next) {
  const hasGroup = Boolean(this.group);
  const hasEvent = Boolean(this.event);

  if (hasGroup === hasEvent) {
    this.invalidate('group', 'A thread must be linked to a group OR an event, not both');
  }

  next();
});

Schema.set('toJSON', {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  }
});

export default Schema;

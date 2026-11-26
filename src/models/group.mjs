import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  icon: String,
  coverPhoto: String,
  type: {
    type: String,
    enum: ['public', 'private', 'secret'],
    default: 'public'
  },
  allowMemberPosts: { type: Boolean, default: true },
  allowMemberEvents: { type: Boolean, default: false },
  admins: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    validate: {
      validator: (value) => value.length > 0,
      message: 'A group needs at least one admin'
    }
  },
  members: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    validate: {
      validator: (value) => value.length > 0,
      message: 'A group needs at least one member'
    }
  }
}, {
  collection: 'groups',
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
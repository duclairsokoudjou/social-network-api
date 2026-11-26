import mongoose from 'mongoose';

const Schema = new mongoose.Schema({
  ticketType: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketType', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  firstname: { type: String, required: true, trim: true },
  lastname: { type: String, required: true, trim: true },
  // L'email sert à reconnaître la personne (1 seul billet par personne)
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  address: {
    street: { type: String, required: true },
    zipCode: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, required: true }
  },
  purchaseDate: { type: Date, default: Date.now }
}, {
  collection: 'tickets',
  minimize: false,
  versionKey: false,
  timestamps: true
});

// Une personne extérieure ne peut obtenir qu'un seul billet par événement
Schema.index({ event: 1, email: 1 }, { unique: true });

Schema.set('toJSON', {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  }
});

export default Schema;
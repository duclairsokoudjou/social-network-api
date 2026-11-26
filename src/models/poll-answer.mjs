import mongoose from 'mongoose';

// La réponse d'UN participant à UN sondage : un choix par question
const Schema = new mongoose.Schema({
  poll: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [{
    _id: false,
    question: { type: mongoose.Schema.Types.ObjectId, required: true },
    option: { type: String, required: true }
  }]
}, {
  collection: 'poll_answers',
  minimize: false,
  versionKey: false,
  timestamps: true
});

// Un participant ne peut répondre qu'une seule fois à un même sondage
Schema.index({ poll: 1, user: 1 }, { unique: true });

Schema.set('toJSON', {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  }
});

export default Schema;
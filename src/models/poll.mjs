import mongoose from 'mongoose';

// Une question : un texte + au moins 2 choix possibles
const QuestionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
  options: {
    type: [String],
    validate: {
      validator: (value) => value.length >= 2,
      message: 'A question needs at least 2 options'
    }
  }
}, {
  versionKey: false
});

const Schema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  questions: {
    type: [QuestionSchema],
    validate: {
      validator: (value) => value.length > 0,
      message: 'A poll needs at least one question'
    }
  }
}, {
  collection: 'polls',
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
import PollAnswerModel from '../models/poll-answer.mjs';
import { isParticipant } from '../utils/event-access.mjs';

const PollAnswers = class PollAnswers {
  constructor(app, connect) {
    this.app = app;
    this.PollAnswerModel = connect.model('PollAnswer', PollAnswerModel);
    this.PollModel = connect.model('Poll');
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: 409, message: 'This user has already answered this poll' });
    }

    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] poll-answers -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // Vérifie qu'il y a exactement 1 réponse valide par question.
  // Renvoie un message d'erreur, ou null si tout est correct.
  checkAnswers(poll, answers) {
    if (!Array.isArray(answers) || answers.length !== poll.questions.length) {
      return 'You must give exactly one answer per question';
    }

    for (let i = 0; i < poll.questions.length; i += 1) {
      const question = poll.questions[i];
      const found = answers.filter((a) => String(a.question) === String(question._id));

      if (found.length !== 1) {
        return `Question "${question.text}" must have exactly one answer`;
      }

      if (!question.options.includes(found[0].option)) {
        return `"${found[0].option}" is not a valid option for "${question.text}"`;
      }
    }

    return null;
  }

  // C : POST /poll/:id/answer
  // body : { user, answers: [{ question: <id question>, option: 'Pizza' }] }
  create() {
    this.app.post('/poll/:id/answer', async (req, res) => {
      try {
        const poll = await this.PollModel.findById(req.params.id);

        if (!poll) {
          return res.status(404).json({ code: 404, message: 'Poll not found' });
        }

        // Règle : seuls les participants de l'événement peuvent répondre
        const event = await this.EventModel.findById(poll.event);

        if (!event || !isParticipant(event, req.body.user)) {
          return res.status(403).json({ code: 403, message: 'Only participants of the event can answer' });
        }

        // Règle : 1 seul choix par question, parmi les options proposées
        const error = this.checkAnswers(poll, req.body.answers);

        if (error) {
          return res.status(400).json({ code: 400, message: error });
        }

        const answer = await new this.PollAnswerModel({
          poll: poll._id,
          user: req.body.user,
          answers: req.body.answers
        }).save();

        return res.status(201).json(answer);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /poll-answer/:id
  showById() {
    this.app.get('/poll-answer/:id', (req, res) => {
      this.PollAnswerModel.findById(req.params.id)
        .populate('user', 'firstname lastname')
        .then((answer) => {
          if (!answer) {
            return res.status(404).json({ code: 404, message: 'Answer not found' });
          }
          return res.status(200).json(answer);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /poll/:id/answers -> toutes les réponses d'un sondage
  search() {
    this.app.get('/poll/:id/answers', (req, res) => {
      this.PollAnswerModel.find({ poll: req.params.id })
        .populate('user', 'firstname lastname')
        .then((answers) => res.status(200).json(answers))
        .catch((err) => this.handleError(res, err));
    });
  }

  // Résultats : GET /poll/:id/results -> nombre de votes par option
  results() {
    this.app.get('/poll/:id/results', async (req, res) => {
      try {
        const poll = await this.PollModel.findById(req.params.id);

        if (!poll) {
          return res.status(404).json({ code: 404, message: 'Poll not found' });
        }

        const answers = await this.PollAnswerModel.find({ poll: poll._id });

        const results = poll.questions.map((question) => ({
          question: question.text,
          options: question.options.map((option) => ({
            option,
            votes: answers.filter((answer) => answer.answers.some(
              (a) => String(a.question) === String(question._id) && a.option === option
            )).length
          }))
        }));

        return res.status(200).json({
          poll: poll.title,
          totalAnswers: answers.length,
          results
        });
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // U : PUT /poll-answer/:id  body : { answers: [...] } -> changer ses choix
  update() {
    this.app.put('/poll-answer/:id', async (req, res) => {
      try {
        const answer = await this.PollAnswerModel.findById(req.params.id);

        if (!answer) {
          return res.status(404).json({ code: 404, message: 'Answer not found' });
        }

        const poll = await this.PollModel.findById(answer.poll);
        const error = this.checkAnswers(poll, req.body.answers);

        if (error) {
          return res.status(400).json({ code: 400, message: error });
        }

        answer.answers = req.body.answers;
        await answer.save();

        return res.status(200).json(answer);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // D : DELETE /poll-answer/:id
  deleteById() {
    this.app.delete('/poll-answer/:id', (req, res) => {
      this.PollAnswerModel.findByIdAndDelete(req.params.id)
        .then((answer) => {
          if (!answer) {
            return res.status(404).json({ code: 404, message: 'Answer not found' });
          }
          return res.status(200).json(answer);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  run() {
    this.create();
    this.showById();
    this.search();
    this.results();
    this.update();
    this.deleteById();
  }
};

export default PollAnswers;
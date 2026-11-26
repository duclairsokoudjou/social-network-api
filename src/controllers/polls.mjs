import PollModel from '../models/poll.mjs';
import pick from '../utils/pick.mjs';
import { isOrganizer } from '../utils/event-access.mjs';

const Polls = class Polls {
  constructor(app, connect) {
    this.app = app;
    this.PollModel = connect.model('Poll', PollModel);
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] polls -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /poll
  // body : { event, author, title, questions: [{ text, options: ['A', 'B'] }] }
  create() {
    this.app.post('/poll', async (req, res) => {
      try {
        const event = await this.EventModel.findById(req.body.event);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Event not found' });
        }

        // Règle : un sondage est créé par un organisateur
        if (!isOrganizer(event, req.body.author)) {
          return res.status(403).json({ code: 403, message: 'Only organizers can create a poll' });
        }

        const poll = await new this.PollModel(req.body).save();
        return res.status(201).json(poll);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /poll/:id
  showById() {
    this.app.get('/poll/:id', (req, res) => {
      this.PollModel.findById(req.params.id)
        .populate('author', 'firstname lastname')
        .then((poll) => {
          if (!poll) {
            return res.status(404).json({ code: 404, message: 'Poll not found' });
          }
          return res.status(200).json(poll);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /polls?event=<id>
  search() {
    this.app.get('/polls', (req, res) => {
      const filter = {};

      if (req.query.event) filter.event = req.query.event;

      this.PollModel.find(filter)
        .then((polls) => res.status(200).json(polls))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /poll/:id -> titre et questions
  update() {
    this.app.put('/poll/:id', (req, res) => {
      const changes = pick(req.body, ['title', 'questions']);

      this.PollModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((poll) => {
          if (!poll) {
            return res.status(404).json({ code: 404, message: 'Poll not found' });
          }
          return res.status(200).json(poll);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /poll/:id
  deleteById() {
    this.app.delete('/poll/:id', (req, res) => {
      this.PollModel.findByIdAndDelete(req.params.id)
        .then((poll) => {
          if (!poll) {
            return res.status(404).json({ code: 404, message: 'Poll not found' });
          }
          return res.status(200).json(poll);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  run() {
    this.create();
    this.showById();
    this.search();
    this.update();
    this.deleteById();
  }
};

export default Polls;
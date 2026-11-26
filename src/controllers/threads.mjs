import ThreadModel from '../models/thread.mjs';

const Threads = class Threads {
  constructor(app, connect) {
    this.app = app;
    this.ThreadModel = connect.model('Thread', ThreadModel);

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] threads -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /thread
  create() {
    this.app.post('/thread', (req, res) => {
      const threadModel = new this.ThreadModel(req.body);

      threadModel.save()
        .then((thread) => res.status(201).json(thread))
        .catch((err) => this.handleError(res, err));
    });
  }

  // R : GET /thread/:id
  showById() {
    this.app.get('/thread/:id', (req, res) => {
      this.ThreadModel.findById(req.params.id)
        .populate('group', 'name type')
        .populate('event', 'name startDate')
        .then((thread) => {
          if (!thread) {
            return res.status(404).json({ code: 404, message: 'Thread not found' });
          }
          return res.status(200).json(thread);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /threads?group=<id>  ou  /threads?event=<id>
  search() {
    this.app.get('/threads', (req, res) => {
      const filter = {};
      const { group, event } = req.query;

      if (group) filter.group = group;
      if (event) filter.event = event;

      this.ThreadModel.find(filter)
        .then((threads) => res.status(200).json(threads))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /thread/:id -> on ne modifie que le titre
  update() {
    this.app.put('/thread/:id', (req, res) => {
      this.ThreadModel.findByIdAndUpdate(req.params.id, { title: req.body.title }, {
        new: true,
        runValidators: true
      })
        .then((thread) => {
          if (!thread) {
            return res.status(404).json({ code: 404, message: 'Thread not found' });
          }
          return res.status(200).json(thread);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /thread/:id
  deleteById() {
    this.app.delete('/thread/:id', (req, res) => {
      this.ThreadModel.findByIdAndDelete(req.params.id)
        .then((thread) => {
          if (!thread) {
            return res.status(404).json({ code: 404, message: 'Thread not found' });
          }
          return res.status(200).json(thread);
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

export default Threads;
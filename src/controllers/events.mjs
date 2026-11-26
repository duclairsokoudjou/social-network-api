import EventModel from '../models/event.mjs';

const Events = class Events {
  constructor(app, connect) {
    this.app = app;
    this.EventModel = connect.model('Event', EventModel);

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] events -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /event -> créer un événement
  create() {
    this.app.post('/event', (req, res) => {
      const eventModel = new this.EventModel(req.body);

      eventModel.save()
        .then((event) => res.status(201).json(event))
        .catch((err) => this.handleError(res, err));
    });
  }

  // R : GET /event/:id -> lire un événement (avec les fiches des users)
  showById() {
    this.app.get('/event/:id', (req, res) => {
      this.EventModel.findById(req.params.id)
        .populate('organizers participants', 'firstname lastname email')
        .then((event) => {
          if (!event) {
            return res.status(404).json({ code: 404, message: 'Event not found' });
          }
          return res.status(200).json(event);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /events -> lister et rechercher
  // ex : /events?name=anniv&visibility=public&location=Paris&from=2026-12-01&to=2026-12-31
  search() {
    this.app.get('/events', (req, res) => {
      const filter = {};
      const {
        name, location, visibility, from, to
      } = req.query;

      if (name) filter.name = { $regex: name, $options: 'i' };
      if (location) filter.location = { $regex: location, $options: 'i' };
      if (visibility) filter.visibility = visibility;
      if (from || to) {
        filter.startDate = {};
        if (from) filter.startDate.$gte = new Date(from);
        if (to) filter.startDate.$lte = new Date(to);
      }

      this.EventModel.find(filter)
        .then((events) => res.status(200).json(events))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /event/:id -> modifier un événement
  update() {
    this.app.put('/event/:id', (req, res) => {
      this.EventModel.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
      })
        .then((event) => {
          if (!event) {
            return res.status(404).json({ code: 404, message: 'Event not found' });
          }
          return res.status(200).json(event);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /event/:id -> supprimer un événement
  deleteById() {
    this.app.delete('/event/:id', (req, res) => {
      this.EventModel.findByIdAndDelete(req.params.id)
        .then((event) => {
          if (!event) {
            return res.status(404).json({ code: 404, message: 'Event not found' });
          }
          return res.status(200).json(event);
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

export default Events;
import CarpoolModel from '../models/carpool.mjs';
import pick from '../utils/pick.mjs';
import { isParticipant } from '../utils/event-access.mjs';

const Carpools = class Carpools {
  constructor(app, connect) {
    this.app = app;
    this.CarpoolModel = connect.model('Carpool', CarpoolModel);
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] carpools -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /carpool
  // body : { event, driver, departurePlace, departureTime, price, seats, maxDetourMinutes }
  create() {
    this.app.post('/carpool', async (req, res) => {
      try {
        const event = await this.EventModel.findById(req.body.event);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Event not found' });
        }

        // Règle : seulement si le covoiturage est activé sur l'événement
        if (!event.hasCarpool) {
          return res.status(400).json({ code: 400, message: 'Carpool is not enabled for this event' });
        }

        if (!isParticipant(event, req.body.driver)) {
          return res.status(403).json({ code: 403, message: 'Only participants of the event can offer a carpool' });
        }

        const carpool = await new this.CarpoolModel(req.body).save();
        return res.status(201).json(carpool);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /carpool/:id
  showById() {
    this.app.get('/carpool/:id', (req, res) => {
      this.CarpoolModel.findById(req.params.id)
        .populate('driver', 'firstname lastname')
        .then((carpool) => {
          if (!carpool) {
            return res.status(404).json({ code: 404, message: 'Carpool not found' });
          }
          return res.status(200).json(carpool);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /carpools?event=<id>&maxPrice=10&minSeats=2
  search() {
    this.app.get('/carpools', (req, res) => {
      const filter = {};
      const { event, maxPrice, minSeats } = req.query;

      if (event) filter.event = event;
      if (maxPrice) filter.price = { $lte: Number(maxPrice) };
      if (minSeats) filter.seats = { $gte: Number(minSeats) };

      this.CarpoolModel.find(filter)
        .sort({ departureTime: 1 })
        .populate('driver', 'firstname lastname')
        .then((carpools) => res.status(200).json(carpools))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /carpool/:id
  update() {
    this.app.put('/carpool/:id', (req, res) => {
      const changes = pick(req.body, [
        'departurePlace', 'departureTime', 'price', 'seats', 'maxDetourMinutes'
      ]);

      this.CarpoolModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((carpool) => {
          if (!carpool) {
            return res.status(404).json({ code: 404, message: 'Carpool not found' });
          }
          return res.status(200).json(carpool);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /carpool/:id
  deleteById() {
    this.app.delete('/carpool/:id', (req, res) => {
      this.CarpoolModel.findByIdAndDelete(req.params.id)
        .then((carpool) => {
          if (!carpool) {
            return res.status(404).json({ code: 404, message: 'Carpool not found' });
          }
          return res.status(200).json(carpool);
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

export default Carpools;
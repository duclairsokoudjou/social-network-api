import TicketTypeModel from '../models/ticket-type.mjs';
import pick from '../utils/pick.mjs';
import { isOrganizer } from '../utils/event-access.mjs';

const TicketTypes = class TicketTypes {
  constructor(app, connect) {
    this.app = app;
    this.TicketTypeModel = connect.model('TicketType', TicketTypeModel);
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] ticket-types -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /ticket-type  body : { event, organizer, name, price, quantity }
  create() {
    this.app.post('/ticket-type', async (req, res) => {
      try {
        const event = await this.EventModel.findById(req.body.event);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Event not found' });
        }

        // Règle : seuls certains événements PUBLICS ont une billetterie
        if (event.visibility !== 'public' || !event.hasTicketing) {
          return res.status(400).json({
            code: 400,
            message: 'Ticketing is only available for public events with hasTicketing = true'
          });
        }

        // Règle : c'est un organisateur qui crée les types de billets
        if (!isOrganizer(event, req.body.organizer)) {
          return res.status(403).json({ code: 403, message: 'Only organizers can create ticket types' });
        }

        const ticketType = await new this.TicketTypeModel(
          pick(req.body, ['event', 'name', 'price', 'quantity'])
        ).save();

        return res.status(201).json(ticketType);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /ticket-type/:id
  showById() {
    this.app.get('/ticket-type/:id', (req, res) => {
      this.TicketTypeModel.findById(req.params.id)
        .then((ticketType) => {
          if (!ticketType) {
            return res.status(404).json({ code: 404, message: 'Ticket type not found' });
          }
          return res.status(200).json(ticketType);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /ticket-types?event=<id>
  search() {
    this.app.get('/ticket-types', (req, res) => {
      const filter = {};

      if (req.query.event) filter.event = req.query.event;

      this.TicketTypeModel.find(filter)
        .then((ticketTypes) => res.status(200).json(ticketTypes))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /ticket-type/:id -> nom, prix, quantité
  update() {
    this.app.put('/ticket-type/:id', (req, res) => {
      const changes = pick(req.body, ['name', 'price', 'quantity']);

      this.TicketTypeModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((ticketType) => {
          if (!ticketType) {
            return res.status(404).json({ code: 404, message: 'Ticket type not found' });
          }
          return res.status(200).json(ticketType);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /ticket-type/:id
  deleteById() {
    this.app.delete('/ticket-type/:id', (req, res) => {
      this.TicketTypeModel.findByIdAndDelete(req.params.id)
        .then((ticketType) => {
          if (!ticketType) {
            return res.status(404).json({ code: 404, message: 'Ticket type not found' });
          }
          return res.status(200).json(ticketType);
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

export default TicketTypes;
import TicketModel from '../models/ticket.mjs';
import pick from '../utils/pick.mjs';

const Tickets = class Tickets {
  constructor(app, connect) {
    this.app = app;
    this.TicketModel = connect.model('Ticket', TicketModel);
    this.TicketTypeModel = connect.model('TicketType');

    this.run();
  }

  handleError(res, err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: 409, message: 'This person already has a ticket for this event' });
    }

    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] tickets -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /ticket (acheter un billet)
  // body : { ticketType, firstname, lastname, email, address: { street, zipCode, city, country } }
  create() {
    this.app.post('/ticket', async (req, res) => {
      try {
        const ticketType = await this.TicketTypeModel.findById(req.body.ticketType);

        if (!ticketType) {
          return res.status(404).json({ code: 404, message: 'Ticket type not found' });
        }

        // Règle : quantité limitée de billets par type
        const sold = await this.TicketModel.countDocuments({ ticketType: ticketType._id });

        if (sold >= ticketType.quantity) {
          return res.status(409).json({ code: 409, message: 'Sold out' });
        }

        const ticket = await new this.TicketModel({
          ...pick(req.body, ['firstname', 'lastname', 'email', 'address']),
          ticketType: ticketType._id,
          event: ticketType.event,
          purchaseDate: new Date()
        }).save();

        return res.status(201).json(ticket);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /ticket/:id
  showById() {
    this.app.get('/ticket/:id', (req, res) => {
      this.TicketModel.findById(req.params.id)
        .populate('ticketType', 'name price')
        .populate('event', 'name startDate location')
        .then((ticket) => {
          if (!ticket) {
            return res.status(404).json({ code: 404, message: 'Ticket not found' });
          }
          return res.status(200).json(ticket);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /tickets?event=<id>&ticketType=<id>
  search() {
    this.app.get('/tickets', (req, res) => {
      const filter = {};

      if (req.query.event) filter.event = req.query.event;
      if (req.query.ticketType) filter.ticketType = req.query.ticketType;

      this.TicketModel.find(filter)
        .populate('ticketType', 'name price')
        .then((tickets) => res.status(200).json(tickets))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /ticket/:id -> données personnelles uniquement
  update() {
    this.app.put('/ticket/:id', (req, res) => {
      const changes = pick(req.body, ['firstname', 'lastname', 'address']);

      this.TicketModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((ticket) => {
          if (!ticket) {
            return res.status(404).json({ code: 404, message: 'Ticket not found' });
          }
          return res.status(200).json(ticket);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /ticket/:id (annuler un billet)
  deleteById() {
    this.app.delete('/ticket/:id', (req, res) => {
      this.TicketModel.findByIdAndDelete(req.params.id)
        .then((ticket) => {
          if (!ticket) {
            return res.status(404).json({ code: 404, message: 'Ticket not found' });
          }
          return res.status(200).json(ticket);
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

export default Tickets;
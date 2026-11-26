import ShoppingItemModel from '../models/shopping-item.mjs';
import pick from '../utils/pick.mjs';
import { isParticipant } from '../utils/event-access.mjs';

const ShoppingItems = class ShoppingItems {
  constructor(app, connect) {
    this.app = app;
    this.ShoppingItemModel = connect.model('ShoppingItem', ShoppingItemModel);
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: 409, message: 'This item is already on the shopping list of this event' });
    }

    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] shopping-items -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /shopping-item  body : { event, user, name, quantity, arrivalTime }
  create() {
    this.app.post('/shopping-item', async (req, res) => {
      try {
        const event = await this.EventModel.findById(req.body.event);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Event not found' });
        }

        // Règle : seulement si la shopping list est activée sur l'événement
        if (!event.hasShoppingList) {
          return res.status(400).json({ code: 400, message: 'Shopping list is not enabled for this event' });
        }

        if (!isParticipant(event, req.body.user)) {
          return res.status(403).json({ code: 403, message: 'Only participants of the event can add items' });
        }

        const item = await new this.ShoppingItemModel(req.body).save();
        return res.status(201).json(item);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /shopping-item/:id
  showById() {
    this.app.get('/shopping-item/:id', (req, res) => {
      this.ShoppingItemModel.findById(req.params.id)
        .populate('user', 'firstname lastname')
        .then((item) => {
          if (!item) {
            return res.status(404).json({ code: 404, message: 'Item not found' });
          }
          return res.status(200).json(item);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /shopping-items?event=<id>
  search() {
    this.app.get('/shopping-items', (req, res) => {
      const filter = {};

      if (req.query.event) filter.event = req.query.event;

      this.ShoppingItemModel.find(filter)
        .populate('user', 'firstname lastname')
        .then((items) => res.status(200).json(items))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /shopping-item/:id -> nom, quantité, heure d'arrivée
  update() {
    this.app.put('/shopping-item/:id', (req, res) => {
      const changes = pick(req.body, ['name', 'quantity', 'arrivalTime']);

      this.ShoppingItemModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((item) => {
          if (!item) {
            return res.status(404).json({ code: 404, message: 'Item not found' });
          }
          return res.status(200).json(item);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /shopping-item/:id
  deleteById() {
    this.app.delete('/shopping-item/:id', (req, res) => {
      this.ShoppingItemModel.findByIdAndDelete(req.params.id)
        .then((item) => {
          if (!item) {
            return res.status(404).json({ code: 404, message: 'Item not found' });
          }
          return res.status(200).json(item);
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

export default ShoppingItems;
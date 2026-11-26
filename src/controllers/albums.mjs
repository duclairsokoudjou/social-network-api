import AlbumModel from '../models/album.mjs';
import pick from '../utils/pick.mjs';

const Albums = class Albums {
  constructor(app, connect) {
    this.app = app;
    this.AlbumModel = connect.model('Album', AlbumModel);
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] albums -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /album  body : { event, name, description }
  create() {
    this.app.post('/album', async (req, res) => {
      try {
        // Règle : un album est associé à 1 événement qui doit exister
        const event = await this.EventModel.findById(req.body.event);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Event not found' });
        }

        const album = await new this.AlbumModel(req.body).save();
        return res.status(201).json(album);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /album/:id
  showById() {
    this.app.get('/album/:id', (req, res) => {
      this.AlbumModel.findById(req.params.id)
        .populate('event', 'name startDate')
        .then((album) => {
          if (!album) {
            return res.status(404).json({ code: 404, message: 'Album not found' });
          }
          return res.status(200).json(album);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /albums?event=<id>
  search() {
    this.app.get('/albums', (req, res) => {
      const filter = {};

      if (req.query.event) filter.event = req.query.event;

      this.AlbumModel.find(filter)
        .then((albums) => res.status(200).json(albums))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /album/:id -> nom et description uniquement
  update() {
    this.app.put('/album/:id', (req, res) => {
      const changes = pick(req.body, ['name', 'description']);

      this.AlbumModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((album) => {
          if (!album) {
            return res.status(404).json({ code: 404, message: 'Album not found' });
          }
          return res.status(200).json(album);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /album/:id
  deleteById() {
    this.app.delete('/album/:id', (req, res) => {
      this.AlbumModel.findByIdAndDelete(req.params.id)
        .then((album) => {
          if (!album) {
            return res.status(404).json({ code: 404, message: 'Album not found' });
          }
          return res.status(200).json(album);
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

export default Albums;
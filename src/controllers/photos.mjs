import PhotoModel from '../models/photo.mjs';
import pick from '../utils/pick.mjs';
import { isParticipant } from '../utils/event-access.mjs';

const Photos = class Photos {
  constructor(app, connect) {
    this.app = app;
    this.PhotoModel = connect.model('Photo', PhotoModel);
    this.AlbumModel = connect.model('Album');
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] photos -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // Retrouve l'événement d'un album (album -> event)
  async findEventOfAlbum(albumId) {
    const album = await this.AlbumModel.findById(albumId);

    if (!album) {
      return null;
    }

    return this.EventModel.findById(album.event);
  }

  // C : POST /photo  body : { album, author, url, caption }
  create() {
    this.app.post('/photo', async (req, res) => {
      try {
        const event = await this.findEventOfAlbum(req.body.album);

        if (!event) {
          return res.status(404).json({ code: 404, message: 'Album not found' });
        }

        // Règle : la photo est postée par un participant de l'événement
        if (!isParticipant(event, req.body.author)) {
          return res.status(403).json({ code: 403, message: 'Only participants of the event can post photos' });
        }

        const photo = await new this.PhotoModel(req.body).save();
        return res.status(201).json(photo);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /photo/:id
  showById() {
    this.app.get('/photo/:id', (req, res) => {
      this.PhotoModel.findById(req.params.id)
        .populate('author', 'firstname lastname')
        .populate('comments.author', 'firstname lastname')
        .then((photo) => {
          if (!photo) {
            return res.status(404).json({ code: 404, message: 'Photo not found' });
          }
          return res.status(200).json(photo);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /photos?album=<id>
  search() {
    this.app.get('/photos', (req, res) => {
      const filter = {};

      if (req.query.album) filter.album = req.query.album;

      this.PhotoModel.find(filter)
        .sort({ createdAt: -1 })
        .populate('author', 'firstname lastname')
        .then((photos) => res.status(200).json(photos))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /photo/:id -> url et légende uniquement
  update() {
    this.app.put('/photo/:id', (req, res) => {
      const changes = pick(req.body, ['url', 'caption']);

      this.PhotoModel.findByIdAndUpdate(req.params.id, changes, {
        new: true,
        runValidators: true
      })
        .then((photo) => {
          if (!photo) {
            return res.status(404).json({ code: 404, message: 'Photo not found' });
          }
          return res.status(200).json(photo);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /photo/:id
  deleteById() {
    this.app.delete('/photo/:id', (req, res) => {
      this.PhotoModel.findByIdAndDelete(req.params.id)
        .then((photo) => {
          if (!photo) {
            return res.status(404).json({ code: 404, message: 'Photo not found' });
          }
          return res.status(200).json(photo);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // Commenter : POST /photo/:id/comment  body : { author, content }
  comment() {
    this.app.post('/photo/:id/comment', async (req, res) => {
      try {
        const photo = await this.PhotoModel.findById(req.params.id);

        if (!photo) {
          return res.status(404).json({ code: 404, message: 'Photo not found' });
        }

        const event = await this.findEventOfAlbum(photo.album);

        // Règle : les photos sont commentées par des participants de l'événement
        if (!event || !isParticipant(event, req.body.author)) {
          return res.status(403).json({ code: 403, message: 'Only participants of the event can comment' });
        }

        photo.comments.push({ author: req.body.author, content: req.body.content });
        await photo.save();

        return res.status(201).json(photo);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  run() {
    this.create();
    this.showById();
    this.search();
    this.update();
    this.deleteById();
    this.comment();
  }
};

export default Photos;
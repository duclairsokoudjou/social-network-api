import MessageModel from '../models/message.mjs';

const Messages = class Messages {
  constructor(app, connect) {
    this.app = app;
    this.MessageModel = connect.model('Message', MessageModel);
    // Modèles déjà créés par les autres contrôleurs : on les récupère par leur nom
    this.ThreadModel = connect.model('Thread');
    this.GroupModel = connect.model('Group');
    this.EventModel = connect.model('Event');

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] messages -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // Règle du sujet : seul un membre/admin (groupe) ou participant/organisateur
  // (événement) peut écrire ou commenter dans le fil
  async checkMember(threadId, userId) {
    const thread = await this.ThreadModel.findById(threadId);

    if (!thread) {
      return { found: false, allowed: false };
    }

    let people = [];

    if (thread.group) {
      const group = await this.GroupModel.findById(thread.group);
      if (group) {
        // Si le groupe interdit aux membres de publier, seuls les admins peuvent écrire
        people = group.allowMemberPosts
          ? [...group.members, ...group.admins]
          : [...group.admins];
      }
    } else {
      const event = await this.EventModel.findById(thread.event);
      if (event) {
        people = [...event.participants, ...event.organizers];
      }
    }

    const allowed = people.some((id) => String(id) === String(userId));

    return { found: true, allowed };
  }

  // C : POST /message  body : { thread, author, content }
  create() {
    this.app.post('/message', async (req, res) => {
      try {
        const check = await this.checkMember(req.body.thread, req.body.author);

        if (!check.found) {
          return res.status(404).json({ code: 404, message: 'Thread not found' });
        }
        if (!check.allowed) {
          return res.status(403).json({ code: 403, message: 'User is not allowed to post in this thread' });
        }

        const message = await new this.MessageModel(req.body).save();
        return res.status(201).json(message);
      } catch (err) {
        return this.handleError(res, err);
      }
    });
  }

  // R : GET /message/:id
  showById() {
    this.app.get('/message/:id', (req, res) => {
      this.MessageModel.findById(req.params.id)
        .populate('author', 'firstname lastname')
        .populate('comments.author', 'firstname lastname')
        .then((message) => {
          if (!message) {
            return res.status(404).json({ code: 404, message: 'Message not found' });
          }
          return res.status(200).json(message);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /messages?thread=<id>  -> les messages d'un fil, du plus ancien au plus récent
  search() {
    this.app.get('/messages', (req, res) => {
      const filter = {};

      if (req.query.thread) filter.thread = req.query.thread;

      this.MessageModel.find(filter)
        .sort({ createdAt: 1 })
        .populate('author', 'firstname lastname')
        .then((messages) => res.status(200).json(messages))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /message/:id -> on ne modifie que le texte
  update() {
    this.app.put('/message/:id', (req, res) => {
      this.MessageModel.findByIdAndUpdate(req.params.id, { content: req.body.content }, {
        new: true,
        runValidators: true
      })
        .then((message) => {
          if (!message) {
            return res.status(404).json({ code: 404, message: 'Message not found' });
          }
          return res.status(200).json(message);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /message/:id
  deleteById() {
    this.app.delete('/message/:id', (req, res) => {
      this.MessageModel.findByIdAndDelete(req.params.id)
        .then((message) => {
          if (!message) {
            return res.status(404).json({ code: 404, message: 'Message not found' });
          }
          return res.status(200).json(message);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // Commenter : POST /message/:id/comment  body : { author, content }
  comment() {
    this.app.post('/message/:id/comment', async (req, res) => {
      try {
        const message = await this.MessageModel.findById(req.params.id);

        if (!message) {
          return res.status(404).json({ code: 404, message: 'Message not found' });
        }

        const check = await this.checkMember(message.thread, req.body.author);

        if (!check.allowed) {
          return res.status(403).json({ code: 403, message: 'User is not allowed to comment in this thread' });
        }

        message.comments.push({ author: req.body.author, content: req.body.content });
        await message.save();

        return res.status(201).json(message);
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

export default Messages;
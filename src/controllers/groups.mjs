import GroupModel from '../models/group.mjs';

const Groups = class Groups {
  constructor(app, connect) {
    this.app = app;
    this.GroupModel = connect.model('Group', GroupModel);

    this.run();
  }

  handleError(res, err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] groups -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  // C : POST /group -> créer un groupe
  create() {
    this.app.post('/group', (req, res) => {
      const groupModel = new this.GroupModel(req.body);

      groupModel.save()
        .then((group) => res.status(201).json(group))
        .catch((err) => this.handleError(res, err));
    });
  }

  // R : GET /group/:id -> lire un groupe (avec les fiches des users)
  showById() {
    this.app.get('/group/:id', (req, res) => {
      this.GroupModel.findById(req.params.id)
        .populate('admins members', 'firstname lastname email')
        .then((group) => {
          if (!group) {
            return res.status(404).json({ code: 404, message: 'Group not found' });
          }
          return res.status(200).json(group);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /groups -> lister et rechercher (?name=3il&type=public)
  search() {
    this.app.get('/groups', (req, res) => {
      const filter = {};
      const { name, type } = req.query;

      if (name) filter.name = { $regex: name, $options: 'i' };
      if (type) filter.type = type;

      this.GroupModel.find(filter)
        .then((groups) => res.status(200).json(groups))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /group/:id -> modifier un groupe
  update() {
    this.app.put('/group/:id', (req, res) => {
      this.GroupModel.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
      })
        .then((group) => {
          if (!group) {
            return res.status(404).json({ code: 404, message: 'Group not found' });
          }
          return res.status(200).json(group);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /group/:id -> supprimer un groupe
  deleteById() {
    this.app.delete('/group/:id', (req, res) => {
      this.GroupModel.findByIdAndDelete(req.params.id)
        .then((group) => {
          if (!group) {
            return res.status(404).json({ code: 404, message: 'Group not found' });
          }
          return res.status(200).json(group);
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

export default Groups;
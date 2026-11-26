import UserModel from "../models/user.mjs";

const Users = class Users {
  constructor(app, connect) {
    this.app = app;
    this.UserModel = connect.model("User", UserModel);

    this.run();
  }

 

  handleError(res, err) {
    if (err.code === 11000) {
      return res.status(409).json({ code: 409, message: 'Email already used' });
    }

    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ code: 400, message: err.message });
    }

    console.error(`[ERROR] users -> ${err}`);
    return res.status(500).json({ code: 500, message: 'Internal Server error' });
  }

  

  // C : POST /user -> créer un utilisateur
  create() {
    this.app.post("/user", (req, res) => {
      const userModel = new this.UserModel(req.body);

      userModel
        .save()
        .then((user) => res.status(201).json(user))
        .catch((err) => this.handleError(res, err));
    });
  }

  // R : GET /user/:id -> lire un utilisateur
  showById() {
    this.app.get("/user/:id", (req, res) => {
      this.UserModel.findById(req.params.id)
        .then((user) => {
          if (!user) {
            return res
              .status(404)
              .json({ code: 404, message: "User not found" });
          }
          return res.status(200).json(user);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // S : GET /users -> lister et rechercher (?city=Paris&ageMin=18&ageMax=30)
  search() {
    this.app.get("/users", (req, res) => {
      const filter = {};
      const { firstname, lastname, city, ageMin, ageMax } = req.query;

      if (firstname) filter.firstname = firstname;
      if (lastname) filter.lastname = lastname;
      if (city) filter.city = city;
      if (ageMin || ageMax) {
        filter.age = {};
        if (ageMin) filter.age.$gte = Number(ageMin);
        if (ageMax) filter.age.$lte = Number(ageMax);
      }

      this.UserModel.find(filter)
        .then((users) => res.status(200).json(users))
        .catch((err) => this.handleError(res, err));
    });
  }

  // U : PUT /user/:id -> modifier un utilisateur
  update() {
    this.app.put("/user/:id", (req, res) => {
      this.UserModel.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      })
        .then((user) => {
          if (!user) {
            return res
              .status(404)
              .json({ code: 404, message: "User not found" });
          }
          return res.status(200).json(user);
        })
        .catch((err) => this.handleError(res, err));
    });
  }

  // D : DELETE /user/:id -> supprimer un utilisateur
  deleteById() {
    this.app.delete("/user/:id", (req, res) => {
      this.UserModel.findByIdAndDelete(req.params.id)
        .then((user) => {
          if (!user) {
            return res
              .status(404)
              .json({ code: 404, message: "User not found" });
          }
          return res.status(200).json(user);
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

export default Users;

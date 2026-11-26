import mongoose from "mongoose";

const Schema = new mongoose.Schema(
  {
    firstname: { type: String, required: true, trim: true },
    lastname: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    avatar: String,
    age: Number,
    city: String,
  },
  {
    collection: "users",
    minimize: false,
    versionKey: false,
    timestamps: true,
  },
).set("toJSON", {
  transform: (doc, ret) => {
    const retUpdated = ret;
    retUpdated.id = ret._id;

    delete retUpdated._id;

    return retUpdated;
  },
});

export default Schema;

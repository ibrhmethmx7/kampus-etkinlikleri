import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name zorunlu"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "email zorunlu"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // düz parola asla kaydedilmez, sadece bcrypt hash'i
    passwordHash: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    // res.json ile döndürülen her kullanıcıdan hash ve __v kendiliğinden silinir
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model("User", userSchema);

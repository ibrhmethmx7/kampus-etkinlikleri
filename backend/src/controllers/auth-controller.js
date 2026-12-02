import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

const fail = (res, status, message) =>
  res.status(status).json({ error: { message } });

// POST /auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      return fail(res, 400, "name, email and password are required");
    }
    if (String(password).length < 6) {
      return fail(res, 400, "password must be at least 6 characters");
    }

    // modelde de lowercase/trim var ama aramayı da aynı biçimle yapmak lazım
    const cleanEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return fail(res, 409, "Email already registered");
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({ name, email: cleanEmail, passwordHash });

    res.status(201).json(user);
  } catch (err) {
    // aynı anda iki kayıt gelirse unique index yakalar
    if (err.code === 11000) {
      return fail(res, 409, "Email already registered");
    }
    if (err.name === "ValidationError") {
      return fail(res, 400, err.message);
    }
    next(err);
  }
}

// POST /auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    // kullanıcı yok ve parola yanlış aynı mesajı alır; hangi e-postanın kayıtlı olduğu belli olmasın
    const wrong = () => fail(res, 401, "Invalid email or password");

    if (!email || !password) {
      return wrong();
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      return wrong();
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return wrong();
    }

    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me  (önce auth middleware'i çalışır, req.user.id dolu gelir)
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return fail(res, 401, "User not found");
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}

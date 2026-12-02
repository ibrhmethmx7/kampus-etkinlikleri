import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

try {
  await connectDatabase();

  // önce temizle ki her çalıştırmada kayıtlar çoğalmasın (hep 6 etkinlik, 1 seed kullanıcısı)
  await Event.deleteMany({});
  await User.deleteMany({});

  // örnek etkinliklerin bir sahibi olmalı; parolasını kimsenin bilmesi gerekmiyor ama hash olarak durur
  const owner = await User.create({
    name: "Seed Kullanıcısı",
    email: "seed@kampus.local",
    passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10),
  });

  const created = await Event.insertMany(
    seedEvents.map((event) => ({ ...event, owner: owner._id }))
  );

  console.log(`${created.length} etkinlik eklendi (sahibi: ${owner.email})`);
} catch (err) {
  console.error(`Seed başarısız: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

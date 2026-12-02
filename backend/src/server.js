import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const PORT = process.env.PORT || 3000;

// token'ları imzalayan anahtar yoksa sunucu hiç açılmasın
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET tanımlı değil (.env dosyasını kontrol et)");
  process.exit(1);
}

try {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`API: http://localhost:${PORT}`);
  });
} catch (err) {
  console.error(`Veritabanına bağlanılamadı: ${err.message}`);
  process.exit(1);
}

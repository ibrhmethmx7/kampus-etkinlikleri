import jwt from "jsonwebtoken";

// Korumalı rotalardan önce çalışır: "Authorization: Bearer <token>" başlığını doğrular
export function auth(req, res, next) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: { message: "Authentication required" } });
  }

  const token = header.slice(7).trim();

  try {
    // decode değil verify: imza, secret ve süre kontrol edilir
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch (err) {
    return res.status(401).json({ error: { message: "Invalid or expired token" } });
  }
}

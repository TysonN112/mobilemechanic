import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { z } from "zod";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seed, seedSampleReview } from "./lib/catalog.js";

const root = path.dirname(fileURLToPath(import.meta.url));
export const hashPassword = (password) => {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
};
const verifyPassword = (password, hash) => {
  const [salt, key] = hash.split(":");
  return timingSafeEqual(
    Buffer.from(key, "hex"),
    scryptSync(password, salt, 64),
  );
};
const vinTransliteration = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
  J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
};
const vinWeights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export const validVIN = (vin) => {
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const ch = vin[i];
    const val = /\d/.test(ch) ? Number(ch) : vinTransliteration[ch];
    sum += val * vinWeights[i];
  }
  const remainder = sum % 11;
  const expected = remainder === 10 ? "X" : String(remainder);
  return vin[8] === expected;
};
const text = z.string().trim().min(1).max(300);
const long = z.string().trim().min(1).max(5000);
const vehicleSchema = z.object({
  make: text,
  model: text,
  year: z.coerce.number().int().min(1981).max(2028),
  trim: text,
  engine: text,
  drivetrain: text,
  production_start: z.union([z.iso.date(), z.literal("")]).default(""),
  production_end: z.union([z.iso.date(), z.literal("")]).default(""),
  nickname: z.string().trim().max(80).default(""),
  mileage: z
    .union([z.coerce.number().int().min(0).max(2000000), z.null()])
    .optional(),
  vin: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (v) => !v || validVIN(v),
      "Use a valid 17-character VIN (no I, O, or Q, and valid check digit).",
    )
    .default(""),
});
const listingSchema = z.object({
  title: text,
  description: long,
  category_id: text,
  manufacturer: text,
  part_number: text,
  condition: z.enum(["New", "Used", "Remanufactured"]),
  defects: text,
  price: z.coerce.number().positive().max(1000000),
  currency: z.literal("USD").default("USD"),
  quantity: z.coerce.number().int().min(0).max(10000),
  compatibility_basis: long,
  configuration_id: z.string().nullable().default(null),
  location: text,
  fulfillment: z.enum(["Shipping", "Local pickup", "Shipping or local pickup"]),
  return_policy: long,
  status: z.enum(["active", "archived", "sold"]).default("active"),
});

export function createApp({
  dataDir = process.env.DATA_DIR || path.join(root, "data"),
} = {}) {
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  mkdirSync(path.join(dataDir, "photos"), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(dataDir, "app.sqlite"));
  db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  db.exec(readFileSync(path.join(root, "migrations/001_initial.sql"), "utf8"));
  seed(db, hashPassword);
  seedSampleReview(db, hashPassword);
  const app = express();
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.locals.db = db;
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "blob:", "data:"],
          connectSrc: ["'self'", "blob:"],
          workerSrc: ["'self'", "blob:"],
          frameSrc: ["https://www.youtube-nocookie.com"],
        },
      },
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 180,
      standardHeaders: "draft-7",
      legacyHeaders: false,
    }),
  );
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const insert = (table, obj) => {
    db.prepare(
      `INSERT INTO ${table} (${Object.keys(obj)}) VALUES (${Object.keys(obj).map(() => "?")})`,
    ).run(...Object.values(obj));
    return obj;
  };
  const fail = (status, message) => {
    const e = new Error(message);
    e.status = status;
    throw e;
  };
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      if (origin && origin !== `${req.protocol}://${req.get("host")}`)
        return res.status(403).json({ error: "Cross-origin request blocked." });
      if (!req.is("application/json") && !req.is("multipart/form-data"))
        return res
          .status(415)
          .json({ error: "Use JSON or multipart form data." });
    }
    const token = Object.fromEntries(
      (req.headers.cookie || "").split(";").map((x) => x.trim().split("=")),
    ).session;
    if (token) {
      const digest = createHash("sha256").update(token).digest("hex");
      req.sessionToken = digest;
      req.user = one(
        "SELECT u.id,u.name,u.email,u.role,u.created_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?",
        digest,
        Date.now(),
      );
    }
    next();
  });
  const auth = (req, res, next) =>
    req.user
      ? next()
      : res.status(401).json({ error: "Sign in to save your work." });
  const admin = (req, res, next) =>
    req.user?.role === "admin"
      ? next()
      : res.status(403).json({ error: "Administrator access required." });
  const session = (res, user) => {
    const token = randomBytes(32).toString("hex");
    insert("sessions", {
      token: createHash("sha256").update(token).digest("hex"),
      user_id: user.id,
      expires: Date.now() + 7 * 86400000,
    });
    res.cookie("session", token, {
      httpOnly: true,
      secure: process.env.SECURE_COOKIES === "1",
      sameSite: "lax",
      maxAge: 7 * 86400000,
      path: "/",
    });
  };
  const authLimit = rateLimit({
    windowMs: 15 * 60000,
    limit: 25,
    legacyHeaders: false,
  });
  app.post("/api/auth/register", authLimit, (req, res) => {
    const v = z
      .object({
        email: z
          .string()
          .email()
          .max(254)
          .transform((v) => v.toLowerCase()),
        password: z.string().min(10).max(128),
        name: text,
      })
      .parse(req.body);
    if (one("SELECT id FROM users WHERE email=?", v.email))
      fail(409, "An account with this email already exists.");
    const user = insert("users", {
      id: randomUUID(),
      email: v.email,
      name: v.name,
      password: hashPassword(v.password),
    });
    session(res, user);
    res
      .status(201)
      .json({ id: user.id, name: user.name, email: user.email, role: "user" });
  });
  app.post("/api/auth/login", authLimit, (req, res) => {
    const v = z
      .object({
        email: z
          .string()
          .email()
          .transform((v) => v.toLowerCase()),
        password: z.string().min(1).max(128),
      })
      .parse(req.body);
    const u = one(
      "SELECT * FROM users WHERE email=? AND role!=?",
      v.email,
      "sample",
    );
    if (!u || !verifyPassword(v.password, u.password))
      fail(401, "Email or password is incorrect.");
    session(res, u);
    res.json({ id: u.id, name: u.name, email: u.email, role: u.role });
  });
  app.post("/api/auth/logout", (req, res) => {
    if (req.sessionToken)
      run("DELETE FROM sessions WHERE token=?", req.sessionToken);
    res.clearCookie("session");
    res.json({ ok: true });
  });
  app.get("/api/me", (req, res) => res.json(req.user || null));
  app.patch("/api/me", auth, (req, res) => {
    const v = z.object({ name: text }).parse(req.body);
    run("UPDATE users SET name=? WHERE id=?", v.name, req.user.id);
    res.json({ ...req.user, ...v });
  });
  const vehicles = (id) =>
    all(
      "SELECT v.*,c.make,c.model,c.year,c.trim,c.engine,c.drivetrain,c.production_start,c.production_end FROM vehicles v JOIN configurations c ON v.configuration_id=c.id WHERE v.user_id=?",
      id,
    );
  app.get("/api/vehicles", auth, (req, res) => res.json(vehicles(req.user.id)));
  const saveVehicle = (req, res) => {
    const v = vehicleSchema.parse(req.body);
    if (
      req.params.id &&
      !one(
        "SELECT id FROM vehicles WHERE id=? AND user_id=?",
        req.params.id,
        req.user.id,
      )
    )
      fail(404, "Vehicle not found.");
    const { nickname, mileage, vin, ...config } = v;
    const cid = randomUUID();
    db.exec("BEGIN");
    try {
      insert("configurations", { id: cid, ...config });
      if (req.params.id)
        run(
          "UPDATE vehicles SET configuration_id=?,nickname=?,mileage=?,vin=? WHERE id=? AND user_id=?",
          cid,
          nickname,
          mileage ?? null,
          vin,
          req.params.id,
          req.user.id,
        );
      else {
        run("UPDATE vehicles SET active=0 WHERE user_id=?", req.user.id);
        insert("vehicles", {
          id: randomUUID(),
          user_id: req.user.id,
          configuration_id: cid,
          nickname,
          mileage: mileage ?? null,
          vin,
          active: 1,
        });
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    res.json(vehicles(req.user.id));
  };
  app.post("/api/vehicles", auth, saveVehicle);
  app.put("/api/vehicles/:id", auth, saveVehicle);
  app.patch("/api/vehicles/:id/active", auth, (req, res) => {
    if (
      !one(
        "SELECT id FROM vehicles WHERE id=? AND user_id=?",
        req.params.id,
        req.user.id,
      )
    )
      fail(404, "Vehicle not found.");
    db.exec("BEGIN");
    try {
      run("UPDATE vehicles SET active=0 WHERE user_id=?", req.user.id);
      run("UPDATE vehicles SET active=1 WHERE id=?", req.params.id);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    res.json(vehicles(req.user.id));
  });
  app.delete("/api/vehicles/:id", auth, (req, res) => {
    const r = run(
      "DELETE FROM vehicles WHERE id=? AND user_id=?",
      req.params.id,
      req.user.id,
    );
    if (!r.changes) fail(404, "Vehicle not found.");
    if (
      !one("SELECT id FROM vehicles WHERE user_id=? AND active=1", req.user.id)
    ) {
      const v = one(
        "SELECT id FROM vehicles WHERE user_id=? LIMIT 1",
        req.user.id,
      );
      if (v) run("UPDATE vehicles SET active=1 WHERE id=?", v.id);
    }
    res.json(vehicles(req.user.id));
  });
  app.post("/api/vin/decode", async (req, res) => {
    const vin = z
      .string()
      .trim()
      .toUpperCase()
      .refine(
        validVIN,
        "VIN must be 17 valid characters (no I, O, or Q) with a valid check digit.",
      )
      .parse(req.body.vin);
    try {
      const response = await fetch(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${vin}?format=json`,
        { signal: AbortSignal.timeout(12000) },
      );
      if (!response.ok) throw Error();
      const d = (await response.json()).Results?.[0];
      if (!d?.Make || !d?.Model)
        fail(
          422,
          "This VIN could not be decoded. Check the characters or enter vehicle details manually.",
        );
      const details = {
        make: d.Make,
        model: d.Model,
        year: d.ModelYear,
        trim: d.Trim || "",
        engine: [
          d.DisplacementL && `${Number(d.DisplacementL).toFixed(1)}L`,
          d.EngineCylinders && `${d.EngineCylinders} cylinders`,
        ]
          .filter(Boolean)
          .join(" "),
        drivetrain: d.DriveType || "",
      };
      res.json({
        details,
        decoded: Object.keys(details).filter((k) => details[k]),
        warning:
          d.ErrorCode !== "0"
            ? d.ErrorText
            : "Confirm all fields, especially trim, engine and drivetrain. VIN data is not part-fitment data.",
        source: "NHTSA vPIC",
        sourceURL: "https://vpic.nhtsa.dot.gov/api/",
      });
    } catch (e) {
      if (e.status) throw e;
      fail(
        503,
        "NHTSA lookup is unavailable. Your VIN is preserved; enter the details manually or retry.",
      );
    }
  });
  function fitment(listing, vehicle) {
    if (!vehicle)
      return {
        status: "needs verification",
        basis: "Add or select your vehicle to compare configuration details.",
      };
    const config = one(
      "SELECT * FROM configurations WHERE id=?",
      vehicle.configuration_id,
    );
    const target = one(
      "SELECT * FROM configurations WHERE id=?",
      listing.configuration_id,
    );
    const keys = ["make", "model", "year", "engine", "drivetrain", "trim"];
    const sameConfig = (candidate) =>
      keys.every(
        (k) =>
          String(candidate[k]).toLowerCase() ===
          String(config[k]).toLowerCase(),
      );
    const equivalent = all("SELECT * FROM configurations").filter(sameConfig);
    const record =
      listing.part_id &&
      equivalent
        .map((c) =>
          one(
            "SELECT * FROM compatibility WHERE part_id=? AND configuration_id=?",
            listing.part_id,
            c.id,
          ),
        )
        .find(Boolean);
    if (record) {
      if (record.status === "not compatible")
        return { status: record.status, basis: record.basis };
      if (record.production_start || record.production_end) {
        const date = config.production_start;
        if (!date)
          return {
            status: "needs verification",
            basis:
              "This fitment record has a production-date restriction. Confirm the vehicle build date before relying on it.",
          };
        if (
          (record.production_start && date < record.production_start) ||
          (record.production_end && date > record.production_end)
        )
          return {
            status: "not compatible",
            basis:
              "Vehicle build date is outside the recorded production range.",
          };
      }
      const part = one("SELECT sample FROM parts WHERE id=?", listing.part_id);
      if (record.status === "confirmed" && part?.sample)
        return {
          status: "needs verification",
          basis: "Sample product data cannot establish confirmed fitment.",
        };
      return { status: record.status, basis: record.basis };
    }
    if (
      target &&
      ["make", "model", "year", "engine", "drivetrain", "trim"].some(
        (k) =>
          String(target[k]).toLowerCase() !== String(config[k]).toLowerCase(),
      )
    )
      return {
        status: "not compatible",
        basis:
          "The listing configuration differs from your vehicle. Do not assume interchangeability.",
      };
    return {
      status: "needs verification",
      basis:
        "No verified fitment record for your exact configuration and production range. Seller claims are not verified data.",
    };
  }
  app.get("/api/catalog", (req, res) =>
    res.json({
      categories: all("SELECT * FROM categories"),
      components: all("SELECT * FROM components"),
      parts: all("SELECT * FROM parts"),
      configurations: all("SELECT * FROM configurations WHERE sample=1"),
      lessons: all(
        "SELECT l.*,s.title source_title,s.url source_url FROM lessons l LEFT JOIN sources s ON s.id=l.source_id",
      ),
      issues: all(
        "SELECT i.*,s.title source_title,s.url source_url FROM issues i LEFT JOIN sources s ON s.id=i.source_id",
      ),
    }),
  );
  const active = (req) =>
    req.user &&
    one("SELECT * FROM vehicles WHERE user_id=? AND active=1", req.user.id);
  const listingData = (l, req) => ({
    ...l,
    photos: all(
      "SELECT id,position FROM photos WHERE listing_id=? ORDER BY position",
      l.id,
    ),
    fitment: fitment(l, active(req)),
    saved: !!(
      req.user &&
      one(
        "SELECT listing_id FROM saved_listings WHERE user_id=? AND listing_id=?",
        req.user.id,
        l.id,
      )
    ),
  });
  app.get("/api/listings", (req, res) => {
    let rows = all(
      "SELECT l.*,u.name seller_name FROM listings l JOIN users u ON u.id=l.seller_id WHERE l.status=?",
      "active",
    );
    if (req.query.mine) {
      if (!req.user) fail(401, "Sign in first.");
      rows = all(
        "SELECT l.*,u.name seller_name FROM listings l JOIN users u ON u.id=l.seller_id WHERE l.seller_id=?",
        req.user.id,
      );
    }
    res.json(rows.map((l) => listingData(l, req)));
  });
  app.get("/api/listings/:id", (req, res) => {
    const l = one(
      "SELECT l.*,u.name seller_name FROM listings l JOIN users u ON u.id=l.seller_id WHERE l.id=?",
      req.params.id,
    );
    if (!l || (l.status !== "active" && l.seller_id !== req.user?.id))
      fail(404, "Listing not found.");
    res.json(listingData(l, req));
  });
  const saveListing = (req, res) => {
    const v = listingSchema.parse(req.body);
    if (!one("SELECT id FROM categories WHERE id=?", v.category_id))
      fail(400, "Choose a valid category.");
    if (
      v.configuration_id &&
      !one("SELECT id FROM configurations WHERE id=?", v.configuration_id)
    )
      fail(400, "Choose a valid configuration.");
    if (v.status === "active" && v.quantity === 0)
      fail(400, "Active listings need at least one item.");
    if (req.params.id) {
      if (
        !one(
          "SELECT id FROM listings WHERE id=? AND seller_id=?",
          req.params.id,
          req.user.id,
        )
      )
        fail(404, "Listing not found.");
      run(
        `UPDATE listings SET ${Object.keys(v).map((k) => k + "=?")} WHERE id=? AND seller_id=?`,
        ...Object.values(v),
        req.params.id,
        req.user.id,
      );
      res.json(one("SELECT * FROM listings WHERE id=?", req.params.id));
    } else
      res.status(201).json(
        insert("listings", {
          id: randomUUID(),
          seller_id: req.user.id,
          ...v,
        }),
      );
  };
  app.post("/api/listings", auth, saveListing);
  app.put("/api/listings/:id", auth, saveListing);
  app.post("/api/listings/:id/save", auth, (req, res) => {
    if (
      !one(
        "SELECT id FROM listings WHERE id=? AND status=?",
        req.params.id,
        "active",
      )
    )
      fail(404, "Listing unavailable.");
    const saved = one(
      "SELECT * FROM saved_listings WHERE user_id=? AND listing_id=?",
      req.user.id,
      req.params.id,
    );
    if (saved)
      run(
        "DELETE FROM saved_listings WHERE user_id=? AND listing_id=?",
        req.user.id,
        req.params.id,
      );
    else
      insert("saved_listings", {
        user_id: req.user.id,
        listing_id: req.params.id,
      });
    res.json({ saved: !saved });
  });
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });
  const ownsListing = (req, res, next) =>
    one(
      "SELECT id FROM listings WHERE id=? AND seller_id=?",
      req.params.id,
      req.user.id,
    )
      ? next()
      : res.status(404).json({ error: "Listing not found." });
  app.post(
    "/api/listings/:id/photos",
    auth,
    ownsListing,
    upload.single("photo"),
    (req, res) => {
      if (
        all("SELECT id FROM photos WHERE listing_id=?", req.params.id).length >=
        6
      )
        fail(400, "Use at most six photos.");
      const b = req.file?.buffer;
      if (!b) fail(400, "Choose a photo.");
      const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255;
      const png = b
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const webp =
        b.subarray(0, 4).toString() === "RIFF" &&
        b.subarray(8, 12).toString() === "WEBP";
      if (!jpeg && !png && !webp)
        fail(400, "Upload a JPEG, PNG or WebP image.");
      const id = randomUUID(),
        filename = id + (jpeg ? ".jpg" : png ? ".png" : ".webp");
      writeFileSync(path.join(dataDir, "photos", filename), b, { mode: 0o600 });
      insert("photos", {
        id,
        listing_id: req.params.id,
        filename,
        position: all("SELECT id FROM photos WHERE listing_id=?", req.params.id)
          .length,
      });
      res.status(201).json({ id });
    },
  );
  app.put("/api/listings/:id/photos", auth, ownsListing, (req, res) => {
    const ids = z.array(z.string()).max(6).parse(req.body.ids);
    const existing = all(
      "SELECT id FROM photos WHERE listing_id=?",
      req.params.id,
    ).map((p) => p.id);
    if (
      ids.length !== existing.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !existing.includes(id))
    )
      fail(400, "Provide each photo exactly once.");
    db.exec("BEGIN");
    try {
      ids.forEach((id, i) =>
        run(
          "UPDATE photos SET position=? WHERE id=? AND listing_id=?",
          i,
          id,
          req.params.id,
        ),
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    res.json({ ok: true });
  });
  app.delete("/api/listings/:id/photos/:photoId", auth, ownsListing, (req, res) => {
    const photo = one(
      "SELECT * FROM photos WHERE id=? AND listing_id=?",
      req.params.photoId,
      req.params.id,
    );
    if (!photo) fail(404, "Photo not found.");
    db.exec("BEGIN");
    try {
      run("DELETE FROM photos WHERE id=? AND listing_id=?", photo.id, req.params.id);
      const remaining = all(
        "SELECT id FROM photos WHERE listing_id=? ORDER BY position",
        req.params.id,
      );
      remaining.forEach((p, i) =>
        run("UPDATE photos SET position=? WHERE id=?", i, p.id),
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    try {
      unlinkSync(path.join(dataDir, "photos", photo.filename));
    } catch {
      // Ignore if file was already removed from disk
    }
    res.json({ ok: true });
  });
  app.get("/api/photos/:id", (req, res) => {
    const p = one(
      "SELECT p.*,l.status,l.seller_id FROM photos p JOIN listings l ON p.listing_id=l.id WHERE p.id=?",
      req.params.id,
    );
    if (!p || (p.status !== "active" && p.seller_id !== req.user?.id))
      fail(404, "Photo not found.");
    res.sendFile(path.resolve(dataDir, "photos", p.filename));
  });
  app.get("/api/sellers/:id", (req, res) => {
    const u = one(
      "SELECT id,name,created_at FROM users WHERE id=?",
      req.params.id,
    );
    if (!u) fail(404, "Seller not found.");
    const reviews = all(
      "SELECT r.id,r.rating,r.body,r.accuracy,r.communication,r.shipping,r.response,r.sample,r.created_at,u.name author FROM reviews r JOIN users u ON u.id=r.author_id WHERE r.seller_id=?",
      u.id,
    );
    res.json({
      ...u,
      sample: u.id === "sample-seller",
      sales: one(
        "SELECT count(*) n FROM orders WHERE seller_id=? AND status=?",
        u.id,
        "completed",
      ).n,
      reviews,
      rating: reviews.length
        ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        : null,
      listings: all(
        "SELECT * FROM listings WHERE seller_id=? AND status=?",
        u.id,
        "active",
      ).map((l) => listingData(l, req)),
    });
  });
  app.post("/api/conversations", auth, (req, res) => {
    const v = z.object({ listing_id: text, body: long }).parse(req.body);
    const l = one(
      "SELECT * FROM listings WHERE id=? AND status=?",
      v.listing_id,
      "active",
    );
    if (!l) fail(404, "Listing unavailable.");
    if (l.sample)
      fail(
        400,
        "This is a sample seller. Create a real listing with a second account to try messaging.",
      );
    if (l.seller_id === req.user.id) fail(400, "You cannot message yourself.");
    let c = one(
      "SELECT * FROM conversations WHERE listing_id=? AND buyer_id=?",
      l.id,
      req.user.id,
    );
    if (!c)
      c = insert("conversations", {
        id: randomUUID(),
        listing_id: l.id,
        buyer_id: req.user.id,
        seller_id: l.seller_id,
      });
    insert("messages", {
      id: randomUUID(),
      conversation_id: c.id,
      sender_id: req.user.id,
      body: v.body,
    });
    res.status(201).json(c);
  });
  const participant = (req, id) =>
    one(
      "SELECT * FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)",
      id,
      req.user.id,
      req.user.id,
    );
  app.get("/api/conversations", auth, (req, res) =>
    res.json(
      all(
        "SELECT c.*,l.title FROM conversations c JOIN listings l ON l.id=c.listing_id WHERE c.buyer_id=? OR c.seller_id=?",
        req.user.id,
        req.user.id,
      ),
    ),
  );
  app.get("/api/conversations/:id", auth, (req, res) => {
    if (!participant(req, req.params.id)) fail(404, "Conversation not found.");
    res.json(
      all(
        "SELECT m.*,u.name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.created_at,m.rowid",
        req.params.id,
      ),
    );
  });
  app.post("/api/conversations/:id", auth, (req, res) => {
    if (!participant(req, req.params.id)) fail(404, "Conversation not found.");
    const v = z.object({ body: long }).parse(req.body);
    res.status(201).json(
      insert("messages", {
        id: randomUUID(),
        conversation_id: req.params.id,
        sender_id: req.user.id,
        body: v.body,
      }),
    );
  });
  app.get("/api/orders", auth, (req, res) =>
    res.json(
      all(
        "SELECT o.*,l.title FROM orders o JOIN listings l ON l.id=o.listing_id WHERE o.buyer_id=? OR o.seller_id=?",
        req.user.id,
        req.user.id,
      ).map((o) => ({
        ...o,
        reviewed: !!one("SELECT id FROM reviews WHERE order_id=?", o.id),
      })),
    ),
  );
  app.post("/api/reviews", auth, (req, res) => {
    const v = z
      .object({
        order_id: text,
        rating: z.coerce.number().int().min(1).max(5),
        body: long,
        accuracy: z.coerce.number().int().min(1).max(5),
        communication: z.coerce.number().int().min(1).max(5),
        shipping: z.coerce.number().int().min(1).max(5),
      })
      .parse(req.body);
    const o = one(
      "SELECT * FROM orders WHERE id=? AND buyer_id=? AND status=?",
      v.order_id,
      req.user.id,
      "completed",
    );
    if (!o || o.seller_id === req.user.id || !o.payment_reference)
      fail(
        403,
        "Reviews require your own eligible completed purchase. Payments are not connected.",
      );
    if (one("SELECT id FROM reviews WHERE order_id=?", o.id))
      fail(409, "This purchase already has a review.");
    res.status(201).json(
      insert("reviews", {
        id: randomUUID(),
        author_id: req.user.id,
        seller_id: o.seller_id,
        ...v,
      }),
    );
  });
  app.post("/api/reviews/:id/response", auth, (req, res) => {
    const v = z.object({ response: long }).parse(req.body);
    if (
      !run(
        "UPDATE reviews SET response=? WHERE id=? AND seller_id=?",
        v.response,
        req.params.id,
        req.user.id,
      ).changes
    )
      fail(404, "Review not found.");
    res.json({ ok: true });
  });
  app.post("/api/reports", auth, (req, res) => {
    const v = z
      .object({
        target_type: z.enum(["listing", "review"]),
        target_id: text,
        reason: long,
      })
      .parse(req.body);
    const table = v.target_type === "listing" ? "listings" : "reviews";
    if (!one(`SELECT id FROM ${table} WHERE id=?`, v.target_id))
      fail(404, "Item not found.");
    res
      .status(201)
      .json(
        insert("reports", { id: randomUUID(), user_id: req.user.id, ...v }),
      );
  });
  app.get("/api/admin", auth, admin, (req, res) =>
    res.json({
      reports: all("SELECT * FROM reports"),
      configurations: all("SELECT * FROM configurations"),
      sources: all("SELECT * FROM sources"),
      lessons: all("SELECT * FROM lessons"),
    }),
  );
  app.post("/api/admin/reports/:id", auth, admin, (req, res) => {
    const v = z
      .object({
        action: z.enum(["dismiss", "archive listing", "remove review"]),
      })
      .parse(req.body);
    const report = one("SELECT * FROM reports WHERE id=?", req.params.id);
    if (!report) fail(404, "Report not found.");
    if (
      (v.action === "archive listing" && report.target_type !== "listing") ||
      (v.action === "remove review" && report.target_type !== "review")
    )
      fail(400, "Action does not match report.");
    db.exec("BEGIN");
    try {
      if (v.action === "archive listing")
        run(
          "UPDATE listings SET status=? WHERE id=?",
          "archived",
          report.target_id,
        );
      if (v.action === "remove review")
        run("DELETE FROM reviews WHERE id=?", report.target_id);
      run("UPDATE reports SET status=? WHERE id=?", "resolved", report.id);
      insert("moderation_actions", {
        id: randomUUID(),
        admin_id: req.user.id,
        report_id: report.id,
        action: v.action,
      });
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    res.json({ ok: true });
  });
  app.put("/api/admin/:kind/:id", auth, admin, (req, res) => {
    const schemas = {
      sources: z.object({
        title: text,
        url: z
          .string()
          .url()
          .refine((u) => u.startsWith("https://")),
        reviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      }),
      lessons: z.object({
        title: text,
        body: long,
        minutes: z.coerce.number().int().min(1).max(120),
      }),
      configurations: z.object({
        make: text,
        model: text,
        year: z.coerce.number().int().min(1981).max(2028),
        trim: text,
        engine: text,
        drivetrain: text,
      }),
    };
    const schema = schemas[req.params.kind];
    if (!schema) fail(404, "Unknown content type.");
    const v = schema.parse(req.body);
    if (
      !run(
        `UPDATE ${req.params.kind} SET ${Object.keys(v).map((k) => k + "=?")} WHERE id=?`,
        ...Object.values(v),
        req.params.id,
      ).changes
    )
      fail(404, "Record not found.");
    res.json({ ok: true });
  });
  app.use(
    "/vendor/three",
    express.static(path.join(root, "node_modules/three/build")),
  );
  app.use(
    "/vendor/three-addons",
    express.static(path.join(root, "node_modules/three/examples/jsm")),
  );
  app.use(
    "/vendor/three-draco",
    express.static(
      path.join(root, "node_modules/three/examples/jsm/libs/draco/gltf"),
    ),
  );
  app.use(express.static(path.join(root, "public")));
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError)
      return res.status(400).json({
        error: err.issues
          .map((i) => `${i.path.join(".") || "Input"}: ${i.message}`)
          .join(" "),
      });
    if (err instanceof multer.MulterError)
      return res
        .status(400)
        .json({ error: "Photo must be under 5 MB; upload one at a time." });
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ error: "Invalid JSON." });
    if (!err.status) console.error(err);
    res.status(err.status || 500).json({
      error: err.status
        ? err.message
        : "Something went wrong. Your input is preserved. Try again.",
    });
  });
  return app;
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, process.env.HOST || "127.0.0.1", () =>
    console.log(`Mobile Mechanic running at http://localhost:${port}`),
  );
}
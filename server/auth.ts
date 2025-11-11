import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { type Trainer } from "@shared/schema";
import type { Storage } from "./storage";
import { comparePassword } from "./passwordUtils";

const MemoryStore = createMemoryStore(session);

export function setupAuth(app: Express, storage: Storage) {
  // Ensure SESSION_SECRET is set in production
  if (!process.env.SESSION_SECRET && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production");
  }

  const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET || "training-booking-secret-key-change-in-production",
    resave: false,
    saveUninitialized: false,
    proxy: process.env.NODE_ENV === "production", // Trust proxy in production
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      sameSite: "lax", // CSRF protection
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
    store: new MemoryStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    }),
  });

  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const trainer = await storage.getTrainerByUsername(username);
        if (!trainer) {
          return done(null, false, { message: "Incorrect username or password" });
        }

        if (!trainer.password) {
          return done(null, false, { message: "Account not configured for login" });
        }

        // Use bcrypt to compare hashed passwords
        const isPasswordValid = await comparePassword(password, trainer.password);
        if (!isPasswordValid) {
          return done(null, false, { message: "Incorrect username or password" });
        }

        if (!trainer.isActive) {
          return done(null, false, { message: "Account is inactive" });
        }

        return done(null, trainer);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((trainer: Express.User, done) => {
    done(null, (trainer as Trainer).id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const trainer = await storage.getTrainer(id);
      done(null, trainer);
    } catch (err) {
      done(err);
    }
  });
}

export function requireAuth(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Authentication required" });
}

export function requireAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    console.log("requireAdmin: User not authenticated");
    return res.status(401).json({ error: "Authentication required" });
  }
  
  const trainer = req.user as Trainer;
  console.log("requireAdmin: User authenticated:", { id: trainer.id, role: trainer.role });
  
  if (trainer.role !== "admin") {
    console.log("requireAdmin: User is not admin, role:", trainer.role);
    return res.status(403).json({ error: "Admin access required" });
  }
  
  return next();
}

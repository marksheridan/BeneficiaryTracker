import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, hashPassword } from "./auth";
import { z } from "zod";
import { 
  insertBeneficiarySchema,
  insertSchemeComponentSchema,
  insertSchemeSubComponentSchema,
  insertSanctionSchema,
  insertInstallmentSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes
  setupAuth(app);

  // Middleware to check if user is authenticated
  const isAuthenticated = (req: Express.Request, res: Express.Response, next: Express.NextFunction) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Not authenticated" });
  };

  // API Routes
  // Beneficiaries
  app.get("/api/beneficiaries", isAuthenticated, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;
      
      const result = await storage.getAllBeneficiaries(page, limit, search);
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching beneficiaries:", error);
      res.status(500).json({ message: "Failed to fetch beneficiaries" });
    }
  });

  app.get("/api/beneficiaries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const beneficiary = await storage.getBeneficiary(id);
      
      if (!beneficiary) {
        return res.status(404).json({ message: "Beneficiary not found" });
      }
      
      res.json(beneficiary);
    } catch (error) {
      console.error("Error fetching beneficiary:", error);
      res.status(500).json({ message: "Failed to fetch beneficiary" });
    }
  });

  app.post("/api/beneficiaries", isAuthenticated, async (req, res) => {
    try {
      const validated = insertBeneficiarySchema.parse(req.body);
      
      // Check if houseId is already in use
      const existingHouseId = await storage.getBeneficiaryByHouseId(validated.houseId);
      if (existingHouseId) {
        return res.status(400).json({ message: "House ID is already in use by another beneficiary" });
      }
      
      // Check if bankAccount is already in use
      const existingBankAccount = await storage.getBeneficiaryByBankAccount(validated.bankAccount);
      if (existingBankAccount) {
        return res.status(400).json({ message: "Bank account number is already in use by another beneficiary" });
      }
      
      const beneficiary = await storage.createBeneficiary(validated);
      
      res.status(201).json(beneficiary);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error creating beneficiary:", error);
      res.status(500).json({ message: "Failed to create beneficiary" });
    }
  });

  app.put("/api/beneficiaries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertBeneficiarySchema.partial().parse(req.body);
      
      // If updating houseId, check it's not already used by another beneficiary
      if (validated.houseId) {
        const existingHouseId = await storage.getBeneficiaryByHouseId(validated.houseId);
        if (existingHouseId && existingHouseId.id !== id) {
          return res.status(400).json({ message: "House ID is already in use by another beneficiary" });
        }
      }
      
      // If updating bankAccount, check it's not already used by another beneficiary
      if (validated.bankAccount) {
        const existingBankAccount = await storage.getBeneficiaryByBankAccount(validated.bankAccount);
        if (existingBankAccount && existingBankAccount.id !== id) {
          return res.status(400).json({ message: "Bank account number is already in use by another beneficiary" });
        }
      }
      
      const beneficiary = await storage.updateBeneficiary(id, validated);
      
      if (!beneficiary) {
        return res.status(404).json({ message: "Beneficiary not found" });
      }
      
      res.json(beneficiary);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error updating beneficiary:", error);
      res.status(500).json({ message: "Failed to update beneficiary" });
    }
  });

  app.delete("/api/beneficiaries/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteBeneficiary(id);
      
      if (!success) {
        return res.status(404).json({ message: "Beneficiary not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting beneficiary:", error);
      res.status(500).json({ message: "Failed to delete beneficiary" });
    }
  });

  // Scheme Components
  app.get("/api/scheme-components", isAuthenticated, async (req, res) => {
    try {
      const components = await storage.getAllSchemeComponents();
      res.json(components);
    } catch (error) {
      console.error("Error fetching scheme components:", error);
      res.status(500).json({ message: "Failed to fetch scheme components" });
    }
  });

  app.post("/api/scheme-components", isAuthenticated, async (req, res) => {
    try {
      const validated = insertSchemeComponentSchema.parse(req.body);
      const component = await storage.createSchemeComponent(validated);
      
      res.status(201).json(component);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error creating scheme component:", error);
      res.status(500).json({ message: "Failed to create scheme component" });
    }
  });

  app.put("/api/scheme-components/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertSchemeComponentSchema.partial().parse(req.body);
      
      const component = await storage.updateSchemeComponent(id, validated);
      
      if (!component) {
        return res.status(404).json({ message: "Scheme component not found" });
      }
      
      res.json(component);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error updating scheme component:", error);
      res.status(500).json({ message: "Failed to update scheme component" });
    }
  });

  app.delete("/api/scheme-components/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteSchemeComponent(id);
      
      if (!success) {
        return res.status(404).json({ message: "Scheme component not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting scheme component:", error);
      res.status(500).json({ message: "Failed to delete scheme component" });
    }
  });

  // Scheme Sub-Components
  app.get("/api/scheme-sub-components", isAuthenticated, async (req, res) => {
    try {
      const componentId = req.query.componentId ? parseInt(req.query.componentId as string) : undefined;
      const subComponents = await storage.getAllSchemeSubComponents(componentId);
      res.json(subComponents);
    } catch (error) {
      console.error("Error fetching scheme sub-components:", error);
      res.status(500).json({ message: "Failed to fetch scheme sub-components" });
    }
  });

  app.post("/api/scheme-sub-components", isAuthenticated, async (req, res) => {
    try {
      const validated = insertSchemeSubComponentSchema.parse(req.body);
      const subComponent = await storage.createSchemeSubComponent(validated);
      
      res.status(201).json(subComponent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error creating scheme sub-component:", error);
      res.status(500).json({ message: "Failed to create scheme sub-component" });
    }
  });

  app.put("/api/scheme-sub-components/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertSchemeSubComponentSchema.partial().parse(req.body);
      
      const subComponent = await storage.updateSchemeSubComponent(id, validated);
      
      if (!subComponent) {
        return res.status(404).json({ message: "Scheme sub-component not found" });
      }
      
      res.json(subComponent);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error updating scheme sub-component:", error);
      res.status(500).json({ message: "Failed to update scheme sub-component" });
    }
  });

  app.delete("/api/scheme-sub-components/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteSchemeSubComponent(id);
      
      if (!success) {
        return res.status(404).json({ message: "Scheme sub-component not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting scheme sub-component:", error);
      res.status(500).json({ message: "Failed to delete scheme sub-component" });
    }
  });

  // Sanctions
  app.get("/api/sanctions", isAuthenticated, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string;
      const search = req.query.search as string;
      
      const result = await storage.getAllSanctions(page, limit, status, search);
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching sanctions:", error);
      res.status(500).json({ message: "Failed to fetch sanctions" });
    }
  });

  app.get("/api/sanctions/recent", isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 5;
      const sanctions = await storage.getRecentSanctions(limit);
      res.json(sanctions);
    } catch (error) {
      console.error("Error fetching recent sanctions:", error);
      res.status(500).json({ message: "Failed to fetch recent sanctions" });
    }
  });
  
  app.get("/api/sanctions/beneficiary/:id", isAuthenticated, async (req, res) => {
    try {
      const beneficiaryId = parseInt(req.params.id);
      if (isNaN(beneficiaryId)) {
        return res.status(400).json({ message: "Invalid beneficiary ID" });
      }
      
      const sanctions = await storage.getSanctionsByBeneficiaryId(beneficiaryId);
      res.json(sanctions);
    } catch (error) {
      console.error("Error fetching sanctions for beneficiary:", error);
      res.status(500).json({ message: "Failed to fetch sanctions for beneficiary" });
    }
  });
  
  app.get("/api/beneficiaries/:id/has-ongoing-sanctions", isAuthenticated, async (req, res) => {
    try {
      const beneficiaryId = parseInt(req.params.id);
      if (isNaN(beneficiaryId)) {
        return res.status(400).json({ message: "Invalid beneficiary ID" });
      }
      
      const hasOngoingSanctions = await storage.hasBeneficiaryOngoingSanctions(beneficiaryId);
      res.json({ hasOngoingSanctions });
    } catch (error) {
      console.error("Error checking ongoing sanctions:", error);
      res.status(500).json({ message: "Failed to check ongoing sanctions" });
    }
  });

  app.get("/api/sanctions/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const sanction = await storage.getSanction(id);
      
      if (!sanction) {
        return res.status(404).json({ message: "Sanction not found" });
      }
      
      res.json(sanction);
    } catch (error) {
      console.error("Error fetching sanction:", error);
      res.status(500).json({ message: "Failed to fetch sanction" });
    }
  });

  app.post("/api/sanctions", isAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const validated = insertSanctionSchema.parse({
        ...req.body,
        sanctionedById: req.user.id,
      });
      
      // Check if beneficiary already has ongoing sanctions
      const hasOngoingSanctions = await storage.hasBeneficiaryOngoingSanctions(validated.beneficiaryId);
      if (hasOngoingSanctions) {
        return res.status(400).json({ 
          message: "Cannot create a new sanction for this beneficiary because they already have an ongoing sanction."
        });
      }
      
      const sanction = await storage.createSanction(validated);
      
      res.status(201).json(sanction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error creating sanction:", error);
      res.status(500).json({ message: "Failed to create sanction" });
    }
  });

  app.put("/api/sanctions/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Create a custom validator that allows our custom installment fields
      const extendedSanctionSchema = insertSanctionSchema.partial().extend({
        installment1Amount: z.number().optional(),
        installment2Amount: z.number().optional(),
        installment3Amount: z.number().optional(),
      });
      
      const validated = extendedSanctionSchema.parse(req.body);
      
      const sanction = await storage.updateSanction(id, validated);
      
      if (!sanction) {
        return res.status(404).json({ message: "Sanction not found" });
      }
      
      res.json(sanction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error updating sanction:", error);
      res.status(500).json({ message: "Failed to update sanction" });
    }
  });

  app.delete("/api/sanctions/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteSanction(id);
      
      if (!success) {
        return res.status(404).json({ message: "Sanction not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting sanction:", error);
      res.status(500).json({ message: "Failed to delete sanction" });
    }
  });

  // Installments
  app.get("/api/sanctions/:sanctionId/installments", isAuthenticated, async (req, res) => {
    try {
      const sanctionId = parseInt(req.params.sanctionId);
      const installments = await storage.getSanctionInstallments(sanctionId);
      res.json(installments);
    } catch (error) {
      console.error("Error fetching installments:", error);
      res.status(500).json({ message: "Failed to fetch installments" });
    }
  });

  app.post("/api/installments", isAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const validated = insertInstallmentSchema.parse({
        ...req.body,
        releasedById: req.user.id,
      });
      
      const installment = await storage.createInstallment(validated);
      
      res.status(201).json(installment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error creating installment:", error);
      res.status(500).json({ message: "Failed to create installment" });
    }
  });
  
  // Update installment status
  app.patch("/api/installments/:id", isAuthenticated, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!['pending', 'paid'].includes(status)) {
        return res.status(400).json({ message: "Status must be either 'pending' or 'paid'" });
      }
      
      const installment = await storage.updateInstallmentStatus(id, status);
      
      if (!installment) {
        return res.status(404).json({ message: "Installment not found" });
      }
      
      // If installment is marked as paid, check if we need to update sanction status
      if (status === 'paid') {
        await storage.updateSanctionStatus(installment.sanctionId);
      }
      
      res.status(200).json(installment);
    } catch (error) {
      console.error("Error updating installment:", error);
      res.status(500).json({ message: "Failed to update installment" });
    }
  });

  // Dashboard Stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/dashboard/scheme-distribution", isAuthenticated, async (req, res) => {
    try {
      const distribution = await storage.getSchemeDistribution();
      res.json(distribution);
    } catch (error) {
      console.error("Error fetching scheme distribution:", error);
      res.status(500).json({ message: "Failed to fetch scheme distribution" });
    }
  });
  
  app.get("/api/dashboard/location-distribution", isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const distribution = await storage.getLocationDistribution(limit);
      res.json(distribution);
    } catch (error) {
      console.error("Error fetching location distribution:", error);
      res.status(500).json({ message: "Failed to fetch location distribution" });
    }
  });

  // Users
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      // Only allow admin users to access user list
      if (req.user && req.user.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const users = await storage.getAllUsers();
      
      // Remove passwords from response
      const usersWithoutPasswords = users.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      
      res.json(usersWithoutPasswords);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  
  // Update user
  app.put("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      // Only allow admin users to update users
      if (req.user && req.user.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const id = parseInt(req.params.id);
      
      // Check if user exists
      const existingUser = await storage.getUser(id);
      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Validate and prepare update data
      let updateData = req.body;
      
      // If password is provided, hash it
      if (updateData.password) {
        // Using the imported hashPassword function from auth.ts
        updateData.password = await hashPassword(updateData.password);
      }
      
      const updatedUser = await storage.updateUser(id, updateData);
      
      // Remove password from response
      const { password, ...userWithoutPassword } = updatedUser;
      
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });
  
  // Delete user
  // Update user status (active/inactive)
  app.patch("/api/users/:id/status", isAuthenticated, async (req, res) => {
    try {
      // Only admins can change user status
      if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Only administrators can change user status" });
      }
      
      const id = parseInt(req.params.id);
      
      // Prevent user from changing their own status
      if (id === req.user.id) {
        return res.status(403).json({ message: "You cannot change your own status" });
      }
      
      const statusSchema = z.object({
        status: z.enum(["active", "inactive"])
      });
      
      const { status } = statusSchema.parse(req.body);
      
      const user = await storage.updateUser(id, { status });
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  app.delete("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      // Only allow admin users to delete users
      if (req.user && req.user.role !== "admin") {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const id = parseInt(req.params.id);
      
      // Prevent self-deletion
      if (req.user && id === req.user.id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }
      
      const success = await storage.deleteUser(id);
      
      if (!success) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

import { db } from "./index";
import { hashPassword } from "../server/auth";
import {
  users,
  beneficiaries,
  schemeComponents,
  schemeSubComponents,
  sanctions,
  installments,
} from "@shared/schema";
import { eq } from "drizzle-orm";

async function seed() {
  try {
    console.log("Seeding database...");

    // Clear existing data - only uncomment if you want to reset the database
    console.log("Clearing previous data...");
    await db.delete(installments);
    await db.delete(sanctions);
    await db.delete(schemeSubComponents);
    await db.delete(schemeComponents);
    await db.delete(beneficiaries);
    // Don't delete users to maintain login sessions
    
    // Proceed with seeding
    console.log("Checking for existing users...");
    // Get the admin user if it exists
    const existingAdmin = await db.query.users.findFirst({
      where: (user) => eq(user.username, "admin")
    });
    
    let admin;
    if (existingAdmin) {
      console.log("Admin user already exists, checking status");
      
      // Update admin status to active if it's not already
      if (existingAdmin.status !== 'active') {
        console.log("Updating admin status to active");
        await db
          .update(users)
          .set({ status: 'active' })
          .where(eq(users.id, existingAdmin.id));
        
        // Refresh admin data after update
        admin = await db.query.users.findFirst({
          where: (user) => eq(user.username, "admin")
        });
      } else {
        admin = existingAdmin;
      }
    } else {
      console.log("Creating new admin user");
      const adminPassword = await hashPassword("admin123");
      // Create admin user
      const [newAdmin] = await db
        .insert(users)
        .values({
          username: "admin",
          password: adminPassword,
          fullName: "Administrator",
          role: "admin",
          status: "active", // Admin users should be active by default
        })
        .returning();
      admin = newAdmin;
    }

    // Create additional users if they don't exist
    const staffPassword = await hashPassword("staff123");
    
    // Check for existing staff users
    const existingAmit = await db.query.users.findFirst({
      where: (user) => eq(user.username, "amit")
    });
    
    const existingVikram = await db.query.users.findFirst({
      where: (user) => eq(user.username, "vikram")
    });
    
    if (!existingAmit) {
      await db.insert(users).values({
        username: "amit",
        password: staffPassword,
        fullName: "Amit Sharma",
        role: "staff",
        status: "active", // Set staff users to active by default for seed data
      });
    }
    
    if (!existingVikram) {
      await db.insert(users).values({
        username: "vikram",
        password: staffPassword,
        fullName: "Vikram Singh",
        role: "staff",
        status: "active", // Set staff users to active by default for seed data
      });
    }

    console.log("Users seeded successfully.");
    
    // Seed scheme components
    console.log("Seeding scheme components...");
    const [sanitation] = await db
      .insert(schemeComponents)
      .values({
        name: "Sanitation",
        description: "Schemes related to sanitation and hygiene",
      })
      .returning();

    const [waterSupply] = await db
      .insert(schemeComponents)
      .values({
        name: "Water Supply",
        description: "Schemes related to water supply",
      })
      .returning();

    const [housing] = await db
      .insert(schemeComponents)
      .values({
        name: "Housing",
        description: "Schemes related to housing infrastructure",
      })
      .returning();

    const [education] = await db
      .insert(schemeComponents)
      .values({
        name: "Education",
        description: "Schemes related to education",
      })
      .returning();

    console.log("Scheme components seeded successfully.");

    // Seed scheme sub-components
    console.log("Seeding scheme sub-components...");
    const [publicSanitation] = await db
      .insert(schemeSubComponents)
      .values({
        componentId: sanitation.id,
        name: "Public Sanitation",
        description: "Public sanitation facilities",
      })
      .returning();

    const [domesticLatrines] = await db
      .insert(schemeSubComponents)
      .values({
        componentId: sanitation.id,
        name: "Domestic Sanitary Latrines",
        description: "Home sanitation facilities",
      })
      .returning();

    await db.insert(schemeSubComponents).values({
      componentId: sanitation.id,
      name: "Community Toilet Complexes",
      description: "Shared sanitation facilities",
    });

    const [handPumps] = await db
      .insert(schemeSubComponents)
      .values({
        componentId: waterSupply.id,
        name: "Hand Pumps",
        description: "Manual water pumps",
      })
      .returning();

    await db.insert(schemeSubComponents).values({
      componentId: waterSupply.id,
      name: "Piped Water Supply",
      description: "Water distribution through pipes",
    });

    await db.insert(schemeSubComponents).values([
      {
        componentId: housing.id,
        name: "Rural Housing",
        description: "Housing in rural areas",
      },
      {
        componentId: housing.id,
        name: "Urban Housing",
        description: "Housing in urban areas",
      },
      {
        componentId: education.id,
        name: "School Infrastructure",
        description: "Building and improving schools",
      },
      {
        componentId: education.id,
        name: "Educational Materials",
        description: "Books and learning resources",
      },
    ]);

    console.log("Scheme sub-components seeded successfully.");

    // Seed beneficiaries
    console.log("Seeding beneficiaries...");
    const [john] = await db
      .insert(beneficiaries)
      .values({
        firstName: "John",
        lastName: "Smith",
        dob: new Date("1991-05-12"),
        houseId: "HOUSE-2023-0001",
        bankAccount: "XXXX-XXXX-1234",
        pincode: "800001",
        district: "East Khasi Hills",
      })
      .returning();

    const [sarah] = await db
      .insert(beneficiaries)
      .values({
        firstName: "Sarah",
        lastName: "Johnson",
        dob: new Date("1995-08-28"),
        houseId: "HOUSE-2023-0002",
        bankAccount: "XXXX-XXXX-5678",
        pincode: "110001",
        district: "West Khasi Hills",
      })
      .returning();

    await db.insert(beneficiaries).values([
      {
        firstName: "Michael",
        lastName: "Brown",
        dob: new Date("1988-03-15"),
        houseId: "HOUSE-2023-0003",
        bankAccount: "XXXX-XXXX-9012",
        pincode: "400001",
        district: "South West Khasi Hills",
      },
      {
        firstName: "Emily",
        lastName: "Davis",
        dob: new Date("1993-11-22"),
        houseId: "HOUSE-2023-0004",
        bankAccount: "XXXX-XXXX-3456",
        pincode: "500001",
        district: "Ri-Bhoi",
      },
      {
        firstName: "David",
        lastName: "Wilson",
        dob: new Date("1985-06-10"),
        houseId: "HOUSE-2023-0005",
        bankAccount: "XXXX-XXXX-7890",
        pincode: "600001",
        district: "West Jaintia Hills",
      },
    ]);

    console.log("Beneficiaries seeded successfully.");

    // Seed sanctions
    console.log("Seeding sanctions...");
    const [sanction1] = await db
      .insert(sanctions)
      .values({
        beneficiaryId: john.id,
        schemeSubComponentId: domesticLatrines.id,
        units: 1,
        amount: 12000,
        status: "ongoing",
        location: "East Khasi Hills",
        sanctionedById: admin.id,
      })
      .returning();

    const [sanction2] = await db
      .insert(sanctions)
      .values({
        beneficiaryId: sarah.id,
        schemeSubComponentId: publicSanitation.id,
        units: 1,
        amount: 45000,
        status: "completed",
        location: "West Khasi Hills",
        sanctionedById: admin.id,
      })
      .returning();

    const [sanction3] = await db
      .insert(sanctions)
      .values({
        beneficiaryId: john.id,
        schemeSubComponentId: handPumps.id,
        units: 1,
        amount: 18500,
        status: "ongoing",
        location: "South West Khasi Hills",
        sanctionedById: admin.id,
      })
      .returning();

    console.log("Sanctions seeded successfully.");

    // Seed installments
    console.log("Seeding installments...");
    await db.insert(installments).values([
      {
        sanctionId: sanction1.id,
        installmentNumber: 1,
        amount: 4000,
        releasedById: admin.id,
        releaseDate: new Date("2023-06-05"),
      },
      {
        sanctionId: sanction1.id,
        installmentNumber: 2,
        amount: 4000,
        releasedById: admin.id,
        releaseDate: new Date("2023-07-10"),
      },
      {
        sanctionId: sanction2.id,
        installmentNumber: 1,
        amount: 15000,
        releasedById: admin.id,
        releaseDate: new Date("2023-05-15"),
      },
      {
        sanctionId: sanction2.id,
        installmentNumber: 2,
        amount: 15000,
        releasedById: admin.id,
        releaseDate: new Date("2023-06-20"),
      },
      {
        sanctionId: sanction2.id,
        installmentNumber: 3,
        amount: 15000,
        releasedById: admin.id,
        releaseDate: new Date("2023-07-25"),
      },
      {
        sanctionId: sanction3.id,
        installmentNumber: 1,
        amount: 6000,
        releasedById: admin.id,
        releaseDate: new Date("2023-06-10"),
      },
    ]);

    console.log("Installments seeded successfully.");

    console.log("Seed completed successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}

seed();
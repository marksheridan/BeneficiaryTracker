import { pgTable, text, serial, integer, boolean, timestamp, unique, date, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Users table for staff members
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("staff"),
  status: text("status").notNull().default("inactive"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users, {
  username: (schema) => schema.min(3, "Username must be at least 3 characters"),
  password: (schema) => schema.min(6, "Password must be at least 6 characters"),
  fullName: (schema) => schema.min(3, "Full name must be at least 3 characters"),
});

export const usersRelations = relations(users, ({ many }) => ({
  sanctions: many(sanctions),
}));

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Beneficiaries table
export const beneficiaries = pgTable("beneficiaries", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  dob: date("dob"),
  houseId: text("house_id").notNull().unique(),
  bankAccount: text("bank_account").notNull().unique(),
  pincode: text("pincode"),
  district: text("district"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBeneficiarySchema = createInsertSchema(beneficiaries, {
  firstName: (schema) => schema.min(1, "First name is required"),
  lastName: (schema) => schema.min(1, "Last name is required"),
  houseId: (schema) => schema.min(1, "House ID is required"),
  bankAccount: (schema) => schema.min(1, "Bank account is required"),
});

export const beneficiariesRelations = relations(beneficiaries, ({ many }) => ({
  sanctions: many(sanctions),
}));

export type InsertBeneficiary = z.infer<typeof insertBeneficiarySchema>;
export type Beneficiary = typeof beneficiaries.$inferSelect;

// Scheme components table
export const schemeComponents = pgTable("scheme_components", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSchemeComponentSchema = createInsertSchema(schemeComponents, {
  name: (schema) => schema.min(1, "Component name is required"),
});

export const schemeComponentsRelations = relations(schemeComponents, ({ many }) => ({
  subComponents: many(schemeSubComponents),
}));

export type InsertSchemeComponent = z.infer<typeof insertSchemeComponentSchema>;
export type SchemeComponent = typeof schemeComponents.$inferSelect;

// Scheme sub-components table
export const schemeSubComponents = pgTable("scheme_sub_components", {
  id: serial("id").primaryKey(),
  componentId: integer("component_id").notNull().references(() => schemeComponents.id),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => {
  return {
    uniqueComponentSubcomponent: unique().on(table.componentId, table.name),
  };
});

export const insertSchemeSubComponentSchema = createInsertSchema(schemeSubComponents, {
  name: (schema) => schema.min(1, "Sub-component name is required"),
  componentId: (schema) => schema.positive("Component ID is required"),
});

export const schemeSubComponentsRelations = relations(schemeSubComponents, ({ one, many }) => ({
  component: one(schemeComponents, {
    fields: [schemeSubComponents.componentId],
    references: [schemeComponents.id],
  }),
  sanctions: many(sanctions),
}));

export type InsertSchemeSubComponent = z.infer<typeof insertSchemeSubComponentSchema>;
export type SchemeSubComponent = typeof schemeSubComponents.$inferSelect;

// Sanctions table
export const sanctions = pgTable("sanctions", {
  id: serial("id").primaryKey(),
  beneficiaryId: integer("beneficiary_id").notNull().references(() => beneficiaries.id),
  schemeSubComponentId: integer("scheme_sub_component_id").notNull().references(() => schemeSubComponents.id),
  units: integer("units").notNull().default(1),
  amount: doublePrecision("amount").notNull(),
  status: text("status").notNull().default("ongoing"),
  location: text("location"),
  sanctionedById: integer("sanctioned_by_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSanctionSchema = createInsertSchema(sanctions, {
  beneficiaryId: (schema) => schema.positive("Beneficiary ID is required"),
  schemeSubComponentId: (schema) => schema.positive("Scheme sub-component ID is required"),
  units: (schema) => schema.positive("Units must be a positive number"),
  amount: (schema) => schema.positive("Amount must be a positive number"),
  sanctionedById: (schema) => schema.positive("Sanctioned by ID is required"),
});

export const sanctionsRelations = relations(sanctions, ({ one, many }) => ({
  beneficiary: one(beneficiaries, {
    fields: [sanctions.beneficiaryId],
    references: [beneficiaries.id],
  }),
  schemeSubComponent: one(schemeSubComponents, {
    fields: [sanctions.schemeSubComponentId],
    references: [schemeSubComponents.id],
  }),
  sanctionedBy: one(users, {
    fields: [sanctions.sanctionedById],
    references: [users.id],
  }),
  installments: many(installments),
}));

export type InsertSanction = z.infer<typeof insertSanctionSchema>;
export type Sanction = typeof sanctions.$inferSelect;

// Installments table
export const installments = pgTable("installments", {
  id: serial("id").primaryKey(),
  sanctionId: integer("sanction_id").notNull().references(() => sanctions.id),
  installmentNumber: integer("installment_number").notNull(),
  amount: doublePrecision("amount").notNull(),
  releasedById: integer("released_by_id").notNull().references(() => users.id),
  releaseDate: timestamp("release_date").defaultNow().notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => {
  return {
    uniqueSanctionInstallment: unique().on(table.sanctionId, table.installmentNumber),
  };
});

export const insertInstallmentSchema = createInsertSchema(installments, {
  sanctionId: (schema) => schema.positive("Sanction ID is required"),
  installmentNumber: (schema) => schema.positive("Installment number must be a positive number"),
  amount: (schema) => schema.positive("Amount must be a positive number"),
  releasedById: (schema) => schema.positive("Released by ID is required"),
  status: (schema) => schema.refine(val => ['pending', 'paid'].includes(val), {
    message: "Status must be either 'pending' or 'paid'"
  }),
});

export const installmentsRelations = relations(installments, ({ one }) => ({
  sanction: one(sanctions, {
    fields: [installments.sanctionId],
    references: [sanctions.id],
  }),
  releasedBy: one(users, {
    fields: [installments.releasedById],
    references: [users.id],
  }),
}));

export type InsertInstallment = z.infer<typeof insertInstallmentSchema>;
export type Installment = typeof installments.$inferSelect;

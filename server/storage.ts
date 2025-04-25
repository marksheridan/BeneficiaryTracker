import { eq, and, desc, count, sql, asc, or } from "drizzle-orm";
import { db } from "@db";
import {
  users,
  beneficiaries,
  schemeComponents,
  schemeSubComponents,
  sanctions,
  installments,
  type User,
  type Beneficiary,
  type SchemeComponent,
  type SchemeSubComponent,
  type Sanction,
  type Installment,
  type InsertUser,
  type InsertBeneficiary,
  type InsertSchemeComponent,
  type InsertSchemeSubComponent,
  type InsertSanction,
  type InsertInstallment,
} from "@shared/schema";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "@db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<boolean>;
  getAllUsers(): Promise<User[]>;
  
  // Beneficiary operations
  createBeneficiary(beneficiary: InsertBeneficiary): Promise<Beneficiary>;
  getBeneficiary(id: number): Promise<Beneficiary | undefined>;
  getBeneficiaryByHouseId(houseId: string): Promise<Beneficiary | undefined>;
  getBeneficiaryByBankAccount(bankAccount: string): Promise<Beneficiary | undefined>;
  getAllBeneficiaries(page?: number, limit?: number, search?: string): Promise<{ data: Beneficiary[], total: number }>;
  updateBeneficiary(id: number, beneficiary: Partial<InsertBeneficiary>): Promise<Beneficiary | undefined>;
  deleteBeneficiary(id: number): Promise<boolean>;
  
  // Scheme Component operations
  createSchemeComponent(component: InsertSchemeComponent): Promise<SchemeComponent>;
  getSchemeComponent(id: number): Promise<SchemeComponent | undefined>;
  getAllSchemeComponents(): Promise<SchemeComponent[]>;
  updateSchemeComponent(id: number, component: Partial<InsertSchemeComponent>): Promise<SchemeComponent | undefined>;
  deleteSchemeComponent(id: number): Promise<boolean>;
  
  // Scheme Sub-Component operations
  createSchemeSubComponent(subComponent: InsertSchemeSubComponent): Promise<SchemeSubComponent>;
  getSchemeSubComponent(id: number): Promise<SchemeSubComponent | undefined>;
  getAllSchemeSubComponents(componentId?: number): Promise<SchemeSubComponent[]>;
  updateSchemeSubComponent(id: number, subComponent: Partial<InsertSchemeSubComponent>): Promise<SchemeSubComponent | undefined>;
  deleteSchemeSubComponent(id: number): Promise<boolean>;
  
  // Sanction operations
  createSanction(sanction: InsertSanction): Promise<Sanction>;
  getSanction(id: number): Promise<Sanction | undefined>;
  getAllSanctions(page?: number, limit?: number, status?: string, search?: string): Promise<{ data: Sanction[], total: number }>;
  getRecentSanctions(limit?: number): Promise<any[]>;
  getSanctionsByBeneficiaryId(beneficiaryId: number): Promise<any[]>;
  updateSanction(id: number, sanction: Partial<InsertSanction>): Promise<Sanction | undefined>;
  deleteSanction(id: number): Promise<boolean>;
  
  // Installment operations
  createInstallment(installment: InsertInstallment): Promise<Installment>;
  getInstallment(id: number): Promise<Installment | undefined>;
  getSanctionInstallments(sanctionId: number): Promise<Installment[]>;
  updateInstallmentStatus(id: number, status: string): Promise<Installment | undefined>;
  updateSanctionStatus(sanctionId: number): Promise<Sanction | undefined>;
  
  // Dashboard stats
  getDashboardStats(): Promise<any>;
  getSchemeDistribution(): Promise<any[]>;
  getLocationDistribution(limit?: number): Promise<any[]>;
  
  // Session store
  sessionStore: session.SessionStore;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    // Force creation of session table
    this.sessionStore = new PostgresSessionStore({ 
      pool,
      tableName: 'session',
      createTableIfMissing: true
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    // Return users ordered by ID in descending order to show newest users first
    return await db.select().from(users).orderBy(desc(users.id));
  }
  
  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User> {
    // Update the updatedAt field
    if (userData.updatedAt === undefined) {
      userData.updatedAt = new Date();
    }
    
    const result = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    
    return result[0];
  }
  
  async deleteUser(id: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  // Beneficiary operations
  async createBeneficiary(beneficiary: InsertBeneficiary): Promise<Beneficiary> {
    const result = await db.insert(beneficiaries).values(beneficiary).returning();
    return result[0];
  }

  async getBeneficiary(id: number): Promise<Beneficiary | undefined> {
    const result = await db.select().from(beneficiaries).where(eq(beneficiaries.id, id)).limit(1);
    return result[0];
  }
  
  async getBeneficiaryByHouseId(houseId: string): Promise<Beneficiary | undefined> {
    const result = await db.select().from(beneficiaries).where(eq(beneficiaries.houseId, houseId)).limit(1);
    return result[0];
  }
  
  async getBeneficiaryByBankAccount(bankAccount: string): Promise<Beneficiary | undefined> {
    const result = await db.select().from(beneficiaries).where(eq(beneficiaries.bankAccount, bankAccount)).limit(1);
    return result[0];
  }

  async getAllBeneficiaries(
    page: number = 1,
    limit: number = 10,
    search?: string
  ): Promise<{ data: Beneficiary[]; total: number }> {
    const offset = (page - 1) * limit;
    
    let query = db.select().from(beneficiaries);
    let countQuery = db.select({ count: count() }).from(beneficiaries);
    
    if (search) {
      const likeSearch = `%${search}%`;
      query = query.where(
        sql`${beneficiaries.firstName} ILIKE ${likeSearch} OR ${beneficiaries.lastName} ILIKE ${likeSearch} OR ${beneficiaries.houseId} ILIKE ${likeSearch} OR ${beneficiaries.bankAccount} ILIKE ${likeSearch}`
      );
      countQuery = countQuery.where(
        sql`${beneficiaries.firstName} ILIKE ${likeSearch} OR ${beneficiaries.lastName} ILIKE ${likeSearch} OR ${beneficiaries.houseId} ILIKE ${likeSearch} OR ${beneficiaries.bankAccount} ILIKE ${likeSearch}`
      );
    }
    
    const data = await query.limit(limit).offset(offset).orderBy(desc(beneficiaries.updatedAt));
    const totalResult = await countQuery;
    
    return {
      data,
      total: totalResult[0]?.count || 0,
    };
  }

  async updateBeneficiary(
    id: number,
    beneficiary: Partial<InsertBeneficiary>
  ): Promise<Beneficiary | undefined> {
    beneficiary.updatedAt = new Date();
    const result = await db
      .update(beneficiaries)
      .set(beneficiary)
      .where(eq(beneficiaries.id, id))
      .returning();
    return result[0];
  }

  async deleteBeneficiary(id: number): Promise<boolean> {
    const result = await db.delete(beneficiaries).where(eq(beneficiaries.id, id)).returning();
    return result.length > 0;
  }

  // Scheme Component operations
  async createSchemeComponent(component: InsertSchemeComponent): Promise<SchemeComponent> {
    const result = await db.insert(schemeComponents).values(component).returning();
    return result[0];
  }

  async getSchemeComponent(id: number): Promise<SchemeComponent | undefined> {
    const result = await db.select().from(schemeComponents).where(eq(schemeComponents.id, id)).limit(1);
    return result[0];
  }

  async getAllSchemeComponents(): Promise<SchemeComponent[]> {
    return await db.select().from(schemeComponents).orderBy(schemeComponents.name);
  }

  async updateSchemeComponent(
    id: number,
    component: Partial<InsertSchemeComponent>
  ): Promise<SchemeComponent | undefined> {
    component.updatedAt = new Date();
    const result = await db
      .update(schemeComponents)
      .set(component)
      .where(eq(schemeComponents.id, id))
      .returning();
    return result[0];
  }

  async deleteSchemeComponent(id: number): Promise<boolean> {
    const result = await db.delete(schemeComponents).where(eq(schemeComponents.id, id)).returning();
    return result.length > 0;
  }

  // Scheme Sub-Component operations
  async createSchemeSubComponent(subComponent: InsertSchemeSubComponent): Promise<SchemeSubComponent> {
    const result = await db.insert(schemeSubComponents).values(subComponent).returning();
    return result[0];
  }

  async getSchemeSubComponent(id: number): Promise<SchemeSubComponent | undefined> {
    const result = await db.select().from(schemeSubComponents).where(eq(schemeSubComponents.id, id)).limit(1);
    return result[0];
  }

  async getAllSchemeSubComponents(componentId?: number): Promise<SchemeSubComponent[]> {
    if (componentId) {
      return await db
        .select()
        .from(schemeSubComponents)
        .where(eq(schemeSubComponents.componentId, componentId))
        .orderBy(schemeSubComponents.name);
    }
    return await db.select().from(schemeSubComponents).orderBy(schemeSubComponents.name);
  }

  async updateSchemeSubComponent(
    id: number,
    subComponent: Partial<InsertSchemeSubComponent>
  ): Promise<SchemeSubComponent | undefined> {
    subComponent.updatedAt = new Date();
    const result = await db
      .update(schemeSubComponents)
      .set(subComponent)
      .where(eq(schemeSubComponents.id, id))
      .returning();
    return result[0];
  }

  async deleteSchemeSubComponent(id: number): Promise<boolean> {
    const result = await db.delete(schemeSubComponents).where(eq(schemeSubComponents.id, id)).returning();
    return result.length > 0;
  }

  // Sanction operations
  async createSanction(
    sanction: InsertSanction & {
      installmentCount?: number;
      installmentDistribution?: "equal" | "custom";
      installment1Amount?: number;
      installment2Amount?: number;
      installment3Amount?: number;
    }
  ): Promise<Sanction> {
    // Extract installment details from the sanction data
    const {
      installmentCount = 3,
      installmentDistribution = "equal",
      installment1Amount,
      installment2Amount,
      installment3Amount,
      ...sanctionData
    } = sanction;
    
    // Create the sanction first
    const result = await db.insert(sanctions).values(sanctionData).returning();
    const newSanction = result[0];
    
    if (newSanction) {
      let installmentAmounts: number[] = [];
      
      if (installmentDistribution === "equal") {
        // Divide amount equally among the specified number of installments
        const baseAmount = Math.floor(newSanction.amount / installmentCount);
        installmentAmounts = Array(installmentCount).fill(baseAmount);
        
        // Add any remainder to the last installment due to rounding
        const remainder = newSanction.amount - (baseAmount * installmentCount);
        installmentAmounts[installmentCount - 1] += remainder;
      } else if (installmentDistribution === "custom") {
        // Use custom amounts provided
        if (installmentCount >= 1 && installment1Amount !== undefined) {
          installmentAmounts.push(installment1Amount);
        }
        if (installmentCount >= 2 && installment2Amount !== undefined) {
          installmentAmounts.push(installment2Amount);
        }
        if (installmentCount >= 3 && installment3Amount !== undefined) {
          installmentAmounts.push(installment3Amount);
        }
        
        // If we didn't get enough custom amounts, fill the rest with equal division
        const providedTotal = installmentAmounts.reduce((sum, amount) => sum + amount, 0);
        const remainingTotal = newSanction.amount - providedTotal;
        
        if (remainingTotal > 0 && installmentAmounts.length < installmentCount) {
          const remainingCount = installmentCount - installmentAmounts.length;
          const remainingBaseAmount = Math.floor(remainingTotal / remainingCount);
          
          for (let i = 0; i < remainingCount - 1; i++) {
            installmentAmounts.push(remainingBaseAmount);
          }
          
          // Add the last installment with any rounding remainder
          const remainingRemainder = remainingTotal - (remainingBaseAmount * (remainingCount - 1));
          installmentAmounts.push(remainingBaseAmount + remainingRemainder);
        }
      }
      
      // Create installments based on the calculated amounts
      for (let i = 0; i < installmentAmounts.length; i++) {
        await db.insert(installments).values({
          sanctionId: newSanction.id,
          installmentNumber: i + 1,
          amount: installmentAmounts[i],
          releaseDate: new Date(),
          releasedById: newSanction.sanctionedById,
          status: "pending"
        });
      }
    }
    
    return newSanction;
  }

  async getSanction(id: number): Promise<Sanction | undefined> {
    const result = await db.select().from(sanctions).where(eq(sanctions.id, id)).limit(1);
    return result[0];
  }

  async getAllSanctions(
    page: number = 1,
    limit: number = 10,
    status?: string,
    search?: string
  ): Promise<{ data: Sanction[]; total: number }> {
    const offset = (page - 1) * limit;
    
    // Base queries
    let query = db.select().from(sanctions);
    let countQuery = db.select({ count: count() }).from(sanctions);
    
    // Apply status filter if provided
    if (status && status !== 'all') {
      query = query.where(eq(sanctions.status, status));
      countQuery = countQuery.where(eq(sanctions.status, status));
    }
    
    // Apply search filter if provided
    // Search will be implemented by joining with the beneficiaries table to search by beneficiary name
    if (search && search.trim() !== '') {
      // Get beneficiaries that match the search term
      const searchText = `%${search.trim()}%`;
      
      // Join with beneficiaries to search by beneficiary name
      query = db.select()
        .from(sanctions)
        .innerJoin(beneficiaries, eq(sanctions.beneficiaryId, beneficiaries.id))
        .where(
          or(
            sql`${beneficiaries.firstName} ILIKE ${searchText}`,
            sql`${beneficiaries.lastName} ILIKE ${searchText}`,
            sql`CONCAT(${beneficiaries.firstName}, ' ', ${beneficiaries.lastName}) ILIKE ${searchText}`
          )
        );
      
      // If status filter is also applied, maintain it
      if (status && status !== 'all') {
        query = query.where(eq(sanctions.status, status));
      }
      
      // We need to execute with just the sanctions fields
      // Instead of using select() on the query object, create a new query
      // Create a conditions array for search conditions
      const searchConditions = or(
        sql`${beneficiaries.firstName} ILIKE ${searchText}`,
        sql`${beneficiaries.lastName} ILIKE ${searchText}`,
        sql`CONCAT(${beneficiaries.firstName}, ' ', ${beneficiaries.lastName}) ILIKE ${searchText}`
      );
      
      // If status filter is present, add it to the conditions with AND
      const conditions = status && status !== 'all' 
        ? and(searchConditions, eq(sanctions.status, status))
        : searchConditions;
        
      query = db.select({
        id: sanctions.id,
        beneficiaryId: sanctions.beneficiaryId,
        schemeSubComponentId: sanctions.schemeSubComponentId,
        units: sanctions.units,
        amount: sanctions.amount,
        location: sanctions.location,
        sanctionedById: sanctions.sanctionedById,
        status: sanctions.status,
        createdAt: sanctions.createdAt,
        updatedAt: sanctions.updatedAt
      })
      .from(sanctions)
      .innerJoin(beneficiaries, eq(sanctions.beneficiaryId, beneficiaries.id))
      .where(conditions);
      
      // Apply same conditions to count query - reuse the conditions we created above
      countQuery = db.select({ count: count() })
        .from(sanctions)
        .innerJoin(beneficiaries, eq(sanctions.beneficiaryId, beneficiaries.id))
        .where(conditions);
    }
    
    const data = await query.limit(limit).offset(offset).orderBy(desc(sanctions.createdAt));
    const totalResult = await countQuery;
    
    return {
      data,
      total: totalResult[0]?.count || 0,
    };
  }

  async getRecentSanctions(limit: number = 5): Promise<any[]> {
    const result = await db.query.sanctions.findMany({
      limit,
      orderBy: desc(sanctions.createdAt),
      with: {
        beneficiary: true,
        schemeSubComponent: {
          with: {
            component: true,
          },
        },
        installments: true,
      },
    });
    
    return result;
  }
  
  async getSanctionsByBeneficiaryId(beneficiaryId: number): Promise<any[]> {
    const result = await db.query.sanctions.findMany({
      where: eq(sanctions.beneficiaryId, beneficiaryId),
      orderBy: desc(sanctions.createdAt),
      with: {
        schemeSubComponent: {
          with: {
            component: true,
          },
        },
        // Installments no longer needed here as they're not displayed in the UI
      },
    });
    
    return result;
  }

  async hasBeneficiaryOngoingSanctions(beneficiaryId: number): Promise<boolean> {
    const result = await db.select().from(sanctions)
      .where(and(
        eq(sanctions.beneficiaryId, beneficiaryId),
        eq(sanctions.status, "ongoing")
      ));
      
    return result.length > 0;
  }

  async updateSanction(
    id: number,
    sanction: Partial<InsertSanction> & { 
      installment1Amount?: number; 
      installment2Amount?: number; 
      installment3Amount?: number; 
    }
  ): Promise<Sanction | undefined> {
    // Extract installment amounts if they exist
    const { 
      installment1Amount, 
      installment2Amount, 
      installment3Amount,
      ...sanctionData
    } = sanction;
    
    // Update sanction data
    sanctionData.updatedAt = new Date();
    const result = await db
      .update(sanctions)
      .set(sanctionData)
      .where(eq(sanctions.id, id))
      .returning();
    
    if (result.length === 0) {
      return undefined;
    }
    
    // If installment amounts are provided, update each installment
    if (installment1Amount !== undefined || installment2Amount !== undefined || installment3Amount !== undefined) {
      // Get existing installments
      const existingInstallments = await this.getSanctionInstallments(id);
      
      // Update each installment if it's not already paid
      for (const installment of existingInstallments) {
        if (installment.status !== 'paid') {
          let amount = undefined;
          
          if (installment.installmentNumber === 1 && installment1Amount !== undefined) {
            amount = installment1Amount;
          } else if (installment.installmentNumber === 2 && installment2Amount !== undefined) {
            amount = installment2Amount;
          } else if (installment.installmentNumber === 3 && installment3Amount !== undefined) {
            amount = installment3Amount;
          }
          
          if (amount !== undefined) {
            await db
              .update(installments)
              .set({ amount, updatedAt: new Date() })
              .where(eq(installments.id, installment.id));
          }
        }
      }
    }
    
    return result[0];
  }

  async deleteSanction(id: number): Promise<boolean> {
    // First delete all related installments
    await db.delete(installments).where(eq(installments.sanctionId, id));
    
    // Then delete the sanction
    const result = await db.delete(sanctions).where(eq(sanctions.id, id)).returning();
    return result.length > 0;
  }

  // Installment operations
  async createInstallment(installment: InsertInstallment): Promise<Installment> {
    const result = await db.insert(installments).values(installment).returning();
    
    // After adding an installment, update the sanction status
    await this.updateSanctionStatus(installment.sanctionId);
    
    return result[0];
  }

  async getInstallment(id: number): Promise<Installment | undefined> {
    const result = await db.select().from(installments).where(eq(installments.id, id)).limit(1);
    return result[0];
  }

  async getSanctionInstallments(sanctionId: number): Promise<Installment[]> {
    return await db
      .select()
      .from(installments)
      .where(eq(installments.sanctionId, sanctionId))
      .orderBy(asc(installments.installmentNumber));
  }
  
  async updateInstallmentStatus(id: number, status: string): Promise<Installment | undefined> {
    const result = await db
      .update(installments)
      .set({ 
        status, 
        updatedAt: new Date() 
      })
      .where(eq(installments.id, id))
      .returning();
    
    return result[0];
  }

  async updateSanctionStatus(sanctionId: number): Promise<Sanction | undefined> {
    // Get all installments for this sanction
    const sanctionInstallments = await this.getSanctionInstallments(sanctionId);
    
    // Check if we have all 3 installments and all are paid
    let status = "ongoing";
    if (sanctionInstallments.length >= 3) {
      // Check if all installments are marked as paid
      const allPaid = sanctionInstallments.every(installment => installment.status === "paid");
      if (allPaid) {
        status = "completed";
      }
    }
    
    // Update the sanction status
    const result = await db
      .update(sanctions)
      .set({ status, updatedAt: new Date() })
      .where(eq(sanctions.id, sanctionId))
      .returning();
    
    return result[0];
  }

  // Dashboard stats
  async getDashboardStats(): Promise<any> {
    const totalBeneficiaries = await db.select({ count: count() }).from(beneficiaries);
    
    const activeSchemes = await db
      .select({ count: count() })
      .from(schemeSubComponents);
    
    const pendingSanctions = await db
      .select({ count: count() })
      .from(sanctions)
      .where(eq(sanctions.status, "ongoing"));
    
    const completedSchemes = await db
      .select({ count: count() })
      .from(sanctions)
      .where(eq(sanctions.status, "completed"));
    
    return {
      totalBeneficiaries: totalBeneficiaries[0]?.count || 0,
      activeSchemes: activeSchemes[0]?.count || 0,
      pendingSanctions: pendingSanctions[0]?.count || 0,
      completedSchemes: completedSchemes[0]?.count || 0,
    };
  }

  async getSchemeDistribution(): Promise<any[]> {
    const result = await db.query.schemeComponents.findMany({
      with: {
        subComponents: {
          with: {
            sanctions: true,
          },
        },
      },
    });
    
    // Calculate total sanctions count
    const totalCount = result.reduce((acc, component) => {
      const componentCount = component.subComponents.reduce(
        (subAcc, subComponent) => subAcc + subComponent.sanctions.length,
        0
      );
      return acc + componentCount;
    }, 0);
    
    // Calculate percentage for each component
    return result.map(component => {
      const componentCount = component.subComponents.reduce(
        (acc, subComponent) => acc + subComponent.sanctions.length,
        0
      );
      
      const percentage = totalCount > 0 ? Math.round((componentCount / totalCount) * 100) : 0;
      
      return {
        id: component.id,
        name: component.name,
        count: componentCount,
        percentage,
      };
    }).sort((a, b) => b.percentage - a.percentage);
  }
  
  async getLocationDistribution(limit: number = 10): Promise<any[]> {
    // Get the list of locations with their sanction counts
    const result = await db
      .select({
        location: sanctions.location,
        count: count(),
      })
      .from(sanctions)
      .groupBy(sanctions.location)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);
    
    // Calculate total sanctions for determining percentages
    const totalSanctions = await db
      .select({ count: count() })
      .from(sanctions);
    
    const total = totalSanctions[0]?.count || 0;
    
    // Calculate percentage for each location
    return result.map(item => {
      const percentage = total > 0 ? Math.round((Number(item.count) / total) * 100) : 0;
      
      return {
        location: item.location,
        count: Number(item.count),
        percentage,
      };
    });
  }
}

export const storage = new DatabaseStorage();

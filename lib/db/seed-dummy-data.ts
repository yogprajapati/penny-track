import mongoose from "mongoose";
import { subDays } from "date-fns";

import Category from "@/lib/db/models/Category";
import Transaction from "@/lib/db/models/Transaction";
import Budget from "@/lib/db/models/Budget";
import { paymentMethods } from "@/lib/validations/transaction";

const DUMMY_DESCRIPTIONS: Record<string, string[]> = {
  "Food & Dining": ["Grocery run", "Coffee shop", "Dinner out", "Lunch with team", "Weekly groceries"],
  Transportation: ["Gas fill-up", "Ride share", "Metro pass", "Parking"],
  Shopping: ["New shoes", "Online order", "Clothing", "Electronics"],
  Entertainment: ["Movie night", "Concert tickets", "Streaming subscription"],
  "Bills & Utilities": ["Electricity bill", "Internet bill", "Phone bill", "Water bill"],
  Health: ["Pharmacy", "Gym membership", "Doctor visit"],
  Housing: ["Rent", "Home supplies"],
  Other: ["Miscellaneous", "Gift"],
};

function randomAmount(min: number, max: number): string {
  return (Math.random() * (max - min) + min).toFixed(2);
}

function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Populates realistic sample data for a demo account. Separated from the
 * "only if empty" guard below so a maintenance script can force-seed data
 * for an account that already has a few manually-created transactions.
 */
export async function seedDummyData(userId: string): Promise<void> {
  const categories = await Category.find({ user: userId });
  const expenseCategories = categories.filter((c) => c.type === "expense");
  const incomeCategories = categories.filter((c) => c.type === "income");
  if (expenseCategories.length === 0 || incomeCategories.length === 0) return;

  const now = new Date();
  const transactions: Record<string, unknown>[] = [];

  for (let daysAgo = 0; daysAgo < 90; daysAgo++) {
    if (Math.random() >= 0.6) continue;

    const category = randomItem(expenseCategories);
    const descriptions = DUMMY_DESCRIPTIONS[category.name] ?? ["Expense"];

    transactions.push({
      user: userId,
      category: category._id,
      type: "expense",
      amount: mongoose.Types.Decimal128.fromString(randomAmount(5, 150)),
      description: randomItem(descriptions),
      date: subDays(now, daysAgo),
      paymentMethod: randomItem(paymentMethods),
    });
  }

  const salaryCategory = incomeCategories.find((c) => c.name === "Salary") ?? incomeCategories[0];
  for (let monthsAgo = 0; monthsAgo < 3; monthsAgo++) {
    transactions.push({
      user: userId,
      category: salaryCategory._id,
      type: "income",
      amount: mongoose.Types.Decimal128.fromString("4500.00"),
      description: "Monthly salary",
      date: new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1),
      paymentMethod: "bank_transfer",
    });
  }

  await Transaction.insertMany(transactions);

  const foodCategory = expenseCategories.find((c) => c.name === "Food & Dining");
  await Budget.create([
    ...(foodCategory
      ? [{ user: userId, category: foodCategory._id, amount: mongoose.Types.Decimal128.fromString("400.00") }]
      : []),
    { user: userId, category: null, amount: mongoose.Types.Decimal128.fromString("2500.00") },
  ]).catch(() => {
    // Budgets may already exist from a prior partial run — safe to ignore.
  });
}

/**
 * Same as `seedDummyData`, but only the very first time — if the user
 * already has any transactions, this is a no-op. Intended for a single
 * hardcoded demo email (see caller), never triggered for real users.
 */
export async function seedDummyDataIfEmpty(userId: string): Promise<void> {
  const existingCount = await Transaction.countDocuments({ user: userId });
  if (existingCount > 0) return;

  await seedDummyData(userId);
}

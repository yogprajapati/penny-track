"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { amountSchema } from "@/lib/validations/transaction";
import { createBudget, updateBudget } from "@/lib/actions/budgets";
import type { BudgetWithProgress } from "@/lib/data/budgets";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const OVERALL_VALUE = "overall";

// UI-only schema: allows the "overall" sentinel alongside a real category
// id. The real (server-side) budgetSchema validates the resolved payload.
const budgetFormSchema = z.object({
  category: z.string().min(1, "Select a category"),
  amount: amountSchema,
});

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

type BudgetFormProps = {
  budget?: BudgetWithProgress;
  expenseCategories: SerializedCategory[];
  usedCategoryIds: (string | null)[];
  onSuccess: () => void;
};

export function BudgetForm({
  budget,
  expenseCategories,
  usedCategoryIds,
  onSuccess,
}: BudgetFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      category: budget ? (budget.categoryId ?? OVERALL_VALUE) : "",
      amount: budget?.amount ?? "",
    },
  });

  const availableCategories = expenseCategories.filter(
    (c) => !usedCategoryIds.includes(c.id)
  );
  const overallAvailable = !usedCategoryIds.includes(null);
  const hasNoOptions = !budget && availableCategories.length === 0 && !overallAvailable;

  async function onSubmit(values: BudgetFormValues) {
    setIsSubmitting(true);

    const payload = {
      category: values.category === OVERALL_VALUE ? null : values.category,
      amount: values.amount,
    };

    const result = budget
      ? await updateBudget(budget.id, payload)
      : await createBudget(payload);

    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(budget ? "Budget updated" : "Budget created");
    onSuccess();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              {budget ? (
                <p className="text-muted-foreground text-sm">
                  {budget.categoryId ? budget.categoryName : "Overall (all categories)"}
                </p>
              ) : (
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {overallAvailable && (
                      <SelectItem value={OVERALL_VALUE}>Overall (all categories)</SelectItem>
                    )}
                    {availableCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Monthly limit</FormLabel>
              <FormControl>
                <Input inputMode="decimal" placeholder="0.00" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {hasNoOptions ? (
          <p className="text-muted-foreground text-sm">
            Every category already has a budget. Delete one to create another.
          </p>
        ) : (
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {budget ? "Save changes" : "Create budget"}
          </Button>
        )}
      </form>
    </Form>
  );
}

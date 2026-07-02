"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { goalContributionSchema, type GoalContributionInput } from "@/lib/validations/savings-goal";
import { contributeToGoal, withdrawFromGoal } from "@/lib/actions/savings-goals";
import { formatCurrency } from "@/lib/money";
import type { SavingsGoalWithProgress } from "@/lib/data/savings-goals";
import type { SerializedCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export type ContributionMode = "contribute" | "withdraw";

const MODE_CONFIG: Record<
  ContributionMode,
  { title: string; categoryType: "expense" | "income"; submitLabel: string }
> = {
  contribute: { title: "Add funds", categoryType: "expense", submitLabel: "Add funds" },
  withdraw: { title: "Withdraw funds", categoryType: "income", submitLabel: "Withdraw" },
};

type ContributionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: ContributionMode;
  goal?: SavingsGoalWithProgress;
  categories: SerializedCategory[];
};

export function ContributionDialog({
  open,
  onOpenChange,
  mode,
  goal,
  categories,
}: ContributionDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const config = MODE_CONFIG[mode];
  const filteredCategories = categories.filter((c) => c.type === config.categoryType);

  const form = useForm<GoalContributionInput>({
    resolver: zodResolver(goalContributionSchema),
    defaultValues: { amount: "", category: "" },
  });

  // Each open should start from a clean slate, regardless of which goal or
  // mode was used previously.
  React.useEffect(() => {
    if (open) {
      form.reset({ amount: "", category: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, goal?.id]);

  async function onSubmit(values: GoalContributionInput) {
    if (!goal) return;
    setIsSubmitting(true);

    const action = mode === "contribute" ? contributeToGoal : withdrawFromGoal;
    const result = await action(goal.id, values);

    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(mode === "contribute" ? "Funds added" : "Funds withdrawn");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
        </DialogHeader>

        {goal && (
          <>
            {mode === "withdraw" && (
              <p className="text-muted-foreground text-sm">
                Current balance: {formatCurrency(goal.currentAmount, goal.currency)}
              </p>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input inputMode="decimal" placeholder="0.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredCategories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {filteredCategories.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    {config.categoryType === "expense"
                      ? "Create an expense category first to add funds."
                      : "Create an income category first to withdraw funds."}
                  </p>
                ) : (
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="animate-spin" />}
                    {config.submitLabel}
                  </Button>
                )}
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

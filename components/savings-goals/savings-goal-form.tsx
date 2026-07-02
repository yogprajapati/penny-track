"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  savingsGoalSchema,
  type SavingsGoalFormValues,
  type SavingsGoalOutput,
} from "@/lib/validations/savings-goal";
import { createSavingsGoal, updateSavingsGoal } from "@/lib/actions/savings-goals";
import { CURRENCIES } from "@/lib/currencies";
import type { SavingsGoalWithProgress } from "@/lib/data/savings-goals";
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

function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

type SavingsGoalFormProps = {
  goal?: SavingsGoalWithProgress;
  onSuccess: () => void;
};

export function SavingsGoalForm({ goal, onSuccess }: SavingsGoalFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<SavingsGoalFormValues, unknown, SavingsGoalOutput>({
    resolver: zodResolver(savingsGoalSchema),
    defaultValues: {
      name: goal?.name ?? "",
      targetAmount: goal?.targetAmount ?? "",
      targetDate: goal ? new Date(goal.targetDate) : new Date(),
      currency: goal?.currency ?? "INR",
    },
  });

  async function onSubmit(values: SavingsGoalOutput) {
    setIsSubmitting(true);

    const result = goal
      ? await updateSavingsGoal(goal.id, values)
      : await createSavingsGoal(values);

    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(goal ? "Goal updated" : "Goal created");
    onSuccess();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Goal name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Buy a Laptop" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-[1fr_auto] gap-4">
          <FormField
            control={form.control}
            name="targetAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target amount</FormLabel>
                <FormControl>
                  <Input inputMode="decimal" placeholder="0.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {goal ? (
            <FormItem>
              <FormLabel>Currency</FormLabel>
              <p className="text-muted-foreground flex h-9 w-24 items-center text-sm">
                {goal.currency}
              </p>
            </FormItem>
          ) : (
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CURRENCIES.map((currency) => (
                        <SelectItem key={currency} value={currency}>
                          {currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>

        <FormField
          control={form.control}
          name="targetDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target date</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  value={toDateInputValue(field.value.toISOString())}
                  onChange={(e) => field.onChange(new Date(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {goal ? "Save changes" : "Create goal"}
        </Button>
      </form>
    </Form>
  );
}

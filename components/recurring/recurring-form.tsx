"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  recurringSchema,
  recurringFrequencies,
  type RecurringFormValues,
  type RecurringOutput,
} from "@/lib/validations/recurring";
import { createRecurring, updateRecurring } from "@/lib/actions/recurring";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { paymentMethods } from "@/lib/validations/transaction";
import { CURRENCIES } from "@/lib/currencies";
import type { SerializedCategory } from "@/lib/types";
import type { SerializedRecurring } from "@/lib/data/recurring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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

const FREQUENCY_LABELS: Record<(typeof recurringFrequencies)[number], string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

type RecurringFormProps = {
  recurring?: SerializedRecurring;
  categories: SerializedCategory[];
  onSuccess: () => void;
};

export function RecurringForm({ recurring, categories, onSuccess }: RecurringFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [hasEndDate, setHasEndDate] = React.useState(Boolean(recurring?.endDate));

  const form = useForm<RecurringFormValues, unknown, RecurringOutput>({
    resolver: zodResolver(recurringSchema),
    defaultValues: {
      type: recurring?.type ?? "expense",
      amount: recurring?.amount ?? "",
      currency: recurring?.currency ?? "INR",
      category: recurring?.category?.id ?? "",
      description: recurring?.description ?? "",
      paymentMethod: recurring?.paymentMethod ?? "upi",
      frequency: recurring?.frequency ?? "monthly",
      startDate: recurring ? new Date(recurring.startDate) : new Date(),
      endDate: recurring?.endDate ? new Date(recurring.endDate) : null,
      isActive: recurring?.isActive ?? true,
    },
  });

  const selectedType = form.watch("type");
  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === selectedType),
    [categories, selectedType]
  );

  React.useEffect(() => {
    const current = form.getValues("category");
    if (current && !filteredCategories.some((c) => c.id === current)) {
      form.setValue("category", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedType]);

  async function onSubmit(values: RecurringOutput) {
    setIsSubmitting(true);

    const result = recurring
      ? await updateRecurring(recurring.id, values)
      : await createRecurring(values);

    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(recurring ? "Recurring transaction updated" : "Recurring transaction created");
    onSuccess();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-[1fr_auto] gap-4">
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
        </div>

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

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Rent" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="paymentMethod"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Payment method</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {paymentMethods.map((method) => (
                      <SelectItem key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Repeats</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {recurringFrequencies.map((frequency) => (
                      <SelectItem key={frequency} value={frequency}>
                        {FREQUENCY_LABELS[frequency]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="startDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Start date</FormLabel>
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

        <div className="flex items-center gap-2">
          <Switch
            id="has-end-date"
            checked={hasEndDate}
            onCheckedChange={(checked) => {
              setHasEndDate(checked);
              form.setValue("endDate", checked ? new Date() : null);
            }}
          />
          <Label htmlFor="has-end-date">Ends on a specific date</Label>
        </div>

        {hasEndDate && (
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    value={field.value ? toDateInputValue(field.value.toISOString()) : ""}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : null)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {recurring ? "Save changes" : "Create recurring transaction"}
        </Button>
      </form>
    </Form>
  );
}

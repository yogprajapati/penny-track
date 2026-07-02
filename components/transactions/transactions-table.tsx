"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Pencil, Receipt, Trash2 } from "lucide-react";

import { formatCurrency } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { SerializedTransaction } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { SortableHeader } from "@/components/transactions/sortable-header";

type ColumnMeta = { className?: string };

type TransactionsTableProps = {
  data: SerializedTransaction[];
  onEdit: (transaction: SerializedTransaction) => void;
  onDelete: (transaction: SerializedTransaction) => void;
};

export function TransactionsTable({ data, onEdit, onDelete }: TransactionsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const sortBy = searchParams.get("sortBy") ?? "date";
  const sortOrder = (searchParams.get("sortOrder") as "asc" | "desc") ?? "desc";

  function toggleSort(field: "date" | "amount") {
    const params = new URLSearchParams(searchParams);
    if (sortBy === field) {
      params.set("sortOrder", sortOrder === "asc" ? "desc" : "asc");
    } else {
      params.set("sortBy", field);
      params.set("sortOrder", "desc");
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  const columns = React.useMemo<ColumnDef<SerializedTransaction>[]>(
    () => [
      {
        accessorKey: "date",
        header: () => (
          <SortableHeader
            label="Date"
            active={sortBy === "date"}
            order={sortOrder}
            onClick={() => toggleSort("date")}
          />
        ),
        cell: ({ row }) => formatDate(row.original.date),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="max-w-48 truncate">
            {row.original.description || (
              <span className="text-muted-foreground">—</span>
            )}
          </span>
        ),
        meta: { className: "hidden sm:table-cell" },
      },
      {
        id: "category",
        header: "Category",
        cell: ({ row }) => <CategoryBadge category={row.original.category} />,
      },
      {
        accessorKey: "paymentMethod",
        header: "Payment",
        cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.paymentMethod],
        meta: { className: "hidden md:table-cell" },
      },
      {
        accessorKey: "amount",
        header: () => (
          <SortableHeader
            label="Amount"
            active={sortBy === "amount"}
            order={sortOrder}
            onClick={() => toggleSort("amount")}
            className="justify-end"
          />
        ),
        cell: ({ row }) => {
          const t = row.original;
          return (
            <span
              className={cn(
                "block text-right font-medium tabular-nums",
                t.type === "income" ? "text-success" : "text-destructive"
              )}
            >
              {t.type === "income" ? "+" : "-"}
              {formatCurrency(t.amount, t.currency)}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div className="flex justify-end gap-1">
              {t.receiptUrl && (
                <Button variant="ghost" size="icon" className="size-8" asChild>
                  <a href={t.receiptUrl} target="_blank" rel="noopener noreferrer" aria-label="View receipt">
                    <Receipt className="size-3.5" />
                  </a>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => onEdit(t)}
                aria-label="Edit transaction"
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive size-8"
                onClick={() => onDelete(t)}
                aria-label="Delete transaction"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          );
        },
      },
    ],
    [sortBy, sortOrder] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (data.length === 0) {
    return (
      <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center text-sm">
        No transactions match your filters.
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={(header.column.columnDef.meta as ColumnMeta | undefined)?.className}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={(cell.column.columnDef.meta as ColumnMeta | undefined)?.className}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

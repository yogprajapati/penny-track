import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ExportCsvButton({ period, date }: { period: string; date: string }) {
  return (
    <Button variant="outline" asChild>
      <a href={`/api/reports/export?period=${period}&date=${encodeURIComponent(date)}`} download>
        <Download />
        Export CSV
      </a>
    </Button>
  );
}

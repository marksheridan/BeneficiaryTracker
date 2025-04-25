import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { Installment } from "@shared/schema";

interface InstallmentsTableProps {
  sanctionId: number;
  sanctionStatus: string;
  onUpdateInstallment: (installment: Installment) => void;
}

export function InstallmentsTable({ 
  sanctionId, 
  sanctionStatus, 
  onUpdateInstallment 
}: InstallmentsTableProps) {
  const { data: installments, isLoading } = useQuery({
    queryKey: [`/api/sanctions/${sanctionId}/installments`],
    queryFn: async () => {
      const res = await fetch(`/api/sanctions/${sanctionId}/installments`, {
        credentials: "include",
        // Add cache-busting parameter to ensure fresh data
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      if (!res.ok) throw new Error("Failed to fetch installments");
      return res.json();
    },
    // Force refetch whenever the sanctionId changes
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });
  
  if (isLoading) {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Installment</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Release Date</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={5} className="text-center py-4">
              <Loader2 className="h-5 w-5 animate-spin mx-auto" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  }
  
  if (!installments || installments.length === 0) {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Installment</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Release Date</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={5} className="text-center py-4 text-gray-500">
              No installments found
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Installment</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Release Date</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {installments.map((installment: Installment) => (
          <TableRow key={installment.id}>
            <TableCell className="font-medium">
              {installment.installmentNumber === 1 && "First Installment"}
              {installment.installmentNumber === 2 && "Second Installment"}
              {installment.installmentNumber === 3 && "Third Installment"}
            </TableCell>
            <TableCell>₹{installment.amount.toLocaleString()}</TableCell>
            <TableCell>
              <Badge 
                variant={installment.status === "paid" ? "default" : "outline"} 
                className={installment.status === "paid" ? "bg-green-100 text-green-800" : ""}
              >
                {installment.status === "paid" ? "Paid" : "Pending"}
              </Badge>
            </TableCell>
            <TableCell>{new Date(installment.releaseDate).toLocaleDateString()}</TableCell>
            <TableCell>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onUpdateInstallment(installment)}
                disabled={installment.status === "paid"}
                title={installment.status === "paid" ? "This installment is already marked as paid" : ""}
                className="text-xs"
              >
                Update Status
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { SanctionsTable } from "@/components/sanctions/sanctions-table";
import { SanctionForm } from "@/components/sanctions/sanction-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { Sanction } from "@shared/schema";

export default function SanctionsPage() {
  const [isSanctionFormOpen, setIsSanctionFormOpen] = useState(false);
  const [sanctionToEdit, setSanctionToEdit] = useState<Sanction | undefined>(undefined);

  const handleAddSanction = () => {
    setSanctionToEdit(undefined);
    setIsSanctionFormOpen(true);
  };

  const handleEditSanction = (sanction: Sanction) => {
    setSanctionToEdit(sanction);
    setIsSanctionFormOpen(true);
  };

  // We don't need to add installments manually anymore as they're created automatically
  const handleAddInstallment = (sanction: Sanction) => {
    // This is now a no-op but we keep it to maintain the interface
    console.log('Installments are created automatically');
  };

  const handleCloseSanctionForm = () => {
    setIsSanctionFormOpen(false);
    setSanctionToEdit(undefined);
  };

  return (
    <AppLayout>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200">
          <div>
            <CardTitle>Sanctioned Schemes</CardTitle>
            <CardDescription>List of all schemes sanctioned to beneficiaries.</CardDescription>
          </div>
          <Button onClick={handleAddSanction} className="mt-4 sm:mt-0" size="sm">
            <Plus className="h-4 w-4 mr-2" /> New Sanction
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <SanctionsTable
            onEdit={handleEditSanction}
            onAddInstallment={handleAddInstallment}
          />
        </CardContent>
      </Card>

      {isSanctionFormOpen && (
        <SanctionForm
          isOpen={isSanctionFormOpen}
          onClose={handleCloseSanctionForm}
          sanctionToEdit={sanctionToEdit}
        />
      )}

      {isInstallmentFormOpen && sanctionForInstallment && (
        <InstallmentForm
          isOpen={isInstallmentFormOpen}
          onClose={handleCloseInstallmentForm}
          sanction={sanctionForInstallment}
        />
      )}
    </AppLayout>
  );
}

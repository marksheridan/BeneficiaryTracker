import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { BeneficiariesTable } from "@/components/beneficiaries/beneficiaries-table";
import { BeneficiaryForm } from "@/components/beneficiaries/beneficiary-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { Beneficiary } from "@shared/schema";

export default function BeneficiariesPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [beneficiaryToEdit, setBeneficiaryToEdit] = useState<Beneficiary | undefined>(undefined);

  const handleAddNew = () => {
    setBeneficiaryToEdit(undefined);
    setIsFormOpen(true);
  };

  const handleEdit = (beneficiary: Beneficiary) => {
    setBeneficiaryToEdit(beneficiary);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setBeneficiaryToEdit(undefined);
  };

  return (
    <AppLayout>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200">
          <div>
            <CardTitle>Beneficiaries</CardTitle>
            <CardDescription>Complete list of registered beneficiaries.</CardDescription>
          </div>
          <Button onClick={handleAddNew} className="mt-4 sm:mt-0" size="sm">
            <Plus className="h-4 w-4 mr-2" /> Add Beneficiary
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <BeneficiariesTable onEdit={handleEdit} />
        </CardContent>
      </Card>

      {isFormOpen && (
        <BeneficiaryForm 
          isOpen={isFormOpen} 
          onClose={handleCloseForm} 
          beneficiaryToEdit={beneficiaryToEdit} 
        />
      )}
    </AppLayout>
  );
}

import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { SchemesList } from "@/components/schemes/schemes-list";
import { SchemeForm } from "@/components/schemes/scheme-form";
import { SubComponentForm } from "@/components/schemes/sub-component-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { SchemeComponent, SchemeSubComponent } from "@shared/schema";

export default function SchemesPage() {
  const [isSchemeFormOpen, setIsSchemeFormOpen] = useState(false);
  const [isSubComponentFormOpen, setIsSubComponentFormOpen] = useState(false);
  const [schemeToEdit, setSchemeToEdit] = useState<SchemeComponent | undefined>(undefined);
  const [subComponentToEdit, setSubComponentToEdit] = useState<SchemeSubComponent | undefined>(undefined);
  const [selectedComponent, setSelectedComponent] = useState<SchemeComponent | undefined>(undefined);

  const handleAddScheme = () => {
    setSchemeToEdit(undefined);
    setIsSchemeFormOpen(true);
  };

  const handleEditScheme = (scheme: SchemeComponent) => {
    setSchemeToEdit(scheme);
    setIsSchemeFormOpen(true);
  };

  const handleAddSubComponent = (component: SchemeComponent) => {
    setSelectedComponent(component);
    setSubComponentToEdit(undefined);
    setIsSubComponentFormOpen(true);
  };

  const handleEditSubComponent = (subComponent: SchemeSubComponent, component: SchemeComponent) => {
    setSelectedComponent(component);
    setSubComponentToEdit(subComponent);
    setIsSubComponentFormOpen(true);
  };

  const handleCloseSchemeForm = () => {
    setIsSchemeFormOpen(false);
    setSchemeToEdit(undefined);
  };

  const handleCloseSubComponentForm = () => {
    setIsSubComponentFormOpen(false);
    setSubComponentToEdit(undefined);
    setSelectedComponent(undefined);
  };

  return (
    <AppLayout>
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200">
          <div>
            <CardTitle>Schemes</CardTitle>
            <CardDescription>List of all registered scheme components and sub-components.</CardDescription>
          </div>
          <Button onClick={handleAddScheme} className="mt-4 sm:mt-0" size="sm">
            <Plus className="h-4 w-4 mr-2" /> Add Scheme Component
          </Button>
        </CardHeader>
        <CardContent className="p-6">
          <SchemesList
            onEditScheme={handleEditScheme}
            onAddSubComponent={handleAddSubComponent}
            onEditSubComponent={handleEditSubComponent}
          />
        </CardContent>
      </Card>

      {isSchemeFormOpen && (
        <SchemeForm
          isOpen={isSchemeFormOpen}
          onClose={handleCloseSchemeForm}
          schemeToEdit={schemeToEdit}
        />
      )}

      {isSubComponentFormOpen && selectedComponent && (
        <SubComponentForm
          isOpen={isSubComponentFormOpen}
          onClose={handleCloseSubComponentForm}
          subComponentToEdit={subComponentToEdit}
          component={selectedComponent}
        />
      )}
    </AppLayout>
  );
}

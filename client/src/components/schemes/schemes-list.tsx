import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SchemeComponent, SchemeSubComponent } from "@shared/schema";
import { Pencil, Plus, Trash2, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SchemesListProps {
  onEditScheme: (scheme: SchemeComponent) => void;
  onAddSubComponent: (component: SchemeComponent) => void;
  onEditSubComponent: (subComponent: SchemeSubComponent, component: SchemeComponent) => void;
}

export function SchemesList({
  onEditScheme,
  onAddSubComponent,
  onEditSubComponent,
}: SchemesListProps) {
  const { toast } = useToast();
  const [componentToDelete, setComponentToDelete] = useState<SchemeComponent | null>(null);
  const [subComponentToDelete, setSubComponentToDelete] = useState<{ subComponent: SchemeSubComponent, component: SchemeComponent } | null>(null);
  const [isDeleteComponentOpen, setIsDeleteComponentOpen] = useState(false);
  const [isDeleteSubComponentOpen, setIsDeleteSubComponentOpen] = useState(false);

  const { data: components, isLoading } = useQuery({
    queryKey: ["/api/scheme-components"],
  });

  const deleteComponentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/scheme-components/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-components"] });
      toast({
        title: "Component deleted",
        description: "Scheme component has been deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteSubComponentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/scheme-sub-components/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-components"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-sub-components"] });
      toast({
        title: "Sub-component deleted",
        description: "Scheme sub-component has been deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDeleteComponent = (component: SchemeComponent) => {
    setComponentToDelete(component);
    setIsDeleteComponentOpen(true);
  };

  const confirmDeleteComponent = () => {
    if (componentToDelete) {
      deleteComponentMutation.mutate(componentToDelete.id);
    }
    setIsDeleteComponentOpen(false);
  };

  const handleDeleteSubComponent = (subComponent: SchemeSubComponent, component: SchemeComponent) => {
    setSubComponentToDelete({ subComponent, component });
    setIsDeleteSubComponentOpen(true);
  };

  const confirmDeleteSubComponent = () => {
    if (subComponentToDelete) {
      deleteSubComponentMutation.mutate(subComponentToDelete.subComponent.id);
    }
    setIsDeleteSubComponentOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {components?.map((component: SchemeComponent) => (
        <Card key={component.id} className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-4 py-5 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h3 className="text-lg leading-6 font-medium text-gray-900">{component.name}</h3>
              <p className="text-sm text-gray-500">
                {component.subComponents?.length || 0} sub-component(s)
              </p>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEditScheme(component)}
                title="Edit Component"
              >
                <Pencil className="h-4 w-4 text-gray-600" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onAddSubComponent(component)}
                title="Add Sub-component"
              >
                <Plus className="h-4 w-4 text-primary" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteComponent(component)}
                title="Delete Component"
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </div>
          
          {component.subComponents?.length ? (
            <ul className="divide-y divide-gray-200">
              {component.subComponents.map((subComponent: SchemeSubComponent) => (
                <li key={subComponent.id} className="px-4 py-3 flex justify-between items-center hover:bg-gray-50">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">{subComponent.name}</h4>
                    {subComponent.description && (
                      <p className="text-xs text-gray-500">{subComponent.description}</p>
                    )}
                    <p className="text-xs text-gray-500">Added on {new Date(subComponent.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditSubComponent(subComponent, component)}
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4 text-gray-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteSubComponent(subComponent, component)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-6 text-center text-gray-500">
              No sub-components yet. Click the "+" button to add one.
            </div>
          )}
        </Card>
      ))}

      {components?.length === 0 && (
        <div className="col-span-full p-8 text-center text-gray-500">
          No scheme components found. Click "Add Scheme Component" to create one.
        </div>
      )}

      <AlertDialog open={isDeleteComponentOpen} onOpenChange={setIsDeleteComponentOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the component "{componentToDelete?.name}" and all its sub-components. 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteComponent}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteSubComponentOpen} onOpenChange={setIsDeleteSubComponentOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the sub-component "{subComponentToDelete?.subComponent.name}". 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteSubComponent}
              className="bg-red-500 hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

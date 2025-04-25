import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SchemeComponent, SchemeSubComponent } from "@shared/schema";

// Form schema
const subComponentSchema = z.object({
  name: z.string().min(1, "Sub-component name is required"),
  description: z.string().optional(),
  componentId: z.number().positive("Component ID is required"),
});

type SubComponentFormValues = z.infer<typeof subComponentSchema>;

interface SubComponentFormProps {
  isOpen: boolean;
  onClose: () => void;
  subComponentToEdit?: SchemeSubComponent;
  component: SchemeComponent;
}

export function SubComponentForm({
  isOpen,
  onClose,
  subComponentToEdit,
  component,
}: SubComponentFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Setup form with default values
  const form = useForm<SubComponentFormValues>({
    resolver: zodResolver(subComponentSchema),
    defaultValues: {
      name: subComponentToEdit?.name || "",
      description: subComponentToEdit?.description || "",
      componentId: component.id,
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: SubComponentFormValues) => {
      const res = await apiRequest("POST", "/api/scheme-sub-components", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-components"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-sub-components"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Sub-component created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: SubComponentFormValues) => {
      const res = await apiRequest(
        "PUT",
        `/api/scheme-sub-components/${subComponentToEdit?.id}`,
        data
      );
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-components"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scheme-sub-components"] });
      form.reset();
      onClose();
      toast({
        title: "Success",
        description: "Sub-component updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsSubmitting(false);
    },
  });

  const onSubmit = (data: SubComponentFormValues) => {
    setIsSubmitting(true);
    if (subComponentToEdit) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {subComponentToEdit
              ? `Edit Sub-component for ${component.name}`
              : `Add Sub-component for ${component.name}`}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sub-component Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter sub-component name" {...field} />
                  </FormControl>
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
                    <Textarea
                      placeholder="Enter sub-component description (optional)"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <input type="hidden" {...form.register("componentId")} />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? "Saving..."
                  : subComponentToEdit
                  ? "Update Sub-component"
                  : "Save Sub-component"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

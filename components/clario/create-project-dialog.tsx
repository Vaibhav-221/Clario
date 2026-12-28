"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NewProject } from "./types";

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (project: NewProject) => Promise<void>;
}

const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
const labelClass = "text-xs font-medium text-slate-700";

export function CreateProjectDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateProjectDialogProps) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const project: NewProject = {
      name: String(formData.get("name") ?? "").trim(),
      client: String(formData.get("client") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      category: String(formData.get("category") ?? ""),
      deadline: String(formData.get("deadline") ?? ""),
    };

    if (!project.name || !project.client || !project.category) {
      setError("Add a project name, client, and category to continue.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onCreate(project);
      form.reset();
      onOpenChange(false);
    } catch {
      setError("Could not save this project. Check your Firestore setup and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <Dialog.Popup className="dashboard-theme w-full max-w-[520px] rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_80px_-24px_rgba(15,23,42,0.3)] outline-none data-[ending-style]:scale-[0.98] data-[starting-style]:scale-[0.98] transition-transform sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Plus className="size-5" />
                </div>
                <Dialog.Title className="text-lg font-semibold tracking-tight text-slate-900">
                  Create a new project
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm leading-5 text-slate-500">
                  Start with the basics. You can add more detail as you plan.
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Close dialog"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>

            <form className="mt-6 space-y-4" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Project name <span className="text-red-500">*</span>
                  <input
                    name="name"
                    required
                    maxLength={80}
                    placeholder="e.g. Storefront redesign"
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Client name <span className="text-red-500">*</span>
                  <input
                    name="client"
                    required
                    maxLength={80}
                    placeholder="Enter client name"
                    className={inputClass}
                  />
                </label>
              </div>
              <label className={`${labelClass} block`}>
                Project description
                <textarea
                  name="description"
                  rows={3}
                  maxLength={500}
                  placeholder="What are you building together?"
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Category <span className="text-red-500">*</span>
                  <select
                    name="category"
                    required
                    defaultValue=""
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    <option>Web development</option>
                    <option>Mobile app</option>
                    <option>Design</option>
                    <option>Software</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className={labelClass}>
                  Expected deadline
                  <input
                    name="deadline"
                    type="date"
                    className={inputClass}
                  />
                </label>
              </div>
              {error && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {error}
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <Dialog.Close
                  render={
                    <Button type="button" variant="outline" className="h-10 px-4">
                      Cancel
                    </Button>
                  }
                />
                <Button type="submit" disabled={saving} className="h-10 gap-2 px-4">
                  {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  {saving ? "Saving project…" : "Create project"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

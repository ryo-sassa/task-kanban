"use client";

import { useId, useState, type FormEvent } from "react";
import {
  taskStatuses,
  taskStatusLabels,
  type TaskFieldErrors,
  type TaskFormValues,
} from "@/lib/tasks/types";
import { descriptionMaxLength, titleMaxLength } from "@/lib/tasks/validateTaskInput";

type Props = {
  formLabel: string;
  initialValues: TaskFormValues;
  submitLabel: string;
  showStatus?: boolean;
  resetOnSuccess?: boolean;
  // 入力エラーがあれば返す。null なら受け付けられた
  onSubmit: (values: TaskFormValues) => TaskFieldErrors | null;
  onCancel?: () => void;
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 aria-invalid:border-red-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

export function TaskForm({
  formLabel,
  initialValues,
  submitLabel,
  showStatus = false,
  resetOnSuccess = false,
  onSubmit,
  onCancel,
}: Props) {
  const id = useId();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<TaskFieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fieldErrors = onSubmit(values);
    if (fieldErrors) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    if (resetOnSuccess) setValues(initialValues);
  }

  function update(field: keyof TaskFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <form aria-label={formLabel} onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-title`} className="text-sm font-medium">
          タイトル
        </label>
        <input
          id={`${id}-title`}
          type="text"
          value={values.title}
          maxLength={titleMaxLength}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          onChange={(event) => update("title", event.target.value)}
          className={inputClass}
        />
        {errors.title && (
          <p id={`${id}-title-error`} className="text-sm text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className="text-sm font-medium">
          説明
        </label>
        <textarea
          id={`${id}-description`}
          value={values.description}
          maxLength={descriptionMaxLength}
          rows={2}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${id}-description-error` : undefined}
          onChange={(event) => update("description", event.target.value)}
          className={inputClass}
        />
        {errors.description && (
          <p id={`${id}-description-error`} className="text-sm text-red-600">
            {errors.description}
          </p>
        )}
      </div>

      {showStatus && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-status`} className="text-sm font-medium">
            状態
          </label>
          <select
            id={`${id}-status`}
            value={values.status}
            onChange={(event) => update("status", event.target.value)}
            className={inputClass}
          >
            {taskStatuses.map((status) => (
              <option key={status} value={status}>
                {taskStatusLabels[status]}
              </option>
            ))}
          </select>
          {errors.status && <p className="text-sm text-red-600">{errors.status}</p>}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            キャンセル
          </button>
        )}
      </div>
    </form>
  );
}

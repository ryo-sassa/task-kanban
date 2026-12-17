"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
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
  // ボタンの文字の前に出すアイコン（任意）
  submitIcon?: ReactNode;
  showStatus?: boolean;
  resetOnSuccess?: boolean;
  // 入力エラーがあれば返す。null なら受け付けられた
  onSubmit: (values: TaskFormValues) => TaskFieldErrors | null;
  onCancel?: () => void;
};

export function TaskForm({
  formLabel,
  initialValues,
  submitLabel,
  submitIcon,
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
    <form aria-label={formLabel} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-title`}>タイトル</Label>
        <Input
          id={`${id}-title`}
          type="text"
          value={values.title}
          maxLength={titleMaxLength}
          placeholder="例：企画書を書く"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          onChange={(event) => update("title", event.target.value)}
        />
        {errors.title && (
          <p id={`${id}-title-error`} className="text-sm text-destructive">
            {errors.title}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-description`}>説明</Label>
        <Textarea
          id={`${id}-description`}
          value={values.description}
          maxLength={descriptionMaxLength}
          placeholder="メモや詳細（任意）"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${id}-description-error` : undefined}
          onChange={(event) => update("description", event.target.value)}
        />
        {errors.description && (
          <p id={`${id}-description-error`} className="text-sm text-destructive">
            {errors.description}
          </p>
        )}
      </div>

      {showStatus && (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-status`}>状態</Label>
          <NativeSelect
            id={`${id}-status`}
            value={values.status}
            className="w-full"
            onChange={(event) => update("status", event.target.value)}
          >
            {taskStatuses.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {taskStatusLabels[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errors.status && <p className="text-sm text-destructive">{errors.status}</p>}
        </div>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            キャンセル
          </Button>
        )}
        <Button type="submit">
          {submitIcon}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

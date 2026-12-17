import { isTaskStatus, type TaskFieldErrors, type TaskFormValues, type TaskInput } from "./types";

// DB の check 制約と同じ上限
export const titleMaxLength = 100;
export const descriptionMaxLength = 1000;

export type ValidationResult =
  | { ok: true; value: TaskInput }
  | { ok: false; errors: TaskFieldErrors };

/**
 * フォームの入力をチェックし、保存できる形に整える。
 * 画面（送信前）とサーバー（保存前）の両方で同じ関数を使う。
 */
export function validateTaskInput(values: TaskFormValues): ValidationResult {
  const title = values.title.trim();
  const description = values.description.trim();
  const errors: TaskFieldErrors = {};

  if (title.length === 0) {
    errors.title = "タイトルを入力してください";
  } else if (title.length > titleMaxLength) {
    errors.title = `タイトルは${titleMaxLength}文字以内で入力してください`;
  }

  if (description.length > descriptionMaxLength) {
    errors.description = `説明は${descriptionMaxLength}文字以内で入力してください`;
  }

  if (!isTaskStatus(values.status)) {
    errors.status = "状態の値が正しくありません";
    return { ok: false, errors };
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value: { title, description, status: values.status } };
}

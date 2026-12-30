/**
 * Utility for formatting student and correct answers in Review and Grading interfaces.
 * Prevents literal 'undefined' rendering and formats arrays (True/False, short answers) clearly.
 */

export const BLANK_PLACEHOLDER_REGEX = /(?:\[_{2,}\]|\[…+\]|\[\.{3,}\]|\{\{\d*\}\}|_{3,}|\.{4,}|…{2,})/g;

/**
 * Counts how many blank placeholders (___, [___], ...., {{1}}) exist in a fill-in-the-blank question.
 */
export function countBlanksInText(content?: string): number {
  if (!content) return 0;
  const matches = content.match(BLANK_PLACEHOLDER_REGEX);
  return matches ? matches.length : 0;
}

export function isAnswerFilled(val: any): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string' && (val.trim() === '' || val.trim().toLowerCase() === 'undefined')) return false;
  if (Array.isArray(val)) {
    return val.some(item => item !== null && item !== undefined && String(item).trim() !== '' && String(item).trim().toLowerCase() !== 'undefined');
  }
  return true;
}

export function formatStudentAnswer(val: any, subDetails?: { label?: string; studentVal?: any }[]): string {
  if (!isAnswerFilled(val)) {
    return 'Chưa trả lời';
  }

  // Handle True / False array of booleans
  if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'boolean') {
    const labels = ['a', 'b', 'c', 'd'];
    return val
      .map((b, i) => `${labels[i] || i + 1}: ${b === true ? 'Đúng' : b === false ? 'Sai' : 'Chưa chọn'}`)
      .join(' | ');
  }

  // Handle subDetails if present
  if (subDetails && subDetails.length > 0) {
    return subDetails
      .map(s => {
        const display =
          s.studentVal === true
            ? 'Đúng'
            : s.studentVal === false
            ? 'Sai'
            : isAnswerFilled(s.studentVal)
            ? String(s.studentVal)
            : 'Chưa điền';
        return `${s.label || ''}: ${display}`;
      })
      .join(' | ');
  }

  // Handle array of strings or numbers (e.g. fill_in_blank)
  if (Array.isArray(val)) {
    return val
      .map((v, i) => (isAnswerFilled(v) ? `(${i + 1}) ${String(v).trim()}` : `(${i + 1}) —`))
      .join(' | ');
  }

  return String(val);
}

export function formatCorrectAnswer(val: any, fallback?: any): string {
  const target = isAnswerFilled(val) ? val : fallback;

  if (!isAnswerFilled(target)) {
    return 'Đang cập nhật đáp án';
  }

  // Handle True / False array of booleans
  if (Array.isArray(target) && target.length > 0 && typeof target[0] === 'boolean') {
    const labels = ['a', 'b', 'c', 'd'];
    return target
      .map((b, i) => `${labels[i] || i + 1}: ${b === true ? 'Đúng' : 'Sai'}`)
      .join(' | ');
  }

  // Handle array of strings (fill_in_blank multi-blank or multiple accepted answers)
  if (Array.isArray(target)) {
    return target
      .filter(isAnswerFilled)
      .map((item, i) => (target.length > 1 ? `(${i + 1}) ${String(item).trim()}` : String(item).trim()))
      .join(' | ');
  }

  return String(target);
}

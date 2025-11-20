/**
 * DAG name validation utilities
 */

// Regex pattern for valid DAG names
export const DAG_NAME_PATTERN = /^[a-zA-Z0-9_.-]+$/;

// Pattern string for display
export const DAG_NAME_PATTERN_STRING = '^[a-zA-Z0-9_.-]+$';

// Error messages
export const DAG_NAME_ERROR_MESSAGES = {
  empty: '流程名称不能为空',
  invalid: '流程名称只能包含字母、数字、下划线、点和短横线',
  space: '流程名称不能包含空格',
} as const;

/**
 * Validates a DAG name
 * @param name The DAG name to validate
 * @returns Object containing validation result and error message
 */
export function validateDAGName(name: string): { isValid: boolean; error?: string } {
  const trimmedName = name.trim();
  
  if (!trimmedName) {
    return { isValid: false, error: DAG_NAME_ERROR_MESSAGES.empty };
  }
  
  if (!DAG_NAME_PATTERN.test(trimmedName)) {
    // Check for spaces specifically to provide better error message
    if (name.includes(' ')) {
      return { isValid: false, error: DAG_NAME_ERROR_MESSAGES.space };
    }
    return { isValid: false, error: DAG_NAME_ERROR_MESSAGES.invalid };
  }
  
  return { isValid: true };
}

/**
 * Quick check if a DAG name is valid
 * @param name The DAG name to check
 * @returns true if valid, false otherwise
 */
export function isValidDAGName(name: string): boolean {
  return validateDAGName(name).isValid;
}
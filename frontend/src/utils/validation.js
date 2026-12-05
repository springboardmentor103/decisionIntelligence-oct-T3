/**
 * Pure form-validation helpers shared by every DecisionHub form.
 *
 * Each validator returns an object of `{ field: message }` entries. An empty
 * object means the form is valid, so callers can do:
 *
 *   const nextErrors = validateLogin(formData);
 *   if (hasErrors(nextErrors)) { setErrors(nextErrors); return; }
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
  titleMin: 5,
  titleMax: 150,
  descriptionMax: 2000,
  optionMin: 1,
  optionMax: 120,
  minOptions: 2,
  maxOptions: 10,
  commentMax: 5000,
  reportMin: 5,
  reportMax: 255,
  feedbackMin: 5,
  feedbackMax: 2000,
};

export const hasErrors = (errors) =>
  Boolean(errors) &&
  Object.values(errors).some((value) => {
    if (!value) return false;
    if (typeof value === 'object') return hasErrors(value);
    return true;
  });

const toTrimmedString = (value) =>
  typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();

export const isValidEmail = (value) =>
  EMAIL_PATTERN.test(toTrimmedString(value)) &&
  toTrimmedString(value).length <= LIMITS.emailMax;

export const validateEmail = (value) => {
  const email = toTrimmedString(value);
  if (!email) return 'Email address is required.';
  if (email.length > LIMITS.emailMax) {
    return `Email address must be at most ${LIMITS.emailMax} characters.`;
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address, for example you@example.com.';
  }
  return '';
};

export const validatePassword = (
  value,
  { minLength = LIMITS.passwordMin, maxLength = LIMITS.passwordMax } = {}
) => {
  const password = typeof value === 'string' ? value : '';
  if (!password) return 'Password is required.';
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  if (password.length > maxLength) {
    return `Password must be at most ${maxLength} characters.`;
  }
  return '';
};

export const validateName = (value) => {
  const name = toTrimmedString(value);
  if (!name) return 'Full name is required.';
  if (name.length < LIMITS.nameMin) {
    return `Full name must be at least ${LIMITS.nameMin} characters.`;
  }
  if (name.length > LIMITS.nameMax) {
    return `Full name must be at most ${LIMITS.nameMax} characters.`;
  }
  if (/^\d+$/.test(name)) return 'Full name cannot contain only numbers.';
  return '';
};

export const validateLogin = ({ email, password } = {}) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required.';
  return errors;
};

export const validateRegistration = ({
  name,
  email,
  password,
  confirmPassword,
} = {}) => {
  const errors = {};
  const nameError = validateName(name);
  if (nameError) errors.name = nameError;

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
};

const normalizeOptionText = (option) =>
  toTrimmedString(
    typeof option === 'string' ? option : option?.text ?? option?.optionText
  );

export const validateDecision = ({
  title,
  description,
  category,
  choiceType,
  deadline,
  options,
} = {}) => {
  const errors = {};

  const cleanTitle = toTrimmedString(title);
  if (!cleanTitle) {
    errors.title = 'Decision title is required.';
  } else if (cleanTitle.length < LIMITS.titleMin) {
    errors.title = `Decision title must be at least ${LIMITS.titleMin} characters.`;
  } else if (cleanTitle.length > LIMITS.titleMax) {
    errors.title = `Decision title must be at most ${LIMITS.titleMax} characters.`;
  }

  if (toTrimmedString(description).length > LIMITS.descriptionMax) {
    errors.description = `Description must be at most ${LIMITS.descriptionMax} characters.`;
  }

  if (!toTrimmedString(category)) {
    errors.category = 'Choose a category.';
  }

  if (choiceType !== 'SINGLE' && choiceType !== 'MULTIPLE') {
    errors.choiceType = 'Choose single or multiple choice.';
  }

  if (toTrimmedString(deadline)) {
    const deadlineDate = new Date(deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      errors.deadline = 'Enter a valid deadline date and time.';
    } else if (deadlineDate.getTime() <= Date.now()) {
      errors.deadline = 'The deadline must be in the future.';
    }
  }

  const optionRows = Array.isArray(options) ? options : [];
  const optionErrors = {};
  const seen = new Map();
  let nonEmptyOptions = 0;

  optionRows.forEach((option, index) => {
    const key = option?.id ?? index;
    const text = normalizeOptionText(option);

    // Blank rows are ignored (the UI starts with two reusable empty rows).
    if (!text) return;

    nonEmptyOptions += 1;

    if (text.length < LIMITS.optionMin) {
      optionErrors[key] = `Option must be at least ${LIMITS.optionMin} character.`;
      return;
    }

    if (text.length > LIMITS.optionMax) {
      optionErrors[key] = `Option must be at most ${LIMITS.optionMax} characters.`;
      return;
    }

    const normalized = text.toLowerCase();
    if (seen.has(normalized)) {
      optionErrors[key] = 'This option duplicates another option.';
    } else {
      seen.set(normalized, index);
    }
  });

  if (nonEmptyOptions < LIMITS.minOptions) {
    errors.options = `Provide at least ${LIMITS.minOptions} different options.`;
  } else if (nonEmptyOptions > LIMITS.maxOptions) {
    errors.options = `Provide at most ${LIMITS.maxOptions} options.`;
  }

  if (Object.keys(optionErrors).length > 0) {
    errors.optionErrors = optionErrors;
  }

  return errors;
};

export const validateVoteSelection = (
  selectedIds,
  { choiceType = 'SINGLE', availableOptionIds } = {}
) => {
  const selected = (Array.isArray(selectedIds) ? selectedIds : []).filter(
    (id) => id != null
  );

  if (selected.length === 0) return 'Select at least one option before voting.';
  if (choiceType !== 'MULTIPLE' && selected.length !== 1) {
    return 'Select exactly one option for this poll.';
  }

  if (Array.isArray(availableOptionIds)) {
    const available = new Set(availableOptionIds.map(String));
    const hasUnknown = selected.some((id) => !available.has(String(id)));
    if (hasUnknown) {
      return 'One of your selections is no longer available. Refresh and try again.';
    }
  }

  return '';
};

export const validateComment = (value, { max = LIMITS.commentMax } = {}) => {
  const content = toTrimmedString(value);
  if (!content) return 'Comment cannot be empty.';
  if (content.length > max) return `Comment must be at most ${max} characters.`;
  return '';
};

export const validateReportReason = (value) => {
  const reason = toTrimmedString(value);
  if (!reason) return 'Explain why you are reporting this content.';
  if (reason.length < LIMITS.reportMin) {
    return `Report reason must be at least ${LIMITS.reportMin} characters.`;
  }
  if (reason.length > LIMITS.reportMax) {
    return `Report reason must be at most ${LIMITS.reportMax} characters.`;
  }
  return '';
};

export const validateFeedback = ({ rating, message } = {}) => {
  const errors = {};
  const value = Number(rating);
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    errors.rating = 'Choose a rating from 1 to 5 stars.';
  }

  const text = toTrimmedString(message);
  if (!text) {
    errors.message = 'Please enter your feedback message.';
  } else if (text.length < LIMITS.feedbackMin) {
    errors.message = `Feedback must be at least ${LIMITS.feedbackMin} characters.`;
  } else if (text.length > LIMITS.feedbackMax) {
    errors.message = `Feedback must be at most ${LIMITS.feedbackMax} characters.`;
  }

  return errors;
};

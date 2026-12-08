import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import decisionService from '../services/decisionService';
import Navbar from '../components/Navbar';
import { FieldError, FormAlert } from '../components/FormFeedback';
import { hasErrors, LIMITS, validateDecision } from '../utils/validation';
import { getApiErrorMessage } from '../utils/errors';

const toLocalDateTimeInputValue = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const toDeadlinePayload = (deadline) => {
  if (!deadline) return null;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(deadline)
    ? `${deadline}:00`
    : deadline;
};

const CreateDecision = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Technology');
  const [choiceType, setChoiceType] = useState('SINGLE');
  const [deadline, setDeadline] = useState('');
  const [options, setOptions] = useState([
    { id: 1, text: '' },
    { id: 2, text: '' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [optionErrors, setOptionErrors] = useState({});

  const clearFieldError = (field) => {
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setError('');
  };

  const clearOptionError = (id) => {
    setOptionErrors((current) => ({ ...current, [id]: '' }));
    setError('');
  };

  // Option handlers
  const handleOptionChange = (id, value) => {
    setOptions((current) =>
      current.map((opt) => (opt.id === id ? { ...opt, text: value } : opt))
    );
    clearOptionError(id);
  };

  const addOption = () => {
    if (options.length >= LIMITS.maxOptions) return;
    setOptions((current) => [...current, { id: Date.now(), text: '' }]);
    setError('');
  };

  const removeOption = (id) => {
    if (options.length <= LIMITS.minOptions) return;
    setOptions((current) => current.filter((opt) => opt.id !== id));
    setOptionErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validation = validateDecision({
      title,
      description,
      category,
      choiceType,
      deadline,
      options,
    });
    const nextOptionErrors = validation.optionErrors || {};
    delete validation.optionErrors;

    if (hasErrors(validation) || hasErrors(nextOptionErrors)) {
      setFieldErrors(validation);
      setOptionErrors(nextOptionErrors);
      setError('Please fix the highlighted fields before publishing.');
      return;
    }

    const validOptions = options
      .map((opt) => ({ ...opt, text: opt.text.trim() }))
      .filter((opt) => opt.text !== '');

    setIsSubmitting(true);
    setError('');
    setFieldErrors({});
    setOptionErrors({});

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      visibility: 'PUBLIC',
      choiceType,
      deadline: toDeadlinePayload(deadline),
      options: validOptions.map((opt) => ({ optionText: opt.text })),
    };

    try {
      await decisionService.createDecision(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to save this decision. Please try again.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-page min-h-screen bg-[#0b0e14] text-gray-200">
      <Navbar />
      <main className="px-4 py-8 sm:px-6">
        <div className="max-w-2xl mx-auto p-6 sm:p-8 bg-[#13171e] border border-white/10 rounded-2xl shadow-2xl">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
              DecisionHub
            </p>
            <h2 className="text-2xl font-bold text-white">Create New Decision</h2>
          </div>

          <FormAlert type="error" message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="decision-title" className="block text-sm font-medium text-gray-300 mb-1.5">
                Title *
              </label>
              <input
                id="decision-title"
                type="text"
                maxLength={LIMITS.titleMax}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'decision-title-error' : undefined}
                className={`w-full px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                  fieldErrors.title ? 'border-red-700/70' : 'border-white/10'
                }`}
                placeholder="e.g., Which framework should we use for Milestone 2?"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                }}
              />
              <div className="mt-1 flex items-start justify-between gap-3">
                <FieldError id="decision-title-error" message={fieldErrors.title} />
                <span className="ml-auto shrink-0 text-[10px] text-gray-500">
                  {title.length}/{LIMITS.titleMax}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="decision-description" className="block text-sm font-medium text-gray-300 mb-1.5">
                Description
              </label>
              <textarea
                id="decision-description"
                maxLength={LIMITS.descriptionMax}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'decision-description-error' : undefined}
                className={`w-full px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                  fieldErrors.description ? 'border-red-700/70' : 'border-white/10'
                }`}
                rows="3"
                placeholder="Provide context or instructions for voters..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError('description');
                }}
              />
              <div className="mt-1 flex items-start justify-between gap-3">
                <FieldError id="decision-description-error" message={fieldErrors.description} />
                <span className="ml-auto shrink-0 text-[10px] text-gray-500">
                  {description.length}/{LIMITS.descriptionMax}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="decision-category" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Category
                </label>
                <select
                  id="decision-category"
                  aria-invalid={Boolean(fieldErrors.category)}
                  aria-describedby={fieldErrors.category ? 'decision-category-error' : undefined}
                  className={`w-full px-3 py-2.5 bg-[#0b0e14] text-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                    fieldErrors.category ? 'border-red-700/70' : 'border-white/10'
                  }`}
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    clearFieldError('category');
                  }}
                >
                  <option value="Career" className="bg-[#13171e]">Career</option>
                  <option value="Education" className="bg-[#13171e]">Education</option>
                  <option value="Technology" className="bg-[#13171e]">Technology</option>
                  <option value="Travel" className="bg-[#13171e]">Travel</option>
                  <option value="Finance" className="bg-[#13171e]">Finance</option>
                  <option value="Lifestyle" className="bg-[#13171e]">Lifestyle</option>
                </select>
                <FieldError id="decision-category-error" message={fieldErrors.category} />
              </div>

              <div>
                <label htmlFor="decision-deadline" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Deadline (Optional)
                </label>
                <input
                  id="decision-deadline"
                  type="datetime-local"
                  min={toLocalDateTimeInputValue()}
                  aria-invalid={Boolean(fieldErrors.deadline)}
                  aria-describedby={fieldErrors.deadline ? 'decision-deadline-error' : undefined}
                  className={`w-full px-3 py-2.5 bg-[#0b0e14] text-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                    fieldErrors.deadline ? 'border-red-700/70' : 'border-white/10'
                  }`}
                  value={deadline}
                  onChange={(e) => {
                    setDeadline(e.target.value);
                    clearFieldError('deadline');
                  }}
                />
                <FieldError id="decision-deadline-error" message={fieldErrors.deadline} />
              </div>

              <div>
                <label htmlFor="decision-choice-type" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Choice Type
                </label>
                <select
                  id="decision-choice-type"
                  aria-invalid={Boolean(fieldErrors.choiceType)}
                  aria-describedby={fieldErrors.choiceType ? 'decision-choice-type-error' : undefined}
                  className={`w-full px-3 py-2.5 bg-[#0b0e14] text-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                    fieldErrors.choiceType ? 'border-red-700/70' : 'border-white/10'
                  }`}
                  value={choiceType}
                  onChange={(e) => {
                    setChoiceType(e.target.value);
                    clearFieldError('choiceType');
                  }}
                >
                  <option value="SINGLE" className="bg-[#13171e]">Single choice</option>
                  <option value="MULTIPLE" className="bg-[#13171e]">Multiple choice</option>
                </select>
                <FieldError id="decision-choice-type-error" message={fieldErrors.choiceType} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Voting Options *
              </label>
              <div className="space-y-2">
                {options.map((option, index) => (
                  <div key={option.id}>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={LIMITS.optionMax}
                        aria-label={`Option ${index + 1}`}
                        aria-invalid={Boolean(optionErrors[option.id])}
                        aria-describedby={optionErrors[option.id] ? `option-${option.id}-error` : undefined}
                        className={`flex-1 px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60 ${
                          optionErrors[option.id] ? 'border-red-700/70' : 'border-white/10'
                        }`}
                        placeholder={`Option ${index + 1}`}
                        value={option.text}
                        onChange={(e) => handleOptionChange(option.id, e.target.value)}
                      />
                      {options.length > LIMITS.minOptions && (
                        <button
                          type="button"
                          onClick={() => removeOption(option.id)}
                          className="px-3 py-2 text-red-400 hover:bg-red-400/10 rounded-lg text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <FieldError id={`option-${option.id}-error`} message={optionErrors[option.id]} />
                  </div>
                ))}
              </div>
              <FieldError id="decision-options-error" message={fieldErrors.options} />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={addOption}
                  disabled={options.length >= LIMITS.maxOptions}
                  className="text-sm text-cyan-400 hover:text-cyan-300 hover:underline font-medium disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
                >
                  + Add Option
                </button>
                <span className="text-[10px] text-gray-500">
                  {options.length}/{LIMITS.maxOptions} option rows
                </span>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-amber-400 hover:bg-amber-300 text-[#0b0e14] font-bold py-3 px-4 rounded-lg transition duration-200 shadow-lg shadow-amber-400/20 disabled:opacity-50"
              >
                {isSubmitting ? 'Publishing...' : 'Publish Decision'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CreateDecision;


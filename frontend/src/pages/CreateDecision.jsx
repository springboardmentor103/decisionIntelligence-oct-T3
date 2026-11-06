import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import decisionService from '../services/decisionService';
const CreateDecision = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'General',
    deadline: '',
  });

  const [options, setOptions] = useState(['', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Handle text input changes
// Form Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    const cleanOptions = options.map((opt) => opt.trim()).filter(Boolean);
    if (!formData.title.trim()) {
      setError('Please enter a decision title.');
      return;
    }
    if (cleanOptions.length < 2) {
      setError('Please provide at least 2 distinct options.');
      return;
    }

    setLoading(true);

    try {
      // Backend DTO format (DecisionRequest.java)
      const decisionPayload = {
        title: formData.title.trim(),
        description: formData.description?.trim() || '',
        creatorId: 1, // Default test user ID until dynamic auth context is linked
        communityId: null, // Standalone decision
        categoryId: 1, // Default Technology/Career category
        visibility: 'PUBLIC',
        deadline: formData.deadline ? new Date(formData.deadline).toISOString().slice(0, 19) : null
      };

      // Call service: Step A (Decision create) + Step B (Options loop)
      const result = await decisionService.createDecisionWithOptions(decisionPayload, cleanOptions);
      console.log('Decision and Options created successfully:', result);

      // Redirect to Dashboard on success
      navigate('/dashboard');
    } catch (err) {
      console.error('Failed to create decision:', err);
      const serverMessage = err.response?.data?.message || err.message;
      setError(`Failed to save decision: ${serverMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f12] text-gray-200 font-sans p-6 md:p-12 flex justify-center items-center">
      <div className="w-full max-w-2xl bg-[#13171e] border border-gray-800/80 rounded-2xl p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-gray-800/60 mb-6">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Create New Decision</h2>
            <p className="text-xs text-gray-400 mt-1">Set up choices and get community / team consensus</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-400 hover:text-white text-sm transition"
          >
            ✕ Cancel
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Decision Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Decision Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Which tech stack for our next microservice?"
              className="w-full px-4 py-2.5 rounded-xl bg-gray-900/90 border border-gray-800 text-white text-sm focus:outline-none focus:border-amber-400 transition"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Description / Context
            </label>
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide background context to help voters decide..."
              className="w-full px-4 py-2.5 rounded-xl bg-gray-900/90 border border-gray-800 text-white text-sm focus:outline-none focus:border-amber-400 transition resize-none"
            />
          </div>

          {/* Category & Deadline Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Category
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/90 border border-gray-800 text-white text-sm focus:outline-none focus:border-amber-400 transition"
              >
                <option value="General">General</option>
                <option value="Tech & Architecture">Tech & Architecture</option>
                <option value="Product Strategy">Product Strategy</option>
                <option value="Team / Operations">Team / Operations</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                Deadline
              </label>
              <input
                type="date"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-gray-900/90 border border-gray-800 text-white text-sm focus:outline-none focus:border-amber-400 transition"
              />
            </div>
          </div>

          {/* Options / Choices */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Poll Options (Min: 2, Max: 6) *
              </label>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="text-amber-400 hover:text-amber-300 text-xs font-bold transition"
                >
                  + Add Option
                </button>
              )}
            </div>

            <div className="space-y-3">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-500 w-5 text-center">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 px-4 py-2 rounded-xl bg-gray-900/90 border border-gray-800 text-white text-sm focus:outline-none focus:border-amber-400 transition"
                    required
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="p-2 text-gray-500 hover:text-red-400 transition text-sm"
                      title="Remove Option"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-4 border-t border-gray-800/60 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold px-6 py-2 rounded-xl text-sm transition shadow-md shadow-amber-400/20 active:scale-95 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Publish Decision'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateDecision;
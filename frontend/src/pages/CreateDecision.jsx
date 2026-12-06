import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import decisionService from '../services/decisionService';
import Navbar from '../components/Navbar';

const CreateDecision = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Technology');
  const [choiceType, setChoiceType] = useState('SINGLE');
  const [deadline, setDeadline] = useState('');
  const [options, setOptions] = useState([
    { id: 1, text: '' },
    { id: 2, text: '' }
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Option handlers
  const handleOptionChange = (id, value) => {
    setOptions(options.map(opt => (opt.id === id ? { ...opt, text: value } : opt)));
  };

  const addOption = () => {
    setOptions([...options, { id: Date.now(), text: '' }]);
  };

  const removeOption = (id) => {
    if (options.length > 2) {
      setOptions(options.filter(opt => opt.id !== id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Validation
    if (!title.trim()) {
      setError('Please provide a decision title.');
      return;
    }

    const validOptions = options.filter(opt => opt.text.trim() !== '');
    if (validOptions.length < 2) {
      setError('Please provide at least 2 non-empty options.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      visibility: 'PUBLIC',
      choiceType,
      deadline: deadline ? `${deadline}:00` : null,
      options: validOptions.map((opt) => ({ optionText: opt.text.trim() })),
    };

    try {
      await decisionService.createDecision(payload);
      alert('Decision created successfully!');
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : null) ||
        err.message ||
        'Unable to save this decision. Please try again.'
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

      {error && (
        <div role="alert" className="mb-4 p-3 bg-red-950/40 border border-red-800/50 text-red-300 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Title *</label>
          <input
            type="text"
            maxLength={255}
            className="w-full px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
            placeholder="e.g., Which framework to use for Milestone 2?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
          <textarea
            className="w-full px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
            rows="3"
            placeholder="Provide context or instructions for voters..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Category</label>
            <select
              className="w-full px-3 py-2.5 bg-[#0b0e14] text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="Career" className="bg-[#13171e]">Career</option>
              <option value="Education" className="bg-[#13171e]">Education</option>
              <option value="Technology" className="bg-[#13171e]">Technology</option>
              <option value="Travel" className="bg-[#13171e]">Travel</option>
              <option value="Finance" className="bg-[#13171e]">Finance</option>
              <option value="Lifestyle" className="bg-[#13171e]">Lifestyle</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Deadline (Optional)</label>
            <input
              type="datetime-local"
              className="w-full px-3 py-2.5 bg-[#0b0e14] text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Choice Type</label>
            <select
              className="w-full px-3 py-2.5 bg-[#0b0e14] text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
              value={choiceType}
              onChange={(e) => setChoiceType(e.target.value)}
            >
              <option value="SINGLE" className="bg-[#13171e]">Single choice</option>
              <option value="MULTIPLE" className="bg-[#13171e]">Multiple choice</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Voting Options *</label>
          <div className="space-y-2">
            {options.map((option, index) => (
              <div key={option.id} className="flex items-center gap-2">
                <input
                  type="text"
                  className="flex-1 px-3 py-2.5 bg-[#0b0e14] text-white placeholder-gray-500 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-400/30 focus:border-cyan-400/60"
                  placeholder={`Option ${index + 1}`}
                  value={option.text}
                  onChange={(e) => handleOptionChange(option.id, e.target.value)}
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    className="px-3 py-2 text-red-400 hover:bg-red-400/10 rounded-lg text-sm"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addOption}
            className="mt-2 text-sm text-cyan-400 hover:text-cyan-300 hover:underline font-medium"
          >
            + Add Option
          </button>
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
import React, { useState } from 'react';

export default function CreateDecision() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career');
  const [isPublic, setIsPublic] = useState(true);

  // Dynamic Options state
  const [options, setOptions] = useState([
    { title: '', pros: [''], cons: [''] },
    { title: '', pros: [''], cons: [''] }
  ]);

  const handleOptionTitleChange = (index, value) => {
    const updatedOptions = [...options];
    updatedOptions[index].title = value;
    setOptions(updatedOptions);
  };

  const addOption = () => {
    setOptions([...options, { title: '', pros: [''], cons: [''] }]);
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    } else {
      alert('A decision needs at least 2 options to compare!');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title,
      description,
      category,
      isPublic,
      options
    };

    console.log('Decision Board Payload:', payload);
    alert('Decision Board Created Successfully!');
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-gray-100 py-10 px-4 flex justify-center">
      <div className="w-full max-w-3xl bg-[#131b26] border border-gray-800 rounded-2xl shadow-2xl p-8">
        
        {/* Header */}
        <div className="border-b border-gray-800 pb-5 mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-wide">
              Create New <span className="text-amber-400">Decision Board</span>
            </h2>
            <p className="text-sm text-gray-400 mt-1">
              Structure your dilemmas and gather insights from the community.
            </p>
          </div>
          <span className="px-3 py-1 bg-amber-400/10 text-amber-400 text-xs font-semibold rounded-full border border-amber-400/20">
            Milestone 2
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Decision Title <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g., MBA vs Job, iPhone vs Samsung"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-[#0d141e] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Description / Context
            </label>
            <textarea
              rows="3"
              placeholder="Briefly describe what you are trying to decide..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-[#0d141e] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition resize-none"
            />
          </div>

          {/* Category & Visibility Dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 bg-[#0d141e] border border-gray-700 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition"
              >
                <option value="Career">Career</option>
                <option value="Education">Education</option>
                <option value="Technology">Technology</option>
                <option value="Travel">Travel</option>
                <option value="Finance">Finance</option>
                <option value="Lifestyle">Lifestyle</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Visibility
              </label>
              <select
                value={isPublic ? 'public' : 'private'}
                onChange={(e) => setIsPublic(e.target.value === 'public')}
                className="w-full px-4 py-3 bg-[#0d141e] border border-gray-700 rounded-xl text-white focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition"
              >
                <option value="public">Public (Open for community voting)</option>
                <option value="private">Private (Invite only)</option>
              </select>
            </div>
          </div>

          {/* Options to Compare */}
          <div className="pt-4 border-t border-gray-800">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-base font-semibold text-white">Options to Compare</h3>
                <p className="text-xs text-gray-400">Add the choices you want people to evaluate</p>
              </div>
              <button
                type="button"
                onClick={addOption}
                className="text-xs bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold px-3.5 py-2 rounded-lg transition active:scale-95 shadow-sm"
              >
                + Add Option
              </button>
            </div>

            <div className="space-y-3">
              {options.map((option, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-[#0d141e] border border-gray-800 rounded-xl flex items-center gap-3 transition hover:border-gray-700"
                >
                  <span className="text-xs font-bold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-md">
                    Option {idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    placeholder={`e.g., Option ${String.fromCharCode(65 + idx)}`}
                    value={option.title}
                    onChange={(e) => handleOptionTitleChange(idx, e.target.value)}
                    className="flex-1 bg-transparent text-white text-sm outline-none placeholder-gray-600 focus:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    className="text-red-400 hover:text-red-300 text-xs font-semibold px-2.5 py-1 rounded border border-red-500/20 hover:bg-red-500/10 transition"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold text-sm tracking-wide rounded-xl shadow-lg transition active:scale-[0.99]"
            >
              Publish Decision Board
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { getAllTemplates } from '../../utils/templates.js';

export default function TemplatesTab() {
  const [customTemplates, setCustomTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    instructions: '',
    examples: ''
  });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    loadCustomTemplates();
  }, []);

  const loadCustomTemplates = async () => {
    const result = await chrome.storage.local.get('custom_templates');
    setCustomTemplates(result.custom_templates || []);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingId) {
      // Update existing
      const updated = customTemplates.map(t =>
        t.id === editingId ? { ...t, ...formData } : t
      );
      await chrome.storage.local.set({ custom_templates: updated });
    } else {
      // Create new
      const newTemplate = {
        id: Date.now().toString(),
        ...formData,
        createdAt: new Date().toISOString()
      };
      await chrome.storage.local.set({
        custom_templates: [...customTemplates, newTemplate]
      });
    }

    loadCustomTemplates();
    setShowForm(false);
    setFormData({ name: '', description: '', instructions: '', examples: '' });
    setEditingId(null);
  };

  const handleEdit = (template) => {
    setFormData({
      name: template.name,
      description: template.description,
      instructions: template.instructions,
      examples: template.examples || ''
    });
    setEditingId(template.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this template?')) return;

    const filtered = customTemplates.filter(t => t.id !== id);
    await chrome.storage.local.set({ custom_templates: filtered });
    loadCustomTemplates();
  };

  const defaultTemplates = getAllTemplates();

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-700">Templates</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary text-sm"
        >
          {showForm ? 'Cancel' : '+ New Template'}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card space-y-3">
          <h3 className="font-semibold text-sm">
            {editingId ? 'Edit Template' : 'Create Template'}
          </h3>

          <div>
            <label className="label">Name</label>
            <input
              type="text"
              className="input"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Description</label>
            <input
              type="text"
              className="input"
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Instructions for AI</label>
            <textarea
              className="input"
              rows="4"
              required
              placeholder="Describe how the AI should write proposals with this template..."
              value={formData.instructions}
              onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Example Successful Proposals (Optional)</label>
            <textarea
              className="input"
              rows="3"
              placeholder="Paste examples of successful proposals to help AI learn your style..."
              value={formData.examples}
              onChange={(e) => setFormData({ ...formData, examples: e.target.value })}
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            {editingId ? 'Update Template' : 'Create Template'}
          </button>
        </form>
      )}

      {/* Default Templates */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">Default Templates</h3>
        <div className="space-y-2">
          {defaultTemplates.map(template => (
            <div key={template.id} className="card">
              <h4 className="font-medium text-sm">{template.name}</h4>
              <p className="text-xs text-gray-600 mt-1">{template.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Templates */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Custom Templates ({customTemplates.length})
        </h3>

        {customTemplates.length === 0 ? (
          <div className="card text-center text-gray-500 text-sm">
            No custom templates yet. Create one above!
          </div>
        ) : (
          <div className="space-y-2">
            {customTemplates.map(template => (
              <div key={template.id} className="card">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-sm">{template.name}</h4>
                    <p className="text-xs text-gray-600 mt-1">{template.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(template)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <details className="text-xs">
                  <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                    View instructions
                  </summary>
                  <p className="mt-2 text-gray-700 whitespace-pre-wrap bg-gray-50 p-2 rounded">
                    {template.instructions}
                  </p>
                </details>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

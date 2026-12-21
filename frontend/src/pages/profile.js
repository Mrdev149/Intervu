import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../utils/api';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm]       = useState({ name: user?.name || '', preferredLanguage: user?.preferredLanguage || 'en-US', voiceEnabled: user?.voiceEnabled ?? true });
  const [saving, setSaving]   = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await userAPI.updateProfile(form);
      updateUser(res.data.user);
      toast.success('Profile updated');
    } catch {
      toast.error('Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Profile</h1>
        <p className="text-slate-400 mt-1">Manage your account settings.</p>
      </div>

      <div className="space-y-6">
        {/* Avatar */}
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-brand-700 flex items-center justify-center text-2xl font-bold text-white">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-white">{user?.name}</p>
            <p className="text-slate-400 text-sm">{user?.email}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs bg-brand-600/20 text-brand-400 px-2 py-0.5 rounded-md capitalize">{user?.role}</span>
              <span className="text-xs text-slate-500">{user?.totalInterviews || 0} interviews · {user?.averageScore || 0}% avg</span>
            </div>
          </div>
        </div>

        {/* Edit form */}
        <div className="bg-surface-card border border-surface-border rounded-2xl p-6 space-y-4">
          <h2 className="font-display font-semibold text-white">Settings</h2>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Display Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-surface border border-surface-border text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Preferred Language</label>
            <select value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
              className="w-full bg-surface border border-surface-border text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 transition-colors">
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="en-IN">English (India)</option>
            </select>
          </div>

          <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-surface-border">
            <div>
              <p className="text-sm font-medium text-slate-200">Voice Mode</p>
              <p className="text-xs text-slate-500">Enable text-to-speech for questions</p>
            </div>
            <button onClick={() => setForm({ ...form, voiceEnabled: !form.voiceEnabled })}
              className={`w-12 h-6 rounded-full transition-colors relative ${form.voiceEnabled ? 'bg-brand-600' : 'bg-surface-border'}`}>
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${form.voiceEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}


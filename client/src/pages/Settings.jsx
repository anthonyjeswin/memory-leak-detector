import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

import { User, Bell, Shield, Mail, Save, Check, Globe } from 'lucide-react';

const Settings = () => {

    const { user, updateUserData, updateUserPassword, deleteUserAccount } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const [profile, setProfile] = useState({
        displayName: user?.displayName || '',
        email: user?.email || '',
        company: user?.company || '',
        timezone: user?.timezone || 'UTC'
    });

    const [notifications, setNotifications] = useState({
        emailAlerts: user?.settings?.emailAlerts ?? true,
        pushNotifications: user?.settings?.pushNotifications ?? true,
        weeklyReport: user?.settings?.weeklyReport ?? true,
        criticalOnly: user?.settings?.criticalOnly ?? false
    });





    const handleSave = async () => {
        setLoading(true);
        setError(null);
        try {
            const updates = {
                displayName: profile.displayName,
                company: profile.company,
                timezone: profile.timezone,
                settings: {
                    ...notifications
                }
            };

            const result = await updateUserData(updates);
            if (!result.success) throw new Error(result.error);

            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'notifications', label: 'Notifications', icon: Bell },
        { id: 'security', label: 'Security', icon: Shield },
    ];

    return (
        <div className="animate-fade-in space-y-6">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Settings</h1>
                    <p className="text-slate-400 mt-1">Manage your account preferences</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-400">
                        <Shield className="w-5 h-5 flex-shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Tabs */}
                    <div className="lg:w-64 flex-shrink-0">
                        <nav className="glass-card p-2 lg:p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible sticky top-6">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all whitespace-nowrap group ${activeTab === tab.id
                                        ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-white border border-transparent'
                                        }`}
                                >
                                    <tab.icon className={`w-5 h-5 transition-colors ${activeTab === tab.id ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                                    <span>{tab.label}</span>
                                </button>
                            ))}
                        </nav>
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                        <div className="glass rounded-xl p-6 lg:p-8">
                            {/* Profile Tab */}
                            {activeTab === 'profile' && (
                                <div className="space-y-6 fade-in">
                                    <div className="flex items-center gap-4 pb-6 border-b border-slate-700">
                                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white">
                                            {profile.displayName?.charAt(0) || profile.email?.charAt(0) || 'U'}
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-semibold text-white">{profile.displayName || 'User'}</h3>
                                            <p className="text-slate-400">{profile.email}</p>
                                        </div>
                                    </div>

                                    <div className="grid gap-5">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Display Name</label>
                                            <div className="relative">
                                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                                <input
                                                    type="text"
                                                    value={profile.displayName}
                                                    onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                                                    className="w-full pl-12 bg-slate-900/50 border border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-slate-500 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 focus:bg-slate-900/80"
                                                    placeholder="Your name"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
                                            <div className="relative">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                                <input
                                                    type="email"
                                                    value={profile.email}
                                                    disabled
                                                    className="w-full pl-12 bg-slate-900/50 border border-slate-700/50 text-slate-400 rounded-xl px-4 py-2.5 outline-none cursor-not-allowed"
                                                />
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">Email cannot be changed</p>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Company (Optional)</label>
                                            <div className="relative">
                                                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 text-slate-400">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" /><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /><path d="M10 6h4" /><path d="M10 10h4" /><path d="M10 14h4" /><path d="M10 18h4" /></svg>
                                                </div>
                                                <input
                                                    type="text"
                                                    value={profile.company}
                                                    onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                                                    className="w-full pl-12 bg-slate-900/50 border border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition-all placeholder:text-slate-500 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 focus:bg-slate-900/80"
                                                    placeholder="Your company"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Timezone</label>
                                            <div className="relative">
                                                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                                                <select
                                                    value={profile.timezone}
                                                    onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                                                    className="w-full pl-12 pr-10 appearance-none cursor-pointer bg-slate-900/50 border border-slate-700 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition-all focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 focus:bg-slate-900/80"
                                                >
                                                    <option value="UTC">UTC (Coordinated Universal Time)</option>
                                                    <option value="America/New_York">Eastern Time (ET)</option>
                                                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                                                    <option value="Europe/London">London (GMT)</option>
                                                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                                                    <option value="Asia/Kolkata">India (IST)</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Notifications Tab */}
                            {activeTab === 'notifications' && (
                                <div className="space-y-6 fade-in">
                                    <div className="pb-4 border-b border-slate-700">
                                        <h3 className="text-lg font-semibold text-white">Notification Preferences</h3>
                                        <p className="text-slate-400 text-sm mt-1">Manage how you receive alerts and updates</p>
                                    </div>

                                    <div className="space-y-4">
                                        {[
                                            { key: 'emailAlerts', label: 'Email Alerts', desc: 'Receive alerts via email' },
                                            { key: 'pushNotifications', label: 'Push Notifications', desc: 'Browser push notifications for critical alerts' },
                                            { key: 'weeklyReport', label: 'Weekly Report', desc: 'Receive weekly performance summary' },
                                            { key: 'criticalOnly', label: 'Critical Alerts Only', desc: 'Only notify for high severity issues' },
                                        ].map(item => (
                                            <div key={item.key} className="flex items-center justify-between py-4 border-b border-slate-700/50 last:border-0">
                                                <div>
                                                    <p className="font-medium text-white">{item.label}</p>
                                                    <p className="text-sm text-slate-400">{item.desc}</p>
                                                </div>
                                                <button
                                                    onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key] })}
                                                    className={`relative w-14 h-8 rounded-full transition-colors ${notifications[item.key] ? 'bg-indigo-500' : 'bg-slate-700'}`}
                                                >
                                                    <span className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-transform shadow-md ${notifications[item.key] ? 'left-7' : 'left-1'}`}></span>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}



                            {/* Security Tab */}
                            {activeTab === 'security' && (
                                <div className="space-y-6 fade-in">
                                    <div className="pb-4 border-b border-slate-700">
                                        <h3 className="text-lg font-semibold text-white">Security Settings</h3>
                                        <p className="text-slate-400 text-sm mt-1">Manage your account security</p>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Change Password */}
                                        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700">
                                            <div className="flex items-center justify-between mb-4">
                                                <div>
                                                    <p className="font-medium text-white">Change Password</p>
                                                    <p className="text-sm text-slate-400">Update your account password</p>
                                                </div>
                                            </div>
                                            <form onSubmit={async (e) => {
                                                e.preventDefault();
                                                const formData = new FormData(e.target);
                                                const newPass = formData.get('newPassword');
                                                if (newPass) {
                                                    setLoading(true);
                                                    const res = await updateUserPassword(newPass);
                                                    setLoading(false);
                                                    if (res.success) {
                                                        setSaved(true);
                                                        setTimeout(() => setSaved(false), 2000);
                                                        e.target.reset();
                                                    } else {
                                                        setError(res.error);
                                                    }
                                                }
                                            }} className="flex gap-3">
                                                <input
                                                    type="password"
                                                    name="newPassword"
                                                    placeholder="New Password"
                                                    className="input-base flex-1"
                                                    minLength={6}
                                                />
                                                <button type="submit" disabled={loading} className="btn btn-secondary">
                                                    Update
                                                </button>
                                            </form>
                                        </div>

                                        {/* 2FA Placeholder */}
                                        <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 opacity-60 cursor-not-allowed">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-medium text-white">Two-Factor Authentication</p>
                                                    <p className="text-sm text-slate-400">Add an extra layer of security (Coming Soon)</p>
                                                </div>
                                                <button disabled className="btn btn-secondary">Enable</button>
                                            </div>
                                        </div>

                                        {/* Delete Account */}
                                        <div className="p-4 bg-red-500/10 rounded-xl border border-red-500/30">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-medium text-red-400">Delete Account</p>
                                                    <p className="text-sm text-slate-400">Permanently delete your account</p>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
                                                            deleteUserAccount();
                                                        }
                                                    }}
                                                    className="btn btn-danger"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Save Button */}
                            <div className="mt-8 pt-6 border-t border-slate-700 flex justify-end">
                                <button
                                    onClick={handleSave}
                                    className="btn btn-primary"
                                >
                                    {saved ? (
                                        <>
                                            <Check className="w-5 h-5" />
                                            Saved!
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-5 h-5" />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;

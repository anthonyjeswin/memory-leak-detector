import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { X, Folder, Globe, Plus, AlertCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const CreateProjectModal = ({ onClose }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim() || !url.trim()) {
            setError('Please fill in all fields');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await addDoc(collection(db, 'projects'), {
                name: name.trim(),
                url: url.trim(),
                userId: user.uid,
                apiKey: uuidv4(),
                status: 'active',
                createdAt: serverTimestamp(),
                lastMemory: 0,
                lastDomNodes: 0,
                alertCount: 0
            });
            onClose();
        } catch (err) {
            setError('Failed to create project');
            console.error(err);
        }
        setLoading(false);
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-content w-full max-w-md" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
                    <div>
                        <h2 className="text-xl font-bold text-white">New Project</h2>
                        <p className="text-sm text-slate-400 mt-1">Start monitoring a new application</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Project Name</label>
                        <div className="relative group">
                            <Folder className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors z-10" />
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder="My Web App"
                                className="input-base !pl-12 placeholder:text-slate-600"
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Website URL</label>
                        <div className="relative group">
                            <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors z-10" />
                            <input
                                type="url"
                                value={url}
                                onChange={e => setUrl(e.target.value)}
                                placeholder="https://example.com"
                                className="input-base !pl-12 placeholder:text-slate-600"
                            />
                        </div>
                    </div>

                    <div className="pt-2 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-ghost flex-1"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex-1"
                        >
                            {loading ? <div className="spinner w-5 h-5 border-2 border-white/30 border-t-white"></div> : <><Plus className="w-5 h-5" />Create Project</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateProjectModal;

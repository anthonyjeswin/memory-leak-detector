import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { setupAlertListener } from '../../services/notificationService';
import {
    LayoutDashboard,
    FolderKanban,
    FileBarChart,
    Settings,
    LogOut,
    Menu,
    X,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '../../lib/utils';

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [projects, setProjects] = useState([]);

    // Fetch projects for notification logic
    useEffect(() => {
        if (!user) return;

        const q = query(
            collection(db, 'projects'),
            where('userId', '==', user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const projectsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setProjects(projectsData);
        });

        return () => unsubscribe();
    }, [user]);

    // Setup global alert listener
    useEffect(() => {
        if (!user || projects.length === 0) return;

        const unsubscribe = setupAlertListener(user, projects);
        return () => unsubscribe();
    }, [user, projects]);

    // Close mobile menu on route change
    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error('Failed to log out', error);
        }
    };

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: FolderKanban, label: 'Projects', path: '/projects' },
        { icon: FileBarChart, label: 'Reports', path: '/reports' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800">
            {/* Logo Area */}
            <div className={cn(
                "flex items-center gap-3 p-6 border-b border-slate-800 transition-all",
                !isSidebarOpen && "justify-center p-4"
            )}>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                    <span className="text-white font-bold text-lg">P</span>
                </div>
                {isSidebarOpen && (
                    <span className="text-white font-bold text-lg tracking-tight leading-tight">
                        Proactive Performance System
                    </span>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <button
                            key={item.path}
                            onClick={() => navigate(item.path)}
                            className={cn(
                                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                                isActive
                                    ? "bg-indigo-500/10 text-indigo-400 font-medium"
                                    : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200",
                                !isSidebarOpen && "justify-center px-2"
                            )}
                        >
                            <item.icon className={cn(
                                "w-5 h-5 transition-colors",
                                isActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-400"
                            )} />

                            {isSidebarOpen && (
                                <span className="text-sm">{item.label}</span>
                            )}

                            {/* Active Indicator */}
                            {isActive && (
                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-500 rounded-r-full opacity-60" />
                            )}

                            {/* Tooltip for collapsed state */}
                            {!isSidebarOpen && (
                                <div className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 border border-slate-700">
                                    {item.label}
                                </div>
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* User Profile */}
            <div className="p-4 border-t border-slate-800">
                <div className={cn(
                    "bg-slate-800/50 rounded-xl p-3 flex items-center gap-3 transition-all border border-transparent hover:border-slate-700",
                    !isSidebarOpen && "justify-center p-2 bg-transparent hover:bg-slate-800/50"
                )}>
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shrink-0 text-white font-bold text-sm shadow-md">
                        {user?.email?.[0].toUpperCase() || 'U'}
                    </div>

                    {isSidebarOpen && (
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                                {user?.displayName || 'User'}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                                {user?.email}
                            </p>
                        </div>
                    )}

                    {isSidebarOpen && (
                        <button
                            onClick={handleLogout}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors ml-auto"
                            title="Sign out"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex bg-slate-950 min-h-screen">
            {/* Desktop Sidebar */}
            <aside className={cn(
                "hidden md:flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-300 ease-in-out fixed inset-y-0 left-0 z-40",
                isSidebarOpen ? "w-64" : "w-20"
            )}>
                <SidebarContent />

                {/* Toggle Button */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="absolute -right-3 top-9 w-6 h-6 bg-slate-800 border border-slate-700 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition-colors shadow-lg z-50 hover:bg-slate-700"
                >
                    {isSidebarOpen ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </button>
            </aside>

            {/* Mobile Header */}
            <div className="md:hidden fixed top-0 w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800 z-40 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        className="p-2 text-slate-400 hover:bg-slate-800 rounded-lg"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <span className="text-white font-bold text-lg">Proactive Performance System</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs ring-2 ring-slate-800">
                    {user?.email?.[0].toUpperCase() || 'U'}
                </div>
            </div>

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex">
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    <div className="relative w-[280px] bg-slate-900 shadow-2xl animate-slide-in">
                        <div className="absolute top-4 right-4 z-50">
                            <button
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-2 text-slate-400 hover:text-white bg-slate-800/50 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className={cn(
                "flex-1 transition-all duration-300 ease-in-out min-h-screen",
                isSidebarOpen ? "md:ml-64" : "md:ml-20",
                "pt-20 md:pt-0" // Mobile padding
            )}>
                <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in relative z-0">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default Layout;

import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Zap, BarChart3, ArrowRight, Github, Activity, Search, Box } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Landing = () => {
    const { user } = useAuth();

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-indigo-500/30 font-sans">
            {/* Background Glows */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
                <div className="absolute top-[20%] -right-[10%] w-[30%] h-[50%] bg-purple-600/10 blur-[120px] rounded-full" />
                <div className="absolute -bottom-[10%] left-[20%] w-[50%] h-[30%] bg-emerald-600/5 blur-[120px] rounded-full" />
            </div>

            {/* Header / Nav */}
            <nav className="fixed top-0 w-full z-50 bg-slate-950/50 backdrop-blur-xl border-b border-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                            <Zap className="w-6 h-6 text-white fill-white" />
                        </div>
                        <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                            Proactive Performance System
                        </span>
                    </div>

                    <div className="hidden md:flex items-center gap-8">
                        <a href="#features" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Features</a>
                        <a href="#how-it-works" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">How it works</a>
                    </div>

                    <div className="flex items-center gap-4">
                        {user ? (
                            <Link to="/dashboard" className="btn-primary py-2.5 px-6 text-sm">
                                Open Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">
                                    Sign In
                                </Link>
                                <Link to="/register" className="btn-primary py-2.5 px-6 text-sm">
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <main className="pt-40 pb-20 relative">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold mb-10 animate-fade-in shadow-xl shadow-indigo-500/5">
                        <Activity className="w-4 h-4" />
                        <span>Production-Grade Monitoring Enabled</span>
                    </div>

                    <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-8 bg-gradient-to-b from-white via-white to-slate-600 bg-clip-text text-transparent leading-[1.1]">
                        Eliminate Memory Leaks <br className="hidden md:block" />
                        In Your Web Apps.
                    </h1>

                    <p className="max-w-3xl mx-auto text-xl md:text-2xl text-slate-400 mb-12 leading-relaxed font-light">
                        The ultimate diagnostic engine for modern SPAs. Monitor, detect, and fix
                        leaks before they impact your users. Built for React, Vue, and Angular.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5 mb-24">
                        <Link to="/register" className="btn-primary py-5 px-10 text-xl w-full sm:w-auto flex items-center justify-center gap-3 group shadow-2xl shadow-indigo-600/20">
                            Start Free Trial
                            <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <a href="#" className="w-full sm:w-auto px-10 py-5 bg-slate-900/50 hover:bg-slate-800 border border-slate-800 text-slate-200 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 backdrop-blur-sm">
                            <Github className="w-6 h-6" />
                            View Documentation
                        </a>
                    </div>

                    {/* Dashboard Preview Overlay */}
                    <div className="relative mx-auto max-w-6xl mt-12 animate-float">
                        <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500 via-purple-600 to-emerald-500 rounded-[2rem] blur-2xl opacity-20"></div>
                        <div className="relative bg-slate-900 rounded-[2rem] border border-white/10 shadow-[0_0_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden aspect-[16/9] flex flex-col">
                            {/* Browser Bar */}
                            <div className="h-10 bg-slate-800/50 border-b border-white/5 flex items-center px-4 gap-2">
                                <div className="flex gap-1.5">
                                    <div className="w-3 h-3 rounded-full bg-red-500/20" />
                                    <div className="w-3 h-3 rounded-full bg-amber-500/20" />
                                    <div className="w-3 h-3 rounded-full bg-emerald-500/20" />
                                </div>
                                <div className="mx-auto w-1/2 h-5 bg-slate-950/50 rounded flex items-center px-3">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                                    <div className="text-[10px] text-slate-500 font-mono">memory-guard.io/dashboard</div>
                                </div>
                            </div>

                            {/* Content Placeholder */}
                            <div className="flex-1 p-8 grid grid-cols-12 gap-6 opacity-40">
                                <div className="col-span-3 space-y-4">
                                    <div className="h-32 bg-slate-800 rounded-2xl border border-white/5" />
                                    <div className="h-32 bg-slate-800 rounded-2xl border border-white/5" />
                                    <div className="h-32 bg-slate-800 rounded-2xl border border-white/5" />
                                </div>
                                <div className="col-span-9 space-y-6">
                                    <div className="h-16 bg-slate-800 rounded-2xl border border-white/5" />
                                    <div className="h-64 bg-slate-800 rounded-2xl border border-white/5 relative overflow-hidden">
                                        <div className="absolute inset-0 flex items-end p-6">
                                            <div className="flex-1 flex gap-2 h-full items-end">
                                                {[40, 60, 45, 70, 50, 85, 60, 95, 80].map((h, i) => (
                                                    <div key={i} className="flex-1 bg-indigo-500/20 rounded-t-lg" style={{ height: `${h}%` }} />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="h-32 bg-slate-800 rounded-2xl border border-white/5" />
                                </div>
                            </div>

                            {/* Center Icon */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="text-center">
                                    <div className="w-24 h-24 bg-slate-950 rounded-3xl flex items-center justify-center mb-6 shadow-2xl border border-white/5 mx-auto">
                                        <BarChart3 className="w-12 h-12 text-indigo-500" />
                                    </div>
                                    <span className="text-slate-400 font-medium text-lg tracking-wide uppercase px-6 py-2 bg-slate-950 rounded-full border border-white/5">
                                        Live Performance Telemetry
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Features Section */}
            <section id="features" className="py-32 bg-slate-950 relative overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-24">
                        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Designed for Reliability.</h2>
                        <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                            Powerful features that help you ship faster and with more confidence.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            {
                                icon: Zap,
                                title: "Zero Config Integration",
                                desc: "Paste our lightweight script into your index.html. No complicated setup, no overhead, just instant data.",
                                color: "emerald"
                            },
                            {
                                icon: Shield,
                                title: "Predictive AI Alerts",
                                desc: "Our heuristic engine detects memory growth patterns before they crash the browser, letting you fix leaks in development.",
                                color: "indigo"
                            },
                            {
                                icon: BarChart3,
                                title: "Visual Growth Traces",
                                desc: "See exactly which routes and components are responsible for unreleased memory using our detailed analytics dashboard.",
                                color: "purple"
                            }
                        ].map((feature, i) => (
                            <div key={i} className="group p-10 bg-slate-900/40 rounded-3xl border border-white/5 hover:bg-slate-900/60 transition-all hover:-translate-y-2">
                                <div className={`w-14 h-14 bg-${feature.color}-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform`}>
                                    <feature.icon className={`w-7 h-7 text-${feature.color}-500`} />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-4">{feature.title}</h3>
                                <p className="text-slate-400 leading-relaxed text-lg">{feature.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-32">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative p-12 md:p-20 bg-indigo-600 rounded-[3rem] overflow-hidden shadow-2xl shadow-indigo-600/40">
                        {/* Decorative background */}
                        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 blur-3xl -mr-20 -mt-20 rounded-full" />
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-slate-900/20 blur-2xl -ml-10 -mb-10 rounded-full" />

                        <div className="relative z-10 text-center">
                            <h2 className="text-4xl md:text-6xl font-black text-white mb-8">
                                Scale with confidence.
                            </h2>
                            <p className="text-xl md:text-2xl text-indigo-100 mb-12 max-w-2xl mx-auto font-medium">
                                Join hundreds of developers who use Proactive Performance System to monitor
                                their mission-critical applications.
                            </p>
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                                <Link to="/register" className="w-full sm:w-auto px-10 py-5 bg-white text-indigo-600 rounded-2xl font-black text-xl hover:scale-105 transition-all shadow-xl">
                                    Get Started for Free
                                </Link>
                                <button className="w-full sm:w-auto px-10 py-5 bg-indigo-700/50 text-white rounded-2xl font-bold text-xl hover:bg-indigo-700/70 border border-indigo-400/30 backdrop-blur-sm transition-all">
                                    Talk to Sales
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-20 border-t border-white/5 relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-12 mb-16">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                                <Zap className="w-5 h-5 text-white fill-white" />
                            </div>
                            <span className="text-xl font-bold text-white tracking-tight">Proactive Performance System</span>
                        </div>
                        <div className="flex items-center gap-10 text-sm font-medium text-slate-500">
                            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
                            <a href="#" className="hover:text-white transition-colors">Twitter (X)</a>
                            <a href="#" className="hover:text-white transition-colors">GitHub</a>
                        </div>
                    </div>
                    <div className="text-center text-slate-600 text-sm border-t border-white/5 pt-8">
                        &copy; 2026 Proactive Performance System Inc. All rights reserved. Built for professional performance.
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Landing;

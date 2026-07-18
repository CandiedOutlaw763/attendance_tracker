import React, { useState, useEffect, useMemo } from 'react';
import { Moon, Sun, Plus, Trash2, ChevronRight, ChevronLeft, Calendar, BookOpen, AlertCircle, RefreshCcw, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types & Constants ---
type Day = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
const DAYS: Day[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
type AppStep = 'timetable' | 'limits' | 'dashboard';

interface ClassSlot {
  id: string;
  startTime: string;
  endTime: string;
  subject: string;
}

interface DaySchedule {
  day: Day;
  hasClasses: boolean;
  slots: ClassSlot[];
}

const generateId = () => Math.random().toString(36).substring(2, 9);

const INITIAL_SCHEDULE: DaySchedule[] = DAYS.map(day => ({
  day,
  hasClasses: !['Saturday', 'Sunday'].includes(day),
  slots: []
}));

// --- Utilities ---
const formatTime = (time24: string) => {
  if (!time24) return '';
  const [hours, minutes] = time24.split(':');
  const h = parseInt(hours, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${minutes} ${ampm}`;
};

const getAttendanceStatus = (current: number, max: number) => {
  const ratio = max > 0 ? current / max : 1;
  if (ratio <= 0.6) return { label: 'On Track', color: 'bg-emerald-400 text-black dark:bg-emerald-500' };
  if (ratio <= 0.85) return { label: 'Warning', color: 'bg-yellow-400 text-black dark:bg-yellow-500' };
  return { label: 'Critical', color: 'bg-red-500 text-white dark:bg-red-600 underline' };
};

// --- Custom Hooks ---
function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue] as const;
}

// --- Main Application Component ---
export default function App() {
  const [step, setStep] = useLocalStorage<AppStep>('attendance-step', 'timetable');
  const [schedule, setSchedule] = useLocalStorage<DaySchedule[]>('attendance-schedule', INITIAL_SCHEDULE);
  const [limits, setLimits] = useLocalStorage<Record<string, number>>('attendance-limits', {});
  const [attendance, setAttendance] = useLocalStorage<Record<string, number>>('attendance-data', {});
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('attendance-theme', 'light');

  // Handle dark mode toggle
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Derived subjects from the timetable
  const subjects = useMemo(() => {
    return Array.from(new Set(
      schedule.flatMap(d => d.slots.map(s => s.subject.trim())).filter(Boolean)
    )).sort();
  }, [schedule]);

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
      setSchedule(INITIAL_SCHEDULE);
      setLimits({});
      setAttendance({});
      setStep('timetable');
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#FDFDFD] dark:bg-[#1A1A1A] text-[#1A1A1A] dark:text-[#FDFDFD] selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black">
      {/* Global Header */}
      <header className="sticky top-0 z-50 bg-[#FDFDFD] dark:bg-[#1A1A1A] border-b-4 border-black dark:border-white">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-4xl font-black tracking-tighter leading-none uppercase flex items-center gap-2">
              <Calendar size={32} strokeWidth={3} />
              TRACKER
            </h1>
            <span className="text-xs font-bold uppercase tracking-widest">Attendance Management</span>
          </div>
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={24} strokeWidth={3} /> : <Moon size={24} strokeWidth={3} />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {step === 'timetable' && (
            <motion.div
              key="timetable"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="mb-4">
                <h2 className="text-4xl font-black tracking-tighter uppercase mb-2">Build your Timetable</h2>
                <p className="font-bold text-lg opacity-80 uppercase tracking-wide">Define your weekly class schedule. You can mark days with no classes.</p>
              </div>

              <div className="space-y-8">
                {schedule.map(daySchedule => (
                  <div key={daySchedule.day} className="bg-white dark:bg-[#121212] border-4 border-black dark:border-white p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] flex flex-col lg:flex-row gap-6">
                    <div className="lg:w-48 flex items-center justify-between lg:block shrink-0">
                      <h3 className="text-2xl font-black uppercase tracking-tighter mb-4">{daySchedule.day}</h3>
                      <label className="flex items-center gap-3 cursor-pointer select-none">
                        <div className="relative inline-block w-12 align-middle select-none transition duration-200 ease-in">
                          <input
                            type="checkbox"
                            className="toggle-checkbox absolute block w-6 h-6 bg-white dark:bg-black border-4 border-black dark:border-white appearance-none cursor-pointer transition-transform duration-200 ease-in-out checked:translate-x-6 z-10"
                            checked={daySchedule.hasClasses}
                            onChange={(e) => {
                              setSchedule(prev => prev.map(d => d.day === daySchedule.day ? { ...d, hasClasses: e.target.checked } : d));
                            }}
                          />
                          <div className={`toggle-label block overflow-hidden h-6 border-4 border-black dark:border-white cursor-pointer transition-colors duration-200 ${daySchedule.hasClasses ? 'bg-emerald-400 dark:bg-emerald-500' : 'bg-slate-200 dark:bg-[#333]'}`}></div>
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest">
                          {daySchedule.hasClasses ? 'Classes' : 'No classes'}
                        </span>
                      </label>
                    </div>

                    {daySchedule.hasClasses ? (
                      <div className="flex-1 flex flex-nowrap gap-4 overflow-x-auto pb-4 pt-1 px-1">
                        {daySchedule.slots.map(slot => (
                          <div key={slot.id} className="shrink-0 w-[280px] bg-slate-50 dark:bg-[#222] p-4 border-2 border-black dark:border-white flex flex-col gap-4 relative group hover:bg-slate-100 dark:hover:bg-[#2A2A2A] transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)]">
                            <div className="flex items-center gap-2 justify-between">
                              <input
                                type="time"
                                value={slot.startTime}
                                onChange={(e) => {
                                  setSchedule(prev => prev.map(d => d.day === daySchedule.day ? { ...d, slots: d.slots.map(s => s.id === slot.id ? { ...s, startTime: e.target.value } : s) } : d));
                                }}
                                className="w-full bg-white dark:bg-[#111] border-2 border-black dark:border-white p-2 text-sm font-black outline-none focus:bg-yellow-200 dark:focus:bg-yellow-900"
                              />
                              <span className="font-black uppercase tracking-widest text-xs">TO</span>
                              <input
                                type="time"
                                value={slot.endTime}
                                onChange={(e) => {
                                  setSchedule(prev => prev.map(d => d.day === daySchedule.day ? { ...d, slots: d.slots.map(s => s.id === slot.id ? { ...s, endTime: e.target.value } : s) } : d));
                                }}
                                className="w-full bg-white dark:bg-[#111] border-2 border-black dark:border-white p-2 text-sm font-black outline-none focus:bg-yellow-200 dark:focus:bg-yellow-900"
                              />
                            </div>
                            <input
                              type="text"
                              placeholder="SUBJECT (E.G. MATH 101)"
                              value={slot.subject}
                              onChange={(e) => {
                                setSchedule(prev => prev.map(d => d.day === daySchedule.day ? { ...d, slots: d.slots.map(s => s.id === slot.id ? { ...s, subject: e.target.value.toUpperCase() } : s) } : d));
                              }}
                              className="w-full bg-white dark:bg-[#111] border-2 border-black dark:border-white p-3 font-black uppercase outline-none focus:bg-yellow-200 dark:focus:bg-yellow-900 placeholder-slate-400"
                            />
                            <button
                              onClick={() => {
                                setSchedule(prev => prev.map(d => d.day === daySchedule.day ? { ...d, slots: d.slots.filter(s => s.id !== slot.id) } : d));
                              }}
                              className="absolute -top-3 -right-3 p-2 bg-red-500 text-white border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600 hover:-translate-y-1"
                              aria-label="Remove slot"
                            >
                              <Trash2 size={16} strokeWidth={3} />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            setSchedule(prev => prev.map(d => d.day === daySchedule.day ? {
                              ...d, slots: [...d.slots, { id: generateId(), startTime: '09:00', endTime: '10:00', subject: '' }]
                            } : d));
                          }}
                          className="shrink-0 w-[200px] border-4 border-dashed border-black dark:border-white flex flex-col items-center justify-center font-black uppercase hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all h-full min-h-[140px] gap-2"
                        >
                          <Plus size={32} strokeWidth={3} />
                          <span>Add Slot</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-center border-4 border-dashed border-black dark:border-white min-h-[140px] font-black uppercase tracking-widest opacity-50 bg-slate-100 dark:bg-[#222]">
                        No classes scheduled for {daySchedule.day}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-8">
                <button
                  onClick={() => {
                    if (subjects.length === 0) {
                      alert('Please add at least one subject to your timetable before proceeding.');
                      return;
                    }
                    setStep('limits');
                  }}
                  className="flex items-center gap-2 bg-emerald-400 dark:bg-emerald-500 text-black border-4 border-black dark:border-white px-8 py-4 font-black uppercase tracking-widest shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition-all"
                >
                  Continue
                  <ChevronRight size={24} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          )}

          {step === 'limits' && (
            <motion.div
              key="limits"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <div className="text-center mb-10">
                <div className="inline-flex items-center justify-center p-4 border-4 border-black dark:border-white bg-yellow-400 text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] mb-6">
                  <AlertCircle size={40} strokeWidth={3} />
                </div>
                <h2 className="text-4xl font-black tracking-tighter uppercase mb-4">Set Attendance Limits</h2>
                <p className="font-bold text-lg opacity-80 uppercase tracking-wide">Enter the maximum number of absences allowed for each subject this semester.</p>
              </div>

              <div className="bg-white dark:bg-[#121212] border-4 border-black dark:border-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] p-4 flex flex-col gap-4">
                {subjects.map((sub, index) => (
                  <div key={sub} className="flex items-center justify-between p-4 border-4 border-black dark:border-white bg-slate-50 dark:bg-[#222]">
                    <div className="flex items-center gap-4">
                      <BookOpen className="text-black dark:text-white opacity-60" size={24} strokeWidth={3} />
                      <span className="font-black text-xl uppercase tracking-tighter">{sub}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="text-xs font-black uppercase tracking-widest hidden sm:block">Max Absences:</label>
                      <input
                        type="number"
                        min="0"
                        value={limits[sub] ?? 10}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setLimits(prev => ({ ...prev, [sub]: isNaN(val) ? 0 : val }));
                        }}
                        className="w-24 text-center bg-white dark:bg-[#111] border-2 border-black dark:border-white p-3 outline-none focus:bg-yellow-200 dark:focus:bg-yellow-900 font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between pt-8 gap-4">
                <button
                  onClick={() => setStep('timetable')}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 text-black dark:text-white border-4 border-black dark:border-white px-8 py-4 font-black uppercase tracking-widest hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
                >
                  <ChevronLeft size={24} strokeWidth={3} />
                  Back
                </button>
                <button
                  onClick={() => {
                    const newLimits = { ...limits };
                    subjects.forEach(sub => {
                      if (newLimits[sub] === undefined) newLimits[sub] = 10;
                    });
                    setLimits(newLimits);
                    setStep('dashboard');
                  }}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-400 dark:bg-emerald-500 text-black border-4 border-black dark:border-white px-8 py-4 font-black uppercase tracking-widest shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] transition-all"
                >
                  Go to Dashboard
                  <ChevronRight size={24} strokeWidth={3} />
                </button>
              </div>
            </motion.div>
          )}

          {step === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid lg:grid-cols-3 gap-8"
            >
              {/* Left Column: Today's Schedule */}
              <div className="lg:col-span-1 space-y-8">
                <div className="bg-white dark:bg-[#121212] border-4 border-black dark:border-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] overflow-hidden">
                  <div className="p-6 border-b-4 border-black dark:border-white bg-slate-50 dark:bg-[#1A1A1A]">
                    <h3 className="font-black text-2xl uppercase tracking-tighter flex items-center gap-3">
                      <Calendar size={28} strokeWidth={3} />
                      TODAY'S CLASSES
                    </h3>
                    <p className="font-bold text-xs uppercase tracking-widest mt-2 opacity-70">
                      {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                  
                  <div className="p-6 space-y-4">
                    {(() => {
                      const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()] as Day;
                      const todaySchedule = schedule.find(d => d.day === todayName);

                      if (!todaySchedule || !todaySchedule.hasClasses || todaySchedule.slots.length === 0) {
                        return (
                          <div className="text-center py-12 border-4 border-dashed border-black dark:border-white bg-slate-50 dark:bg-[#222]">
                            <span className="text-4xl block mb-4">🎉</span>
                            <p className="font-black uppercase tracking-widest">No classes today!</p>
                          </div>
                        );
                      }

                      const sortedSlots = [...todaySchedule.slots].sort((a, b) => a.startTime.localeCompare(b.startTime));

                      return sortedSlots.map(slot => (
                        <div key={slot.id} className="flex flex-col gap-2 p-4 bg-emerald-100 dark:bg-emerald-950 text-black dark:text-emerald-50 border-4 border-black dark:border-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)]">
                          <h4 className="font-black text-xl uppercase tracking-tighter">{slot.subject}</h4>
                          <p className="font-bold text-xs uppercase tracking-widest opacity-80">
                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                          </p>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                <div className="bg-yellow-400 dark:bg-yellow-500 text-black border-4 border-black dark:border-white p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)]">
                  <h4 className="font-black text-xl uppercase tracking-tighter mb-2">NEED TO ADJUST?</h4>
                  <p className="font-bold text-sm mb-6 opacity-90 uppercase">Update your timetable or limits.</p>
                  <button
                    onClick={() => setStep('timetable')}
                    className="w-full py-4 bg-white dark:bg-black text-black dark:text-white border-4 border-black dark:border-white font-black uppercase tracking-widest hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
                  >
                    Edit Timetable
                  </button>
                </div>
              </div>

              {/* Right Column: Attendance Overview */}
              <div className="lg:col-span-2 space-y-8">
                <div className="bg-white dark:bg-[#121212] border-4 border-black dark:border-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] overflow-hidden">
                  <div className="p-6 border-b-4 border-black dark:border-white flex items-center justify-between bg-slate-50 dark:bg-[#1A1A1A]">
                    <div>
                      <h3 className="font-black text-2xl uppercase tracking-tighter flex items-center gap-3">
                        <UserCheck size={28} strokeWidth={3} />
                        ATTENDANCE HUD
                      </h3>
                      <p className="font-bold text-xs uppercase tracking-widest mt-2 opacity-70">Track your absences against limits.</p>
                    </div>
                  </div>
                  
                  <div className="p-6 grid sm:grid-cols-2 gap-6 bg-slate-100 dark:bg-[#111]">
                    {subjects.map(sub => {
                      const max = limits[sub] ?? 10;
                      const current = attendance[sub] || 0;
                      const status = getAttendanceStatus(current, max);
                      
                      return (
                        <div key={sub} className="p-5 bg-white dark:bg-[#222] border-4 border-black dark:border-white shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] dark:shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] flex flex-col gap-4">
                          <p className="text-xs font-black uppercase tracking-widest opacity-60 mb-1 line-clamp-1">{sub}</p>
                          <div className="flex items-end justify-between">
                            <span className="text-4xl font-black tracking-tighter">{current.toString().padStart(2, '0')} / {max.toString().padStart(2, '0')}</span>
                            <span className={`px-2 py-1 border-2 border-black dark:border-white text-[10px] font-black uppercase tracking-widest ${status.color}`}>
                              {status.label}
                            </span>
                          </div>
                          <div className="mt-2 flex gap-2 h-12">
                            <button
                              onClick={() => setAttendance(prev => ({ ...prev, [sub]: Math.max(0, (prev[sub] || 0) - 1) }))}
                              disabled={current === 0}
                              className="flex-1 border-4 border-black dark:border-white font-black text-2xl bg-white dark:bg-[#111] hover:bg-emerald-400 dark:hover:bg-emerald-500 hover:text-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                              aria-label="Decrease absence"
                            >
                              -
                            </button>
                            <button
                              onClick={() => setAttendance(prev => ({ ...prev, [sub]: (prev[sub] || 0) + 1 }))}
                              className="flex-1 border-4 border-black dark:border-white font-black text-2xl bg-white dark:bg-[#111] hover:bg-red-500 dark:hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center"
                              aria-label="Increase absence"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {/* Footer */}
      <footer className="p-6 border-t-4 border-black dark:border-white bg-white dark:bg-[#1A1A1A] flex justify-between items-center text-[10px] font-black uppercase tracking-widest mt-auto">
        <div>Local session active • No account required</div>
        <div className="flex gap-6">
          <button onClick={handleReset} className="underline decoration-2 underline-offset-4 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black p-1 transition-colors">
            CLEAR LOCAL DATA
          </button>
        </div>
      </footer>
    </div>
  );
}

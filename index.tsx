import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Smile,
  Frown,
  Meh,
  Plus,
  Check,
  Trash2,
  TrendingUp,
  Calendar,
  Target,
  Settings,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Award,
  Flame,
  BarChart3,
  Home,
  X,
  Edit3,
  Save,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from 'recharts';

// Types
interface MoodEntry {
  id: string;
  date: string;
  mood: number; // 1-5 scale: 1=very bad, 5=very good
  note: string;
  activities: string[];
  timestamp: number;
}

interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  createdAt: number;
  completedDates: string[];
}

interface Goal {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  deadline: string;
  createdAt: number;
}

interface AppData {
  moods: MoodEntry[];
  habits: Habit[];
  goals: Goal[];
  settings: {
    darkMode: boolean;
    reminderTime: string;
    userName: string;
  };
}

// Utility functions
const generateId = () => Math.random().toString(36).substring(2, 15);

const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

const getDateString = (daysAgo: number = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return formatDate(date);
};

const formatDisplayDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

const getMoodEmoji = (mood: number): string => {
  const emojis = ['😢', '😔', '😐', '🙂', '😄'];
  return emojis[mood - 1] || '😐';
};

const getMoodLabel = (mood: number): string => {
  const labels = ['Very Bad', 'Bad', 'Okay', 'Good', 'Great'];
  return labels[mood - 1] || 'Unknown';
};

const getMoodColor = (mood: number): string => {
  const colors = ['#FF3B30', '#FF6B5B', '#007AFF', '#8BC34A', '#FFCC00'];
  return colors[mood - 1] || '#007AFF';
};

// Calculate streak for a habit
const calculateStreak = (completedDates: string[]): number => {
  if (completedDates.length === 0) return 0;

  const sortedDates = [...completedDates].sort().reverse();
  const today = getDateString();
  const yesterday = getDateString(1);

  // Check if habit was done today or yesterday
  if (sortedDates[0] !== today && sortedDates[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currDate = new Date(sortedDates[i]);
    const diffDays = Math.floor(
      (prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
};

// Local Storage
const STORAGE_KEY = 'life-tracker-data';

const getStoredData = (): AppData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Error loading data:', e);
  }
  return {
    moods: [],
    habits: [],
    goals: [],
    settings: {
      darkMode: false,
      reminderTime: '20:00',
      userName: '',
    },
  };
};

const saveData = (data: AppData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving data:', e);
  }
};

// Activity suggestions
const ACTIVITY_SUGGESTIONS = [
  'Exercise',
  'Meditation',
  'Reading',
  'Work',
  'Family',
  'Friends',
  'Nature',
  'Music',
  'Gaming',
  'Cooking',
  'Shopping',
  'Sleep',
  'Travel',
  'Learning',
  'Creative',
];

// Habit icons/colors
const HABIT_OPTIONS = [
  { icon: '💪', name: 'Exercise', color: '#FF6B5B' },
  { icon: '📖', name: 'Reading', color: '#007AFF' },
  { icon: '🧘', name: 'Meditation', color: '#8BC34A' },
  { icon: '💧', name: 'Hydration', color: '#00BCD4' },
  { icon: '😴', name: 'Sleep 8hrs', color: '#9C27B0' },
  { icon: '🥗', name: 'Healthy Eating', color: '#4CAF50' },
  { icon: '📝', name: 'Journaling', color: '#FF9800' },
  { icon: '🚶', name: 'Walking', color: '#795548' },
  { icon: '📵', name: 'No Phone', color: '#607D8B' },
  { icon: '🎯', name: 'Focus Time', color: '#E91E63' },
];

// Components

// Navigation Tab Component
const TabBar: React.FC<{
  activeTab: string;
  setActiveTab: (tab: string) => void;
}> = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'mood', icon: Smile, label: 'Mood' },
    { id: 'habits', icon: Target, label: 'Habits' },
    { id: 'stats', icon: BarChart3, label: 'Stats' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 pb-safe z-50">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-all ${
                isActive
                  ? 'text-neutral bg-neutral/10'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-xs mt-1 font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

// Mood Slider Component
const MoodSlider: React.FC<{
  value: number;
  onChange: (value: number) => void;
}> = ({ value, onChange }) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-2">
        {[1, 2, 3, 4, 5].map((mood) => (
          <button
            key={mood}
            onClick={() => onChange(mood)}
            className={`text-3xl transition-all transform ${
              value === mood ? 'scale-125' : 'scale-100 opacity-50'
            }`}
          >
            {getMoodEmoji(mood)}
          </button>
        ))}
      </div>
      <input
        type="range"
        min="1"
        max="5"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-neutral"
      />
      <p className="text-center font-medium" style={{ color: getMoodColor(value) }}>
        {getMoodLabel(value)}
      </p>
    </div>
  );
};

// Activity Tags Component
const ActivityTags: React.FC<{
  selected: string[];
  onToggle: (activity: string) => void;
}> = ({ selected, onToggle }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {ACTIVITY_SUGGESTIONS.map((activity) => (
        <button
          key={activity}
          onClick={() => onToggle(activity)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            selected.includes(activity)
              ? 'bg-neutral text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
          }`}
        >
          {activity}
        </button>
      ))}
    </div>
  );
};

// Home Screen Component
const HomeScreen: React.FC<{
  data: AppData;
  setActiveTab: (tab: string) => void;
  onToggleHabit: (habitId: string) => void;
}> = ({ data, setActiveTab, onToggleHabit }) => {
  const today = getDateString();
  const todayMood = data.moods.find((m) => m.date === today);

  // Calculate stats
  const weekMoods = data.moods.filter((m) => {
    const moodDate = new Date(m.date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return moodDate >= weekAgo;
  });

  const avgMood =
    weekMoods.length > 0
      ? (weekMoods.reduce((acc, m) => acc + m.mood, 0) / weekMoods.length).toFixed(1)
      : '--';

  const todayHabitsCompleted = data.habits.filter((h) =>
    h.completedDates.includes(today)
  ).length;

  const totalStreaks = data.habits.reduce(
    (acc, h) => acc + calculateStreak(h.completedDates),
    0
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-text dark:text-white">
          {greeting}
          {data.settings.userName ? `, ${data.settings.userName}` : ''}! 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* Today's Mood Card */}
      <div
        onClick={() => setActiveTab('mood')}
        className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              Today's Mood
            </p>
            {todayMood ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-3xl">{getMoodEmoji(todayMood.mood)}</span>
                <span
                  className="text-lg font-semibold"
                  style={{ color: getMoodColor(todayMood.mood) }}
                >
                  {getMoodLabel(todayMood.mood)}
                </span>
              </div>
            ) : (
              <p className="text-lg font-semibold text-gray-400 mt-1">
                Not logged yet
              </p>
            )}
          </div>
          <div className="bg-neutral/10 p-3 rounded-xl">
            <Smile className="text-neutral" size={28} />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-neutral">{avgMood}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Week Avg
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-joy">
            {todayHabitsCompleted}/{data.habits.length}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Habits Done
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center shadow-sm">
          <p className="text-2xl font-bold text-dread">{totalStreaks}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Total Streaks
          </p>
        </div>
      </div>

      {/* Today's Habits */}
      {data.habits.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg text-text dark:text-white">
              Today's Habits
            </h2>
            <button
              onClick={() => setActiveTab('habits')}
              className="text-neutral text-sm font-medium"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {data.habits.slice(0, 4).map((habit) => {
              const isCompleted = habit.completedDates.includes(today);
              const streak = calculateStreak(habit.completedDates);
              return (
                <div
                  key={habit.id}
                  onClick={() => onToggleHabit(habit.id)}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${
                        isCompleted ? 'bg-green-100' : 'bg-gray-200 dark:bg-gray-600'
                      }`}
                    >
                      {isCompleted ? '✓' : habit.icon}
                    </div>
                    <div>
                      <p
                        className={`font-medium ${
                          isCompleted
                            ? 'text-green-600 line-through'
                            : 'text-text dark:text-white'
                        }`}
                      >
                        {habit.name}
                      </p>
                      {streak > 0 && (
                        <p className="text-xs text-orange-500 flex items-center gap-1">
                          <Flame size={12} /> {streak} day streak
                        </p>
                      )}
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-green-500 border-green-500'
                        : 'border-gray-300 dark:border-gray-500'
                    }`}
                  >
                    {isCompleted && <Check size={14} className="text-white" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setActiveTab('mood')}
          className="bg-gradient-to-br from-neutral to-neutralDark text-white rounded-xl p-4 text-left shadow-sm hover:shadow-md transition-shadow"
        >
          <Smile size={24} className="mb-2" />
          <p className="font-semibold">Log Mood</p>
          <p className="text-xs opacity-80 mt-1">Track how you feel</p>
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className="bg-gradient-to-br from-joy to-orange-400 text-white rounded-xl p-4 text-left shadow-sm hover:shadow-md transition-shadow"
        >
          <TrendingUp size={24} className="mb-2" />
          <p className="font-semibold">View Stats</p>
          <p className="text-xs opacity-80 mt-1">See your progress</p>
        </button>
      </div>
    </div>
  );
};

// Mood Screen Component
const MoodScreen: React.FC<{
  data: AppData;
  onSaveMood: (mood: Omit<MoodEntry, 'id' | 'timestamp'>) => void;
}> = ({ data, onSaveMood }) => {
  const today = getDateString();
  const existingMood = data.moods.find((m) => m.date === today);

  const [mood, setMood] = useState(existingMood?.mood || 3);
  const [note, setNote] = useState(existingMood?.note || '');
  const [activities, setActivities] = useState<string[]>(
    existingMood?.activities || []
  );
  const [saved, setSaved] = useState(false);

  const toggleActivity = (activity: string) => {
    setActivities((prev) =>
      prev.includes(activity)
        ? prev.filter((a) => a !== activity)
        : [...prev, activity]
    );
  };

  const handleSave = () => {
    onSaveMood({ date: today, mood, note, activities });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Recent moods
  const recentMoods = data.moods
    .filter((m) => m.date !== today)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-text dark:text-white">
          How are you feeling?
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          {formatDisplayDate(today)}
        </p>
      </div>

      {/* Mood Selection */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <MoodSlider value={mood} onChange={setMood} />
      </div>

      {/* Activities */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-3">
          What have you been up to?
        </h2>
        <ActivityTags selected={activities} onToggle={toggleActivity} />
      </div>

      {/* Notes */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-3">
          Add a note (optional)
        </h2>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How was your day? What made you feel this way?"
          className="w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-700 text-text dark:text-white placeholder-gray-400 resize-none h-24 focus:outline-none focus:ring-2 focus:ring-neutral"
        />
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className={`w-full py-4 rounded-xl font-semibold text-white transition-all ${
          saved ? 'bg-green-500' : 'bg-neutral hover:bg-neutralDark'
        }`}
      >
        {saved ? '✓ Saved!' : existingMood ? 'Update Entry' : 'Save Entry'}
      </button>

      {/* Recent Entries */}
      {recentMoods.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-text dark:text-white mb-3">
            Recent Entries
          </h2>
          <div className="space-y-3">
            {recentMoods.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"
              >
                <span className="text-2xl">{getMoodEmoji(entry.mood)}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-text dark:text-white">
                    {formatDisplayDate(entry.date)}
                  </p>
                  {entry.note && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {entry.note}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Habits Screen Component
const HabitsScreen: React.FC<{
  data: AppData;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates'>) => void;
  onDeleteHabit: (habitId: string) => void;
}> = ({ data, onToggleHabit, onAddHabit, onDeleteHabit }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const today = getDateString();

  const handleAddPreset = (preset: (typeof HABIT_OPTIONS)[0]) => {
    onAddHabit({
      name: preset.name,
      icon: preset.icon,
      color: preset.color,
    });
    setShowAddModal(false);
  };

  const handleAddCustom = () => {
    if (customName.trim()) {
      onAddHabit({
        name: customName.trim(),
        icon: '⭐',
        color: '#007AFF',
      });
      setCustomName('');
      setShowAddModal(false);
    }
  };

  // Week view dates
  const weekDates = Array.from({ length: 7 }, (_, i) => getDateString(6 - i));

  return (
    <div className="space-y-6">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text dark:text-white">Habits</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Build consistent routines
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-neutral text-white p-3 rounded-xl hover:bg-neutralDark transition-colors"
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Habits List */}
      {data.habits.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center shadow-sm">
          <Target size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="font-semibold text-text dark:text-white mb-2">
            No habits yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            Start building positive habits to track your progress
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-neutral text-white px-6 py-2 rounded-xl font-medium"
          >
            Add Your First Habit
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {data.habits.map((habit) => {
            const isCompletedToday = habit.completedDates.includes(today);
            const streak = calculateStreak(habit.completedDates);

            return (
              <div
                key={habit.id}
                className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
                      style={{ backgroundColor: `${habit.color}20` }}
                    >
                      {habit.icon}
                    </div>
                    <div>
                      <p className="font-semibold text-text dark:text-white">
                        {habit.name}
                      </p>
                      {streak > 0 && (
                        <p className="text-sm text-orange-500 flex items-center gap-1">
                          <Flame size={14} /> {streak} day streak
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onToggleHabit(habit.id)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isCompletedToday
                          ? 'bg-green-500'
                          : 'bg-gray-100 dark:bg-gray-700'
                      }`}
                    >
                      {isCompletedToday ? (
                        <Check size={20} className="text-white" />
                      ) : (
                        <Plus size={20} className="text-gray-400" />
                      )}
                    </button>
                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <Trash2
                        size={18}
                        className="text-gray-400 hover:text-red-500"
                      />
                    </button>
                  </div>
                </div>

                {/* Week Progress */}
                <div className="flex justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                  {weekDates.map((date) => {
                    const isCompleted = habit.completedDates.includes(date);
                    const isToday = date === today;
                    const dayName = new Date(date).toLocaleDateString('en-US', {
                      weekday: 'short',
                    });

                    return (
                      <div key={date} className="flex flex-col items-center">
                        <span className="text-xs text-gray-400 mb-1">
                          {dayName.charAt(0)}
                        </span>
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                            isCompleted
                              ? 'bg-green-500 text-white'
                              : isToday
                              ? 'border-2 border-neutral text-neutral'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                          }`}
                        >
                          {isCompleted ? '✓' : new Date(date).getDate()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Habit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold text-text dark:text-white">
                Add Habit
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={20} className="text-gray-400" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* Presets */}
              <div>
                <h3 className="font-medium text-text dark:text-white mb-3">
                  Suggestions
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {HABIT_OPTIONS.filter(
                    (opt) => !data.habits.some((h) => h.name === opt.name)
                  ).map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => handleAddPreset(preset)}
                      className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                    >
                      <span className="text-xl">{preset.icon}</span>
                      <span className="text-sm font-medium text-text dark:text-white">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom */}
              <div>
                <h3 className="font-medium text-text dark:text-white mb-3">
                  Custom Habit
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Enter habit name"
                    className="flex-1 p-3 rounded-xl bg-gray-50 dark:bg-gray-700 text-text dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-neutral"
                  />
                  <button
                    onClick={handleAddCustom}
                    disabled={!customName.trim()}
                    className="bg-neutral text-white px-4 rounded-xl disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Stats Screen Component
const StatsScreen: React.FC<{ data: AppData }> = ({ data }) => {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');

  // Calculate date range
  const getDaysCount = () => {
    switch (timeRange) {
      case 'week':
        return 7;
      case 'month':
        return 30;
      case 'year':
        return 365;
    }
  };

  // Prepare mood chart data
  const moodChartData = useMemo(() => {
    const days = getDaysCount();
    const chartData = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = getDateString(i);
      const moodEntry = data.moods.find((m) => m.date === date);
      const displayDate = new Date(date);

      chartData.push({
        date:
          timeRange === 'week'
            ? displayDate.toLocaleDateString('en-US', { weekday: 'short' })
            : timeRange === 'month'
            ? displayDate.getDate().toString()
            : displayDate.toLocaleDateString('en-US', { month: 'short' }),
        mood: moodEntry?.mood || null,
        fullDate: date,
      });
    }
    return chartData;
  }, [data.moods, timeRange]);

  // Calculate statistics
  const stats = useMemo(() => {
    const days = getDaysCount();
    const relevantMoods = data.moods.filter((m) => {
      const moodDate = new Date(m.date);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      return moodDate >= cutoff;
    });

    const avgMood =
      relevantMoods.length > 0
        ? relevantMoods.reduce((acc, m) => acc + m.mood, 0) / relevantMoods.length
        : 0;

    const moodCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    relevantMoods.forEach((m) => {
      moodCounts[m.mood as keyof typeof moodCounts]++;
    });

    const mostCommonMood = Object.entries(moodCounts).reduce(
      (a, b) => (b[1] > a[1] ? b : a),
      ['0', 0]
    );

    // Activity frequency
    const activityCounts: Record<string, number> = {};
    relevantMoods.forEach((m) => {
      m.activities.forEach((a) => {
        activityCounts[a] = (activityCounts[a] || 0) + 1;
      });
    });

    const topActivities = Object.entries(activityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      avgMood,
      totalEntries: relevantMoods.length,
      mostCommonMood: Number(mostCommonMood[0]),
      topActivities,
      moodCounts,
    };
  }, [data.moods, timeRange]);

  // Habit completion rate
  const habitStats = useMemo(() => {
    const days = getDaysCount();
    const dates = Array.from({ length: days }, (_, i) => getDateString(i));

    return data.habits.map((habit) => {
      const completed = dates.filter((d) =>
        habit.completedDates.includes(d)
      ).length;
      const rate = ((completed / days) * 100).toFixed(0);
      return {
        name: habit.name,
        icon: habit.icon,
        completed,
        rate: Number(rate),
        streak: calculateStreak(habit.completedDates),
      };
    });
  }, [data.habits, timeRange]);

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-text dark:text-white">
          Statistics
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Your progress overview
        </p>
      </div>

      {/* Time Range Selector */}
      <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
        {(['week', 'month', 'year'] as const).map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
              timeRange === range
                ? 'bg-white dark:bg-gray-700 text-text dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {range.charAt(0).toUpperCase() + range.slice(1)}
          </button>
        ))}
      </div>

      {/* Mood Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-4">
          Mood Trend
        </h2>
        {stats.totalEntries > 0 ? (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={moodChartData}>
                <defs>
                  <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007AFF" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#007AFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => getMoodEmoji(value)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      if (data.mood) {
                        return (
                          <div className="bg-white dark:bg-gray-700 p-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600">
                            <p className="text-sm font-medium">
                              {getMoodEmoji(data.mood)} {getMoodLabel(data.mood)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDisplayDate(data.fullDate)}
                            </p>
                          </div>
                        );
                      }
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#007AFF"
                  strokeWidth={2}
                  fill="url(#moodGradient)"
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-gray-400">
            No mood data for this period
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Average Mood
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl">
              {stats.avgMood > 0 ? getMoodEmoji(Math.round(stats.avgMood)) : '—'}
            </span>
            <span className="text-xl font-bold text-text dark:text-white">
              {stats.avgMood > 0 ? stats.avgMood.toFixed(1) : '--'}
            </span>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Entries Logged
          </p>
          <p className="text-2xl font-bold text-text dark:text-white mt-1">
            {stats.totalEntries}
          </p>
        </div>
      </div>

      {/* Mood Distribution */}
      {stats.totalEntries > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-text dark:text-white mb-4">
            Mood Distribution
          </h2>
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((mood) => {
              const count = stats.moodCounts[mood as keyof typeof stats.moodCounts];
              const percentage =
                stats.totalEntries > 0
                  ? ((count / stats.totalEntries) * 100).toFixed(0)
                  : 0;
              return (
                <div key={mood} className="flex items-center gap-3">
                  <span className="text-xl w-8">{getMoodEmoji(mood)}</span>
                  <div className="flex-1 h-6 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: getMoodColor(mood),
                      }}
                    />
                  </div>
                  <span className="text-sm text-gray-500 w-12 text-right">
                    {percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Activities */}
      {stats.topActivities.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-text dark:text-white mb-4">
            Top Activities
          </h2>
          <div className="space-y-3">
            {stats.topActivities.map(([activity, count], index) => (
              <div key={activity} className="flex items-center gap-3">
                <span className="text-lg w-8 text-center">
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '•'}
                </span>
                <span className="flex-1 text-text dark:text-white">
                  {activity}
                </span>
                <span className="text-sm text-gray-500">{count} times</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Habit Stats */}
      {habitStats.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="font-semibold text-text dark:text-white mb-4">
            Habit Performance
          </h2>
          <div className="space-y-4">
            {habitStats.map((habit) => (
              <div key={habit.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{habit.icon}</span>
                    <span className="font-medium text-text dark:text-white">
                      {habit.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {habit.streak > 0 && (
                      <span className="text-sm text-orange-500 flex items-center gap-1">
                        <Flame size={14} /> {habit.streak}
                      </span>
                    )}
                    <span className="text-sm font-medium text-neutral">
                      {habit.rate}%
                    </span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-neutral rounded-full transition-all"
                    style={{ width: `${habit.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Settings Screen Component
const SettingsScreen: React.FC<{
  data: AppData;
  onUpdateSettings: (settings: AppData['settings']) => void;
  onExportData: () => void;
  onClearData: () => void;
}> = ({ data, onUpdateSettings, onExportData, onClearData }) => {
  const [userName, setUserName] = useState(data.settings.userName);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleSaveName = () => {
    onUpdateSettings({ ...data.settings, userName });
  };

  const handleToggleDarkMode = () => {
    const newDarkMode = !data.settings.darkMode;
    onUpdateSettings({ ...data.settings, darkMode: newDarkMode });
  };

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-text dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Customize your experience
        </p>
      </div>

      {/* Profile */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-4">Profile</h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm text-gray-500 dark:text-gray-400">
              Your Name
            </label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your name"
                className="flex-1 p-3 rounded-xl bg-gray-50 dark:bg-gray-700 text-text dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-neutral"
              />
              <button
                onClick={handleSaveName}
                className="bg-neutral text-white px-4 rounded-xl hover:bg-neutralDark transition-colors"
              >
                <Save size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-4">
          Appearance
        </h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {data.settings.darkMode ? (
              <Moon size={20} className="text-neutral" />
            ) : (
              <Sun size={20} className="text-joy" />
            )}
            <span className="text-text dark:text-white">Dark Mode</span>
          </div>
          <button
            onClick={handleToggleDarkMode}
            className={`w-12 h-7 rounded-full transition-colors relative ${
              data.settings.darkMode ? 'bg-neutral' : 'bg-gray-200'
            }`}
          >
            <div
              className={`absolute w-5 h-5 bg-white rounded-full top-1 transition-transform ${
                data.settings.darkMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Data */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-4">Data</h2>
        <div className="space-y-3">
          <button
            onClick={onExportData}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
          >
            <span className="text-text dark:text-white">Export Data</span>
            <span className="text-gray-400">JSON</span>
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
          >
            <span className="text-dread">Clear All Data</span>
            <Trash2 size={18} className="text-dread" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm">
        <h2 className="font-semibold text-text dark:text-white mb-4">
          Your Stats
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral">{data.moods.length}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Mood Entries
            </p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral">{data.habits.length}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Active Habits
            </p>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="text-center py-6 text-gray-400 text-sm">
        <p>Life Tracker v1.0</p>
        <p className="mt-1">Track your mood, build better habits</p>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-text dark:text-white mb-2">
              Clear All Data?
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              This will permanently delete all your mood entries, habits, and
              settings. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-text dark:text-white font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onClearData();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-3 rounded-xl bg-dread text-white font-medium"
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Declare window.INITIAL_TAB for TypeScript
declare global {
  interface Window {
    INITIAL_TAB?: string;
  }
}

// Main App Component
const App: React.FC = () => {
  const [data, setData] = useState<AppData>(getStoredData);
  const [activeTab, setActiveTab] = useState(() => {
    // Check for initial tab from URL params (set by PWA shortcuts)
    const validTabs = ['home', 'mood', 'habits', 'stats', 'settings'];
    const initialTab = window.INITIAL_TAB;
    if (initialTab && validTabs.includes(initialTab)) {
      // Clear the URL param after reading
      window.history.replaceState({}, '', '/');
      return initialTab;
    }
    return 'home';
  });

  // Apply dark mode
  useEffect(() => {
    if (data.settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [data.settings.darkMode]);

  // Save data whenever it changes
  useEffect(() => {
    saveData(data);
  }, [data]);

  // Register service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error);
    }
  }, []);

  // Handlers
  const handleSaveMood = useCallback(
    (moodData: Omit<MoodEntry, 'id' | 'timestamp'>) => {
      setData((prev) => {
        const existingIndex = prev.moods.findIndex(
          (m) => m.date === moodData.date
        );
        const newMood: MoodEntry = {
          ...moodData,
          id: existingIndex >= 0 ? prev.moods[existingIndex].id : generateId(),
          timestamp: Date.now(),
        };

        const newMoods =
          existingIndex >= 0
            ? prev.moods.map((m, i) => (i === existingIndex ? newMood : m))
            : [...prev.moods, newMood];

        return { ...prev, moods: newMoods };
      });
    },
    []
  );

  const handleToggleHabit = useCallback((habitId: string) => {
    const today = getDateString();
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const isCompleted = h.completedDates.includes(today);
        return {
          ...h,
          completedDates: isCompleted
            ? h.completedDates.filter((d) => d !== today)
            : [...h.completedDates, today],
        };
      }),
    }));
  }, []);

  const handleAddHabit = useCallback(
    (habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates'>) => {
      const newHabit: Habit = {
        ...habit,
        id: generateId(),
        createdAt: Date.now(),
        completedDates: [],
      };
      setData((prev) => ({
        ...prev,
        habits: [...prev.habits, newHabit],
      }));
    },
    []
  );

  const handleDeleteHabit = useCallback((habitId: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  const handleUpdateSettings = useCallback((settings: AppData['settings']) => {
    setData((prev) => ({
      ...prev,
      settings,
    }));
  }, []);

  const handleExportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-tracker-export-${getDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [data]);

  const handleClearData = useCallback(() => {
    const emptyData: AppData = {
      moods: [],
      habits: [],
      goals: [],
      settings: {
        darkMode: data.settings.darkMode, // Keep dark mode preference
        reminderTime: '20:00',
        userName: '',
      },
    };
    setData(emptyData);
  }, [data.settings.darkMode]);

  // Render active screen
  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            data={data}
            setActiveTab={setActiveTab}
            onToggleHabit={handleToggleHabit}
          />
        );
      case 'mood':
        return <MoodScreen data={data} onSaveMood={handleSaveMood} />;
      case 'habits':
        return (
          <HabitsScreen
            data={data}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        );
      case 'stats':
        return <StatsScreen data={data} />;
      case 'settings':
        return (
          <SettingsScreen
            data={data}
            onUpdateSettings={handleUpdateSettings}
            onExportData={handleExportData}
            onClearData={handleClearData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-cream dark:bg-gray-900 transition-colors">
      <main className="max-w-lg mx-auto px-4 pb-24 pt-4">{renderScreen()}</main>
      <TabBar activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
};

// Mount the app
const root = createRoot(document.getElementById('root')!);
root.render(<App />);

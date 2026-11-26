/* DAYORA STORAGE MODULE
   All browser localStorage operations live in this file. */
(() => {
  "use strict";
  const KEYS = {
    tasks: "dayora_tasks_v2",
    events: "dayora_events_v2",
    theme: "dayora_theme_v2",
    notified: "dayora_notified_v2"
  };

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      console.warn(`Could not read ${key} from localStorage:`, error);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key} to localStorage:`, error);
      return false;
    }
  }

  window.DayoraStorage = {
    loadTasks() { return read(KEYS.tasks, []); },
    saveTasks(tasks) { return write(KEYS.tasks, tasks); },
    addTask(task) {
      const tasks = this.loadTasks();
      tasks.push(task);
      return this.saveTasks(tasks);
    },
    updateTask(id, updates) {
      const tasks = this.loadTasks().map(task =>
        task.id === id ? { ...task, ...updates } : task
      );
      return this.saveTasks(tasks);
    },
    deleteTask(id) {
      return this.saveTasks(this.loadTasks().filter(task => task.id !== id));
    },

    /* Special dates are stored independently from tasks. */
    loadDates() { return read(KEYS.events, []); },
    saveDates(dates) { return write(KEYS.events, dates); },
    addDate(date) {
      const dates = this.loadDates();
      dates.push(date);
      return this.saveDates(dates);
    },
    updateDate(id, updates) {
      const dates = this.loadDates().map(date =>
        date.id === id ? { ...date, ...updates } : date
      );
      return this.saveDates(dates);
    },
    deleteDate(id) {
      return this.saveDates(this.loadDates().filter(date => date.id !== id));
    },

    loadTheme() { return read(KEYS.theme, "light"); },
    saveTheme(theme) { return write(KEYS.theme, theme); },
    loadNotified() { return read(KEYS.notified, []); },
    saveNotified(items) { return write(KEYS.notified, items); }
  };
})();
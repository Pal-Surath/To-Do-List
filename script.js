/* DAYORA - MAIN APPLICATION */
"use strict";

const store = window.DayoraStorage;
let tasks = store.loadTasks();
let events = store.loadDates();
let notified = store.loadNotified();
let calendarDate = new Date();

const $ = id => document.getElementById(id);
const taskForm = $("taskForm");
const eventForm = $("eventForm");
const taskList = $("taskList");
const eventsList = $("eventsList");
const taskFilter = $("taskFilter");
const toast = $("toast");
const themeBtn = $("themeBtn");

function makeId() {
  return window.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[c]);
}
function parseLocalDate(value) {
  const [y,m,d] = value.split("-").map(Number);
  return new Date(y,m-1,d);
}
function dateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function formatDate(date) {
  return date.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"),2800);
}
function syncTasks() { store.saveTasks(tasks); }
function syncDates() { store.saveDates(events); }

/* Greeting and date */
function updateWelcome() {
  const now = new Date(), hour = now.getHours();
  $("greeting").textContent = hour < 12 ? "Good morning!" :
    hour < 17 ? "Good afternoon!" : "Good evening!";
  $("todayDate").textContent = now.toLocaleDateString("en-IN",{
    weekday:"long",day:"numeric",month:"long",year:"numeric"
  });
}

/* Theme controller: the selected theme is persisted by storage.js. */
function changeTheme(theme) {
  const selected = theme === "dark" ? "dark" : "light";
  document.body.classList.toggle("dark",selected === "dark");
  themeBtn.textContent = selected === "dark" ? "☀" : "☾";
  themeBtn.title = selected === "dark" ? "Switch to light theme" : "Switch to dark theme";
  store.saveTheme(selected);
}
function toggleTheme() {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  changeTheme(next);
  showToast(next === "dark" ? "Dark theme enabled 🌙" : "Light theme enabled ☀");
}
themeBtn.addEventListener("click",toggleTheme);

/* TASKS */
taskForm.addEventListener("submit",event => {
  event.preventDefault();
  const title = $("taskTitle").value.trim();
  const date = $("taskDate").value;
  const time = $("taskTime").value;
  if (!title || !date || !time) return showToast("Please complete the required fields.");
  const start = new Date(`${date}T${time}`);
  if (Number.isNaN(start.getTime()) || start <= new Date()) {
    return showToast("Choose a future date and time for your task.");
  }
  const task = {
    id:makeId(), title, description:$("taskDescription").value.trim(),
    date,time,priority:$("taskPriority").value,
    reminder:Number($("taskReminder").value),completed:false,
    createdAt:new Date().toISOString()
  };
  tasks.push(task); syncTasks(); taskForm.reset();
  $("taskDate").value = dateString(new Date());
  renderTasks(); updateStats(); showToast("Task saved successfully ✨");
});

function renderTasks() {
  taskList.innerHTML = "";
  const filter = taskFilter.value;
  const list = tasks.filter(t =>
    filter === "pending" ? !t.completed :
    filter === "completed" ? t.completed : true
  ).sort((a,b) => new Date(`${a.date}T${a.time}`)-new Date(`${b.date}T${b.time}`));

  if (!list.length) {
    taskList.innerHTML = `<div class="empty-state"><span>✧</span>No tasks found. Add your first task!</div>`;
    return;
  }
  list.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item ${task.completed ? "completed" : ""}`;
    const reminder = task.reminder === 1440 ? "1 day before" :
      task.reminder === 60 ? "1 hour before" :
      task.reminder === 0 ? "At start" : `${task.reminder} min before`;
    item.innerHTML = `
      <input type="checkbox" class="task-check" aria-label="Mark task complete" ${task.completed ? "checked" : ""}>
      <div class="task-details">
        <h4>${escapeHTML(task.title)}</h4>
        <p>${escapeHTML(task.description || "No description added.")}</p>
        <div class="task-meta">
          <span class="meta-tag">◷ ${formatDate(parseLocalDate(task.date))} · ${escapeHTML(task.time)}</span>
          <span class="meta-tag priority-${escapeHTML(task.priority)}">${escapeHTML(task.priority[0].toUpperCase()+task.priority.slice(1))} priority</span>
          <span class="meta-tag">♧ ${reminder}</span>
        </div>
      </div>
      <button class="delete-btn" type="button" title="Delete task" aria-label="Delete task">✕</button>`;
    item.querySelector(".task-check").addEventListener("change",() => toggleTask(task.id));
    item.querySelector(".delete-btn").addEventListener("click",() => deleteTask(task.id));
    taskList.appendChild(item);
  });
}
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  syncTasks(); renderTasks(); updateStats();
  showToast(task.completed ? "Great work! Task completed ✓" : "Task marked pending.");
}
function deleteTask(id) {
  if (!confirm("Are you sure you want to delete this task?")) return;
  tasks = tasks.filter(t => t.id !== id);
  syncTasks(); renderTasks(); updateStats(); showToast("Task deleted.");
}
taskFilter.addEventListener("change",renderTasks);

/* STATS */
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total-completed;
  const percent = total ? Math.round(completed/total*100) : 0;
  $("totalTasks").textContent = total;
  $("completedTasks").textContent = completed;
  $("pendingTasks").textContent = pending;
  $("totalEvents").textContent = events.length;
  $("progressPercent").textContent = `${percent}%`;
  $("progressFill").style.width = `${percent}%`;
  $("progressMessage").textContent = !total ? "Start by adding your first task!" :
    percent === 100 ? "Fantastic! You completed everything! 🎉" :
    `${completed} of ${total} tasks completed. Keep going!`;
}

/* SPECIAL DATES - all writes go through storage.js */
eventForm.addEventListener("submit",event => {
  event.preventDefault();
  const title = $("eventTitle").value.trim(), date = $("eventDate").value;
  if (!title || !date) return showToast("Enter an event name and date.");
  const specialDate = {
    id:makeId(),title,type:$("eventType").value,date,
    reminder:Number($("eventReminder").value),
    recurring:$("eventRecurring").checked,
    createdAt:new Date().toISOString()
  };
  events.push(specialDate);
  syncDates(); eventForm.reset(); $("eventRecurring").checked = true;
  renderEvents(); renderCalendar(); updateStats();
  showToast(specialDate.recurring ? "Special date saved and set to repeat yearly ♡" : "Special date saved ♡");
});

function getNextOccurrence(event,fromDate=new Date()) {
  const original = parseLocalDate(event.date);
  if (!event.recurring) return original;
  const month = original.getMonth(), day = original.getDate();
  const today = new Date(fromDate); today.setHours(0,0,0,0);
  for (let year=today.getFullYear(); year<=today.getFullYear()+8; year++) {
    const candidate = new Date(year,month,day);
    if (candidate.getMonth() !== month || candidate.getDate() !== day) continue;
    candidate.setHours(0,0,0,0);
    if (candidate >= today) return candidate;
  }
  return original;
}
function renderEvents() {
  eventsList.innerHTML = "";
  const upcoming = events.map(e => ({...e,nextDate:getNextOccurrence(e)}))
    .sort((a,b) => a.nextDate-b.nextDate);
  if (!upcoming.length) {
    eventsList.innerHTML = `<div class="empty-state"><span>♡</span>No special dates saved yet. Add a birthday or anniversary!</div>`;
    return;
  }
  upcoming.forEach(event => {
    const card = document.createElement("article");
    card.className = "event-card";
    const today = new Date(); today.setHours(0,0,0,0);
    const days = Math.round((event.nextDate-today)/86400000);
    const countdown = days===0 ? "Today!" : days===1 ? "Tomorrow" : `In ${days} days`;
    card.innerHTML = `
      <div class="event-emoji">${escapeHTML(event.type)}</div>
      <div class="event-info"><h4>${escapeHTML(event.title)}</h4>
        <p>${formatDate(event.nextDate)} · ${event.recurring ? "Repeats yearly" : "One-time"}</p></div>
      <div class="event-date-badge">${countdown}</div>
      <button class="delete-btn event-delete" type="button" title="Delete date" aria-label="Delete special date">✕</button>`;
    card.querySelector(".event-delete").addEventListener("click",() => deleteEvent(event.id));
    eventsList.appendChild(card);
  });
}
function deleteEvent(id) {
  if (!confirm("Delete this special date?")) return;
  events = events.filter(e => e.id !== id);
  syncDates(); renderEvents(); renderCalendar(); updateStats(); showToast("Special date deleted.");
}

/* CALENDAR */
function renderCalendar() {
  const year=calendarDate.getFullYear(), month=calendarDate.getMonth();
  $("calendarMonth").textContent = calendarDate.toLocaleDateString("en-IN",{month:"long",year:"numeric"});
  const grid=$("calendarGrid"); grid.innerHTML="";
  ["SUN","MON","TUE","WED","THU","FRI","SAT"].forEach(day => {
    const el=document.createElement("div"); el.className="calendar-day-name"; el.textContent=day; grid.appendChild(el);
  });
  const first=new Date(year,month,1).getDay();
  const count=new Date(year,month+1,0).getDate();
  const prevCount=new Date(year,month,0).getDate();
  const today=dateString(new Date());
  const marked=new Set();
  events.forEach(e => {
    const d=parseLocalDate(e.date);
    if (e.recurring) {
      if (d.getMonth()===month && (d.getDate()!==29 || month!==1 || new Date(year,1,29).getMonth()===1)) marked.add(d.getDate());
    } else if (d.getFullYear()===year && d.getMonth()===month) marked.add(d.getDate());
  });
  for(let i=0;i<first;i++) addDay(prevCount-first+i+1,true,false,false);
  for(let d=1;d<=count;d++) addDay(d,false,dateString(new Date(year,month,d))===today,marked.has(d));
  const rest=42-(first+count);
  for(let d=1;d<=rest;d++) addDay(d,true,false,false);
  function addDay(day,other,isToday,hasEvent) {
    const cell=document.createElement("div"); cell.className="calendar-day";
    if(other)cell.classList.add("other-month"); if(isToday)cell.classList.add("today"); if(hasEvent)cell.classList.add("has-event");
    cell.textContent=day; grid.appendChild(cell);
  }
}
$("prevMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()-1);renderCalendar();});
$("nextMonth").addEventListener("click",()=>{calendarDate.setMonth(calendarDate.getMonth()+1);renderCalendar();});

/* BROWSER NOTIFICATIONS */
async function requestNotificationPermission() {
  if (!("Notification" in window)) return showToast("This browser does not support notifications.");
  if (!window.isSecureContext) return showToast("Notifications work on HTTPS or localhost.");
  if (Notification.permission==="granted") {showToast("Notifications are already enabled.");return;}
  if (Notification.permission==="denied") return showToast("Allow notifications in your browser settings.");
  const permission=await Notification.requestPermission();
  showToast(permission==="granted" ? "Notifications enabled 🔔" : "Notification permission was not granted.");
  if(permission==="granted") checkReminders();
}
$("notificationBtn").addEventListener("click",requestNotificationPermission);
function notify(title,message) {
  showToast(`${title}: ${message}`);
  if ("Notification" in window && Notification.permission==="granted") {
    try { new Notification(title,{body:message,tag:makeId()}); }
    catch(error) { console.warn("Notification error:",error); }
  }
}
function checkReminders() {
  const now=new Date(); let changed=false;
  tasks.forEach(task => {
    if(task.completed)return;
    const start=new Date(`${task.date}T${task.time}`);
    if(Number.isNaN(start.getTime()))return;
    const reminderAt=new Date(start.getTime()-Number(task.reminder||0)*60000);
    const key=`task-${task.id}-${task.date}-${task.time}`;
    if(now>=reminderAt && now<start && !notified.includes(key)) {
      notify("⏰ Task reminder",`${task.title} starts at ${task.time}.`);
      notified.push(key);changed=true;
    }
  });
  events.forEach(item => {
    const occurrence=getNextOccurrence(item,now), start=new Date(occurrence);
    start.setHours(9,0,0,0);
    const reminderAt=new Date(start.getTime()-Number(item.reminder||0)*60000);
    const key=`date-${item.id}-${dateString(occurrence)}`;
    if(now>=reminderAt && now<start && !notified.includes(key)) {
      notify(`${item.type} Special reminder`,`${item.title} is coming up!`);
      notified.push(key);changed=true;
    }
  });
  if(changed) store.saveNotified(notified);
}

/* Navigation highlight */
document.querySelectorAll(".nav-item").forEach(link => {
  link.addEventListener("click",() => {
    document.querySelectorAll(".nav-item").forEach(item=>item.classList.remove("active"));
    link.classList.add("active");
  });
});

/* START */
function initializeApp() {
  changeTheme(store.loadTheme());
  updateWelcome();
  $("taskDate").value=dateString(new Date());
  renderTasks();renderEvents();renderCalendar();updateStats();
  checkReminders();
  setInterval(checkReminders,15000);
}
initializeApp();

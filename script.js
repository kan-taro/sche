/* ---------- Globals & Constants ---------- */
const STORAGE_KEY = 'tasks_v1';
let currentFilter = 'all'; // all | completed | incomplete

/* ---------- Utility Functions ---------- */
function formatDate(d) { const [y,m,day] = d.split('-'); return `${y}-${m.padStart(2,'0')}-${day.padStart(2,'0')}`; }
function loadTasks() { const json=localStorage.getItem(STORAGE_KEY); return json?JSON.parse(json):[];}
function saveTasks(tasks){ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

/* ---------- Event Listeners for Filter Tabs ---------- */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#task-list button[data-filter]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      currentFilter = btn.dataset.filter;
      setActiveTab();
      renderTaskList();
    });
  });
});

/* ---------- Helper to Set Active Tab Style ---------- */
function setActiveTab(){
  const allBtn=document.getElementById('tab-all');
  const compBtn=document.getElementById('tab-completed');
  const incBtn=document.getElementById('tab-incomplete');
  // Reset
  [allBtn,compBtn,incBtn].forEach(b=>{b.classList.remove('bg-teal-400','text-white'); b.classList.add('bg-gray-200')});
  // Set active
  if(currentFilter==='all'){ allBtn.classList.add('bg-teal-400','text:white'); }
  else if(currentFilter==='completed'){ compBtn.classList.add('bg-teal-400','text-white'); }
  else{ incBtn.classList.add('bg-teal-400','text-white'); }
}

/* ---------- CRUD Logic ---------- */
const form=document.getElementById('addTaskForm');
const cancelBtn=document.getElementById('cancelEdit');

form.addEventListener('submit', e=>{
  e.preventDefault();
  const idField=document.getElementById('taskId');
  const newTask={
    id: idField.value || Date.now().toString(),
    title: document.getElementById('title').value.trim(),
    start: formatDate(document.getElementById('startDate').value),
    end:   formatDate(document.getElementById('endDate').value),
    completed: false
  };
  const tasks=loadTasks();
  const idx=tasks.findIndex(t=>t.id===newTask.id);
  if(idx>=0){ // keep existing completion flag
    newTask.completed = tasks[idx].completed;
    tasks[idx]=newTask;
  } else {
    tasks.push(newTask);
  }
  saveTasks(tasks);
  renderAll();
  form.reset();
  cancelBtn.classList.add('hidden');
});

cancelBtn.addEventListener('click', ()=>{
  form.reset();
  document.getElementById('taskId').value='';
  cancelBtn.classList.add('hidden');
});

/* Edit / Delete Handlers */
function editTask(id){
  const tasks=loadTasks();
  const t=tasks.find(x=>x.id===id);
  if(!t)return;
  document.getElementById('taskId').value=t.id;
  document.getElementById('title').value=t.title;
  document.getElementById('startDate').value=t.start;
  document.getElementById('endDate').value=t.end;
  cancelBtn.classList.remove('hidden');
}
function deleteTask(id){
  let tasks=loadTasks();
  tasks=tasks.filter(t=>t.id!==id);
  saveTasks(tasks);
  renderAll();
}

/* Checkbox change handler */
function toggleComplete(e, id){
  const tasks=loadTasks();
  const t=tasks.find(x=>x.id===id);
  if(t){ t.completed=e.target.checked; saveTasks(tasks); }
  // After changing status, re-render to apply filter and update schedule
  renderTaskList();
  renderSchedule();
}

/* ---------- Rendering ---------- */
const tasksTableBody=document.getElementById('tasksTableBody');
const scheduleTable=document.getElementById('scheduleTable');

function renderTaskList(){
  const tasks=loadTasks().sort((a,b)=>a.start.localeCompare(b.start));
  let filtered = tasks;
  if(currentFilter==='completed') filtered=tasks.filter(t=>t.completed);
  else if(currentFilter==='incomplete') filtered=tasks.filter(t=>!t.completed);
  tasksTableBody.innerHTML='';
  for(const t of filtered){
    const tr=document.createElement('tr');
    tr.className='border-b';
    // Checkbox cell
    tr.innerHTML=`<td class="px-2 py-1"><input type="checkbox" data-id="${t.id}" ${t.completed?'checked':''} class="task-complete"></td>`+
                 `<td class="px-2 py-1">${t.title}</td>`+
                 `<td class="px-2 py-1">${t.start}</td>`+
                 `<td class="px-2 py-1">${t.end}</td>`+
                 `<td class="px-2 py-1"><button onclick="editTask('${t.id}')" class="text-indigo-600 mr-2">編集</button>`+
                 `<button onclick="deleteTask('${t.id}')" class="text-red-600">削除</button></td>`;
    tasksTableBody.appendChild(tr);
  }
  // Attach change listeners for checkboxes
  document.querySelectorAll('.task-complete').forEach(cb=>{
    cb.addEventListener('change', e=> toggleComplete(e, cb.dataset.id));
  });
}

function renderSchedule(){
  const tasks=loadTasks().filter(t=>!t.completed); // hide completed tasks
  if(!tasks.length){ scheduleTable.innerHTML=''; return; }

  // Determine date range
  let min=null,max=null;
  for(const t of tasks){
    const s=new Date(t.start), e=new Date(t.end);
    if(!min||s<min)min=s;
    if(!max||e>max)max=e;
  }
  // Create dates array and weekday names
  const dates=[], weekdayNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  for(let d=min; d<=max; d.setDate(d.getDate()+1)){
    const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0');
    dates.push(`${y}-${m}-${day}`);
  }

  // Header with weekday
  let thead=`<tr class="border-b bg-gray-100"><th class="px-2 py-1">タスク</th>`;
  for(let i=0;i<dates.length;i++){
    const d=new Date(dates[i]);
    const short=dates[i].slice(5);
    const week=weekdayNames[d.getDay()];
    thead+=`<th class="px-2 py-1 text-xs"><span>${short}</span><br/><span class="text-[10px]">${week}</span></th>`;
  }
  thead+='</tr>';

  // Body rows with colspan bars
  let tbody='';
  for(const t of tasks){
    const startIdx=dates.indexOf(t.start);
    const endIdx=dates.indexOf(t.end);
    const duration=endIdx-startIdx+1;
    tbody+=`<tr class="border-b"><td class="px-2 py-1 font-medium">${t.title}</td>`;
    let i=0;
    while(i<dates.length){
      if(i>=startIdx && i<=endIdx){
        tbody+=`<td class="px-2 py-1" colspan="${duration}"><div class="bg-teal-300 h-4 rounded"></div></td>`;
        i+=duration;
      }else{
        tbody+=`<td class="px-2 py-1"></td>`;
        i++;
      }
    }
    tbody+='</tr>';
  }

  scheduleTable.innerHTML=`<thead>${thead}</thead><tbody>${tbody}</tbody>`;

  // Add drag & drop functionality
  const rows = scheduleTable.querySelectorAll('tbody tr');
  rows.forEach((row,i)=>{
    row.setAttribute('draggable', true);
    row.dataset.index = i;
    row.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', i); row.style.opacity='0.5'; });
    row.addEventListener('dragover', e=>{ e.preventDefault(); });
    row.addEventListener('drop', e=>{
      const srcIndex = parseInt(e.dataTransfer.getData('text/plain'));
      const tgtIndex = parseInt(row.dataset.index);
      if(srcIndex===tgtIndex) return;
      const tbodyEl = scheduleTable.tBodies[0];
      const rowsArray = Array.from(tbodyEl.children);
      const [dragged] = rowsArray.splice(srcIndex,1);
      rowsArray.splice(tgtIndex,0,dragged);
      tbodyEl.innerHTML='';
      rowsArray.forEach(r=>tbodyEl.appendChild(r));
      // reindex
      rowsArray.forEach((r,idx)=>{ r.dataset.index=idx; });
    });
    row.addEventListener('dragend', e=>{ row.style.opacity='1'; });
  });
}

function renderAll(){ renderTaskList(); renderSchedule(); }

/* ---------- Initial Render ---------- */
document.addEventListener('DOMContentLoaded', () => {
  setActiveTab();
  renderAll();
});
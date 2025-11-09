// script.js
class TodoApp {
    constructor() {
        this.loadFromLocalStorage();
        this.currentFolder = null;
        this.currentFilter = 'all';
        this.selectedTasks = new Set();
        this.selectedCompletedTasks = new Set();
        
        this.initializeApp();
        this.loadReactPlan();
    }

    loadFromLocalStorage() {
        // تحميل البيانات من localStorage أو إنشاء بيانات جديدة
        this.notes = JSON.parse(localStorage.getItem('notes')) || [];
        this.folders = JSON.parse(localStorage.getItem('folders')) || this.getDefaultFolders();
        this.completedTasks = JSON.parse(localStorage.getItem('completedTasks')) || [];
    }

    getDefaultFolders() {
        return [
            {
                id: 'react-plan',
                name: 'خطة تعلم React',
                description: '6 أسابيع لإتقان React',
                type: 'system',
                tasks: []
            }
        ];
    }

    initializeApp() {
        this.bindEvents();
        this.renderNotes();
        this.renderFolders();
        this.renderCompletedTasks();
        this.updateStats();
    }

    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.dataset.view));
        });

        // Notes
        document.querySelector('.add-note-form').addEventListener('submit', (e) => this.addNote(e));
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.filterNotes(e.target.dataset.filter));
        });

        // Folders
        document.getElementById('addFolderBtn').addEventListener('click', () => this.addFolder());
        document.getElementById('folderNameInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addFolder();
        });

        // Modal
        document.querySelector('.close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('folderModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) this.closeModal();
        });

        // Tasks
        document.getElementById('addTaskBtn').addEventListener('click', () => this.addTask());
        document.getElementById('taskInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Bulk Actions in Modal
        document.getElementById('selectAllTasks').addEventListener('click', () => this.selectAllTasks());
        document.getElementById('moveSelectedToActive').addEventListener('click', () => this.moveSelectedToActive());
        document.getElementById('deleteSelectedTasks').addEventListener('click', () => this.deleteSelectedTasks());

        // Completed Tasks Actions
        document.getElementById('moveToActiveBtn').addEventListener('click', () => this.moveCompletedToActive());
        document.getElementById('deleteCompletedBtn').addEventListener('click', () => this.deleteSelectedCompleted());
    }

    switchView(view) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        
        document.getElementById(`${view}-view`).classList.add('active');
        document.querySelector(`[data-view="${view}"]`).classList.add('active');

        if (view === 'completed') {
            this.renderCompletedTasks();
        }
    }

    // Notes Methods
    addNote(e) {
        e.preventDefault();
        const input = document.getElementById('noteInput');
        const text = input.value.trim();

        if (text) {
            const note = {
                id: Date.now(),
                text: text,
                completed: false,
                createdAt: new Date().toLocaleDateString('ar-EG'),
                type: 'note'
            };

            this.notes.unshift(note);
            this.saveAllData();
            this.renderNotes();
            this.updateStats();
            input.value = '';
        }
    }

    deleteNote(id) {
        this.notes = this.notes.filter(note => note.id !== id);
        this.saveAllData();
        this.renderNotes();
        this.updateStats();
    }

    toggleNoteStatus(id) {
        const note = this.notes.find(note => note.id === id);
        if (note) {
            note.completed = !note.completed;
            
            if (note.completed) {
                this.moveToCompleted(note, 'note');
            }
            
            this.saveAllData();
            this.renderNotes();
            this.updateStats();
        }
    }

    filterNotes(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        this.renderNotes();
    }

    renderNotes() {
        const notesList = document.getElementById('notesList');
        let filteredNotes = this.notes;

        if (this.currentFilter === 'active') {
            filteredNotes = this.notes.filter(note => !note.completed);
        } else if (this.currentFilter === 'completed') {
            filteredNotes = this.notes.filter(note => note.completed);
        }

        if (filteredNotes.length === 0) {
            notesList.innerHTML = `
                <div class="empty-state">
                    <p>لا توجد ملاحظات ${this.currentFilter !== 'all' ? this.currentFilter === 'active' ? 'نشطة' : 'مكتملة' : ''}</p>
                </div>
            `;
            return;
        }

        notesList.innerHTML = filteredNotes.map(note => `
            <div class="note-item ${note.completed ? 'completed' : ''}">
                <div class="note-checkbox ${note.completed ? 'checked' : ''}" 
                     onclick="app.toggleNoteStatus(${note.id})">
                    ${note.completed ? '✓' : ''}
                </div>
                <div class="note-content">
                    <div class="note-text">${note.text}</div>
                    <div class="note-date">${note.createdAt}</div>
                </div>
                <button class="delete-note" onclick="app.deleteNote(${note.id})">
                    🗑️
                </button>
            </div>
        `).join('');
    }

    // Folders Methods
    addFolder() {
        const input = document.getElementById('folderNameInput');
        const name = input.value.trim();

        if (name) {
            const folder = {
                id: 'folder-' + Date.now(),
                name: name,
                description: 'مجلد جديد',
                type: 'user',
                tasks: []
            };

            this.folders.push(folder);
            this.saveAllData();
            this.renderFolders();
            input.value = '';
        }
    }

    deleteFolder(id) {
        if (confirm('هل أنت متأكد من حذف هذا المجلد؟')) {
            this.folders = this.folders.filter(folder => folder.id !== id);
            this.saveAllData();
            this.renderFolders();
        }
    }

    openFolder(id) {
        this.currentFolder = this.folders.find(folder => folder.id === id);
        if (this.currentFolder) {
            document.getElementById('modalFolderTitle').textContent = this.currentFolder.name;
            this.selectedTasks.clear();
            this.renderTasks();
            document.getElementById('folderModal').classList.add('active');
        }
    }

    closeModal() {
        document.getElementById('folderModal').classList.remove('active');
        this.currentFolder = null;
        this.selectedTasks.clear();
    }

    renderFolders() {
        const foldersGrid = document.getElementById('foldersGrid');
        
        const reactPlan = this.folders.find(f => f.id === 'react-plan');
        const userFolders = this.folders.filter(f => f.id !== 'react-plan');

        foldersGrid.innerHTML = '';

        if (reactPlan) {
            const completedCount = reactPlan.tasks.filter(task => task.completed).length;
            foldersGrid.innerHTML += `
                <div class="folder-card react-plan" onclick="app.openFolder('${reactPlan.id}')">
                    <div class="folder-icon">⚛️</div>
                    <h3>${reactPlan.name}</h3>
                    <p>${reactPlan.description}</p>
                    <div class="folder-stats">
                        <span>6 أسابيع</span>
                        <span>${reactPlan.tasks.length} مهمة</span>
                        <span>${completedCount} مكتملة</span>
                    </div>
                    <button class="btn btn-outline open-folder-btn">
                        فتح الخطة
                    </button>
                </div>
            `;
        }

        userFolders.forEach(folder => {
            const completedCount = folder.tasks.filter(task => task.completed).length;
            foldersGrid.innerHTML += `
                <div class="folder-card" onclick="app.openFolder('${folder.id}')">
                    <div class="folder-icon">📁</div>
                    <h3>${folder.name}</h3>
                    <p>${folder.description}</p>
                    <div class="folder-stats">
                        <span>${folder.tasks.length} مهمة</span>
                        <span>${completedCount} مكتملة</span>
                    </div>
                    <button class="btn btn-outline open-folder-btn">
                        فتح المجلد
                    </button>
                    ${folder.type === 'user' ? `
                        <button class="delete-note" onclick="event.stopPropagation(); app.deleteFolder('${folder.id}')" style="margin-top: 10px;">
                            🗑️ حذف
                        </button>
                    ` : ''}
                </div>
            `;
        });
    }

    // Tasks Methods
    addTask() {
        if (!this.currentFolder) return;

        const input = document.getElementById('taskInput');
        const text = input.value.trim();

        if (text) {
            const task = {
                id: Date.now(),
                text: text,
                completed: false,
                createdAt: new Date().toLocaleDateString('ar-EG'),
                folderId: this.currentFolder.id,
                folderName: this.currentFolder.name
            };

            this.currentFolder.tasks.unshift(task);
            this.saveAllData();
            this.renderTasks();
            this.renderFolders();
            input.value = '';
        }
    }

    deleteTask(taskId) {
        if (!this.currentFolder) return;

        this.currentFolder.tasks = this.currentFolder.tasks.filter(task => task.id !== taskId);
        this.saveAllData();
        this.renderTasks();
        this.renderFolders();
    }

    toggleTaskStatus(taskId) {
        if (!this.currentFolder) return;

        const task = this.currentFolder.tasks.find(task => task.id === taskId);
        if (task) {
            task.completed = !task.completed;
            
            if (task.completed) {
                this.moveToCompleted(task, 'folder');
                this.currentFolder.tasks = this.currentFolder.tasks.filter(t => t.id !== taskId);
                this.showNotification('تم نقل المهمة إلى القسم المكتمل تلقائياً');
            }
            
            this.saveAllData();
            this.renderTasks();
            this.renderFolders();
            this.renderCompletedTasks();
        }
    }

    // Selection Methods for Tasks
    toggleTaskSelection(taskId) {
        if (this.selectedTasks.has(taskId)) {
            this.selectedTasks.delete(taskId);
        } else {
            this.selectedTasks.add(taskId);
        }
        this.renderTasks();
    }

    selectAllTasks() {
        if (!this.currentFolder) return;

        if (this.selectedTasks.size === this.currentFolder.tasks.length) {
            this.selectedTasks.clear();
        } else {
            this.currentFolder.tasks.forEach(task => {
                this.selectedTasks.add(task.id);
            });
        }
        this.renderTasks();
    }

    moveSelectedToActive() {
        if (!this.currentFolder || this.selectedTasks.size === 0) return;

        let movedCount = 0;
        this.currentFolder.tasks.forEach(task => {
            if (this.selectedTasks.has(task.id) && task.completed) {
                task.completed = false;
                movedCount++;
            }
        });

        this.selectedTasks.clear();
        this.saveAllData();
        this.renderTasks();
        this.renderFolders();
        
        if (movedCount > 0) {
            this.showNotification(`تم نقل ${movedCount} مهمة إلى الحالة النشطة`);
        } else {
            this.showNotification('لم يتم نقل أي مهمة - جميع المهام المحددة نشطة بالفعل');
        }
    }

    deleteSelectedTasks() {
        if (!this.currentFolder || this.selectedTasks.size === 0) return;

        if (confirm(`هل أنت متأكد من حذف ${this.selectedTasks.size} مهمة؟`)) {
            this.currentFolder.tasks = this.currentFolder.tasks.filter(task => 
                !this.selectedTasks.has(task.id)
            );

            this.selectedTasks.clear();
            this.saveAllData();
            this.renderTasks();
            this.renderFolders();
        }
    }

    renderTasks() {
        if (!this.currentFolder) return;

        const tasksList = document.getElementById('tasksList');
        const tasks = this.currentFolder.tasks;

        if (tasks.length === 0) {
            tasksList.innerHTML = `
                <div class="empty-state">
                    <p>لا توجد مهام في هذا المجلد بعد</p>
                </div>
            `;
            return;
        }

        tasksList.innerHTML = tasks.map((task, index) => `
            <div class="task-item ${task.completed ? 'completed' : ''} ${this.selectedTasks.has(task.id) ? 'selected' : ''}" 
                 data-task-id="${task.id}">
                <div class="task-number">${index + 1}</div>
                <div class="task-checkbox selectable ${this.selectedTasks.has(task.id) ? 'selected' : ''}" 
                     onclick="app.toggleTaskSelection(${task.id})">
                    ${this.selectedTasks.has(task.id) ? '✓' : ''}
                </div>
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                     onclick="app.toggleTaskStatus(${task.id})">
                    ${task.completed ? '✓' : ''}
                </div>
                <div class="task-text">${task.text}</div>
                <div class="task-actions">
                    <button class="delete-task" onclick="app.deleteTask(${task.id})">
                        🗑️
                    </button>
                </div>
            </div>
        `).join('');

        const selectAllBtn = document.getElementById('selectAllTasks');
        if (selectAllBtn) {
            selectAllBtn.innerHTML = this.selectedTasks.size === tasks.length ? 
                'إلغاء تحديد الكل' : 'تحديد الكل';
            if (this.selectedTasks.size > 0) {
                selectAllBtn.innerHTML += `<span class="selection-counter">${this.selectedTasks.size}</span>`;
            }
        }
    }

    // Completed Tasks Methods
    moveToCompleted(task, sourceType) {
        const completedTask = {
            ...task,
            completed: true,
            sourceType: sourceType,
            completedAt: new Date().toLocaleDateString('ar-EG'),
            originalFolder: sourceType === 'folder' ? this.currentFolder.name : null
        };

        this.completedTasks.unshift(completedTask);
        this.saveAllData();
    }

    toggleCompletedTaskSelection(taskId) {
        if (this.selectedCompletedTasks.has(taskId)) {
            this.selectedCompletedTasks.delete(taskId);
        } else {
            this.selectedCompletedTasks.add(taskId);
        }
        this.renderCompletedTasks();
    }

    moveCompletedToActive() {
        if (this.selectedCompletedTasks.size === 0) {
            this.showNotification('لم تحدد أي مهام لنقلها');
            return;
        }

        const tasksToMove = this.completedTasks.filter(task => 
            this.selectedCompletedTasks.has(task.id)
        );

        let movedCount = 0;

        tasksToMove.forEach(task => {
            if (task.sourceType === 'folder') {
                const folder = this.folders.find(f => f.name === task.originalFolder);
                if (folder) {
                    folder.tasks.push({
                        ...task,
                        completed: false,
                        sourceType: undefined,
                        completedAt: undefined
                    });
                    movedCount++;
                }
            } else {
                this.notes.push({
                    ...task,
                    completed: false,
                    sourceType: undefined,
                    completedAt: undefined
                });
                movedCount++;
            }
        });

        this.completedTasks = this.completedTasks.filter(task => 
            !this.selectedCompletedTasks.has(task.id)
        );

        this.selectedCompletedTasks.clear();
        this.saveAllData();
        this.renderCompletedTasks();
        this.renderFolders();
        this.renderNotes();
        
        this.showNotification(`تم نقل ${movedCount} مهمة إلى الحالة النشطة`);
    }

    deleteSelectedCompleted() {
        if (this.selectedCompletedTasks.size === 0) return;

        if (confirm(`هل أنت متأكد من حذف ${this.selectedCompletedTasks.size} مهمة مكتملة؟`)) {
            this.completedTasks = this.completedTasks.filter(task => 
                !this.selectedCompletedTasks.has(task.id)
            );

            this.selectedCompletedTasks.clear();
            this.saveAllData();
            this.renderCompletedTasks();
        }
    }

    renderCompletedTasks() {
        const completedList = document.getElementById('completedList');
        
        if (this.completedTasks.length === 0) {
            completedList.innerHTML = `
                <div class="empty-state">
                    <p>لا توجد مهام مكتملة بعد</p>
                </div>
            `;
            return;
        }

        completedList.innerHTML = this.completedTasks.map(task => `
            <div class="completed-task-item ${this.selectedCompletedTasks.has(task.id) ? 'selected' : ''}">
                <div class="completed-task-checkbox ${this.selectedCompletedTasks.has(task.id) ? 'selected' : ''}" 
                     onclick="app.toggleCompletedTaskSelection(${task.id})">
                    ${this.selectedCompletedTasks.has(task.id) ? '✓' : ''}
                </div>
                <div class="completed-task-text">${task.text}</div>
                <div class="completed-task-source">
                    ${task.sourceType === 'folder' ? task.originalFolder : 'ملاحظة'}
                </div>
                <div class="note-date">${task.completedAt}</div>
            </div>
        `).join('');

        document.getElementById('totalCompleted').textContent = this.completedTasks.length;
        document.getElementById('selectedCompleted').textContent = this.selectedCompletedTasks.size;
    }

    // React Plan Methods
    loadReactPlan() {
        const reactPlan = this.folders.find(f => f.id === 'react-plan');
        if (reactPlan && reactPlan.tasks.length === 0) {
            const reactTasks = this.getReactPlanTasks();
            reactPlan.tasks = reactTasks;
            this.saveAllData();
        }
    }


getReactPlanTasks() {
    return [
        // Week 1
        { id: 1, text: '📅 أسبوع 1 — JavaScript مركّز (يومي 1–2 ساعة)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 2, text: 'let / const', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 3, text: 'arrow functions', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 4, text: 'callbacks', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 5, text: 'Promises و async/await', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 6, text: 'array methods: map, filter, reduce', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 7, text: 'spread / rest', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 8, text: 'destructuring', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 9, text: 'تمرين عملي: حل 15 مسألة صغيرة (array/object)، اصنع دوال تفكيك/تصفية لمصفوفة مهام', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },

        // Week 2
        { id: 10, text: '📅 أسبوع 2 — أساسيات React', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 11, text: 'create-react-app أو Vite', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 12, text: 'JSX', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 13, text: 'props', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 14, text: 'useState', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 15, text: 'التعامل مع الأحداث', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 16, text: 'render lists مع key', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 17, text: 'تمرين عملي: بناء To‑Do بسيط (إضافة، حذف، تمييز)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },

        // Week 3
        { id: 18, text: '📅 أسبوع 3 — Hooks ورفع الحالة', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 19, text: 'useEffect', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 20, text: 'useRef', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 21, text: 'controlled forms', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 22, text: 'رفع الحالة (lifting state)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 23, text: 'تمرير دوال عبر props', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 24, text: 'تمرين عملي: حسّن To‑Do — أضف فلتر (All / Active / Completed) واحفظ المهام في localStorage', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },

        // Week 4
        { id: 25, text: '📅 أسبوع 4 — مكوّنات قابلة لإعادة الاستخدام وCSS متقدّم', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 26, text: 'Component composition', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 27, text: 'separating presentational vs container components', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 28, text: 'CSS modules أو CSS-in-JS (اختياري)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 29, text: 'تمرين عملي: فكّر To‑Do إلى مكونات: AddTodo, TodoList, TodoItem, Header و استعمل props بوضوح', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },

        // Week 5
        { id: 30, text: '📅 أسبوع 5 — استدعاء بيانات وRouting', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 31, text: 'fetch / axios', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 32, text: 'التعامل مع loading وerrors', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 33, text: 'React Router (pages، params)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 34, text: 'تمرين عملي: أضف صفحة تفاصيل لمهمة، أو وصل التطبيق إلى json-server كمصدر بيانات وهمي', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },

        // Week 6
        { id: 35, text: '📅 أسبوع 6 — تحسين، اختبارات ونشر', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 36, text: 'useMemo / useCallback (متى ولماذا)', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 37, text: 'اختبار مكوّن بسيط بـ React Testing Library', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 38, text: 'نشر على Vercel / Netlify', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 39, text: 'كتابة README جذاب للمشاريع', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' },
        { id: 40, text: 'تمرين عملي: انشر المشروع، أضف ملف README يشرح tech stack والميزات وكيفية التشغيل', completed: false, createdAt: '', folderId: 'react-plan', folderName: 'خطة تعلم React' }
    ];
}


    // Utility Methods
    showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.innerHTML = `
            <span>${message}</span>
        `;

        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    updateStats() {
        document.getElementById('totalNotes').textContent = this.notes.length;
        document.getElementById('completedNotes').textContent = this.notes.filter(note => note.completed).length;
    }

    // حفظ كل البيانات في localStorage
    saveAllData() {
        localStorage.setItem('notes', JSON.stringify(this.notes));
        localStorage.setItem('folders', JSON.stringify(this.folders));
        localStorage.setItem('completedTasks', JSON.stringify(this.completedTasks));
    }

    // مسح كل البيانات
    clearAllData() {
        if (confirm('هل أنت متأكد من مسح كل البيانات؟')) {
            localStorage.clear();
            this.loadFromLocalStorage();
            this.initializeApp();
            this.showNotification('تم مسح جميع البيانات');
        }
    }
}

// Initialize the app
const app = new TodoApp();

// إضافة زر مسح البيانات لواجهة المستخدم (اختياري)
document.addEventListener('DOMContentLoaded', function() {
    const clearBtn = document.createElement('button');
    clearBtn.textContent = 'مسح كل البيانات';
    clearBtn.className = 'clear-all-btn';
    clearBtn.onclick = () => app.clearAllData();
    document.body.appendChild(clearBtn);
});
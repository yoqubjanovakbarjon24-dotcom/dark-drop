
const board = document.getElementById("boardContainer");
const modal = document.getElementById("taskModal");
const form = document.getElementById("taskForm");
const search = document.getElementById("searchInput");

let tasks = [];
let columns = [
    { id: "todo", name: "To Do" },
    { id: "progress", name: "In Progress" },
    { id: "done", name: "Completed" }
];
let editId = null;
let draggedId = null;

function saveBoard() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    localStorage.setItem("columns", JSON.stringify(columns));
}

function loadBoard() {
    let savedTasks = localStorage.getItem("tasks");
    let savedColumns = localStorage.getItem("columns");

    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    } else {
        document.querySelectorAll(".task-card").forEach(card => {
            tasks.push({
                id: Date.now() + Math.random(),
                name: card.querySelector("h4").innerText,
                description: card.querySelector("p").innerText,
                category: card.querySelector(".task-category").innerText,
                priority: card.querySelector(".priority").innerText,
                date: card.querySelector(".task-card-footer span").innerText,
                status: card.closest(".task-list").dataset.status
            });
        });
    }

    if (savedColumns) {
        columns = JSON.parse(savedColumns);
    }

    renderBoard();
}

function renderBoard() {
    board.innerHTML = "";

    for (let column of columns) {
        let columnElement = document.createElement("div");
        columnElement.className = "board-column";
        columnElement.dataset.column = column.id;

        columnElement.innerHTML = `
            <div class="column-header">
                <div class="column-title">
                    <span class="column-indicator ${column.id === "todo" ? "todo-indicator" : column.id === "progress" ? "progress-indicator" : "done-indicator"}"></span>
                    <h3>${column.name}</h3>
                    <span class="task-count">0</span>
                </div>
                <button class="column-menu">+</button>
            </div>
            <div class="task-list" data-status="${column.id}"></div>
            <button class="add-task-column">+ Add a task</button>
        `;

        board.appendChild(columnElement);
    }

    tasks.forEach(task => {
        let list = board.querySelector(`[data-status="${task.status}"]`);
        if (!list) return;

        let card = document.createElement("article");
        card.className = "task-card";
        card.draggable = true;
        card.dataset.id = task.id;

        let category = task.category.toLowerCase();
        let priority = task.priority.toLowerCase();

        card.innerHTML = `
            <div class="task-card-top">
                <span class="task-category ${category}">${task.category}</span>
                <button class="card-menu">•••</button>
            </div>
            <h4>${task.name}</h4>
            <p>${task.description}</p>
            <div class="task-card-footer">
                <span>${task.date || "No deadline"}</span>
                <span class="priority ${priority}">${task.priority}</span>
            </div>
        `;

        list.appendChild(card);
    });

    updateStatistics();
    updateCounts();
}

function updateStatistics() {
    document.getElementById("totalTasks").innerText = tasks.length;
    document.getElementById("completedTasks").innerText =
        tasks.filter(task => task.status === "done").length;
    document.getElementById("progressTasks").innerText =
        tasks.filter(task => task.status === "progress").length;
    document.getElementById("pendingTasks").innerText =
        tasks.filter(task => task.status === "todo").length;
}

function updateCounts() {
    document.querySelectorAll(".board-column").forEach(column => {
        let count = column.querySelectorAll(".task-card").length;
        column.querySelector(".task-count").innerText = count;
    });
}

function openModal(task = null, status = "todo") {
    modal.classList.add("show");
    form.reset();
    editId = null;

    document.getElementById("taskStatus").value = status;

    if (task) {
        editId = task.id;
        document.getElementById("modalTitle").innerText = "Edit Task";
        document.getElementById("taskName").value = task.name;
        document.getElementById("taskDescription").value = task.description;
        document.getElementById("taskCategory").value = task.category;
        document.getElementById("taskPriority").value = task.priority;
        document.getElementById("taskDate").value = task.date || "";
        document.getElementById("taskStatus").value = task.status;
    } else {
        document.getElementById("modalTitle").innerText = "Create New Task";
    }
}

function closeModal() {
    modal.classList.remove("show");
}

form.addEventListener("submit", function(event) {
    event.preventDefault();

    let newTask = {
        id: editId || Date.now(),
        name: document.getElementById("taskName").value,
        description: document.getElementById("taskDescription").value,
        category: document.getElementById("taskCategory").value,
        priority: document.getElementById("taskPriority").value,
        date: document.getElementById("taskDate").value,
        status: document.getElementById("taskStatus").value
    };

    if (editId) {
        tasks = tasks.map(task => task.id === editId ? newTask : task);
    } else {
        tasks.push(newTask);
    }

    saveBoard();
    renderBoard();
    closeModal();
    showToast("Task saved successfully!");
});

document.getElementById("addTaskButton").addEventListener("click", function() {
    openModal();
});

document.getElementById("addColumnButton").addEventListener("click", function() {
    let name = prompt("Enter column name:");

    if (name && name.trim()) {
        let id = "column-" + Date.now();
        columns.push({ id: id, name: name.trim() });
        saveBoard();
        renderBoard();
        showToast("New column created!");
    }
});

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

board.addEventListener("click", function(event) {
    let column = event.target.closest(".board-column");

    if (event.target.classList.contains("add-task-column") ||
        event.target.classList.contains("column-menu")) {
        openModal(null, column.dataset.column);
    }

    let card = event.target.closest(".task-card");

    if (card && event.target.classList.contains("card-menu")) {
        let choice = prompt("1 - Edit task, 2 - Delete task");

        let task = tasks.find(item => item.id == card.dataset.id);

        if (choice === "1") openModal(task);
        if (choice === "2") {
            tasks = tasks.filter(item => item.id != card.dataset.id);
            saveBoard();
            renderBoard();
            showToast("Task deleted!");
        }
    }
});

board.addEventListener("dragstart", function(event) {
    let card = event.target.closest(".task-card");
    if (!card) return;

    draggedId = card.dataset.id;
    card.classList.add("dragging");
});

board.addEventListener("dragend", function(event) {
    let card = event.target.closest(".task-card");
    if (card) card.classList.remove("dragging");

    document.querySelectorAll(".task-list").forEach(list => {
        list.classList.remove("drag-over");
    });
});

board.addEventListener("dragover", function(event) {
    let list = event.target.closest(".task-list");
    if (!list) return;

    event.preventDefault();
    list.classList.add("drag-over");
});

board.addEventListener("dragleave", function(event) {
    let list = event.target.closest(".task-list");
    if (list && !list.contains(event.relatedTarget)) {
        list.classList.remove("drag-over");
    }
});

board.addEventListener("drop", function(event) {
    event.preventDefault();

    let list = event.target.closest(".task-list");
    if (!list || !draggedId) return;

    let task = tasks.find(item => item.id == draggedId);

    if (task) {
        task.status = list.dataset.status;
        saveBoard();
        renderBoard();
    }

    draggedId = null;
    showToast("Task moved successfully!");
});

search.addEventListener("input", function() {
    let value = search.value.toLowerCase();

    document.querySelectorAll(".task-card").forEach(card => {
        let name = card.querySelector("h4").innerText.toLowerCase();
        card.style.display = name.includes(value) ? "block" : "none";
    });
});

document.getElementById("saveButton").addEventListener("click", function() {
    saveBoard();
    showToast("Your board has been saved!");
});

function showToast(message) {
    let toast = document.getElementById("toast");
    toast.innerText = message;
    toast.classList.add("show");

    setTimeout(function() {
        toast.classList.remove("show");
    }, 2500);
}

modal.addEventListener("click", function(event) {
    if (event.target === modal) closeModal();
});

loadBoard();
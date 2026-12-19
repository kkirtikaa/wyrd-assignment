// LOAD TASK DATA & STATE


let baseTasks = [];
let allTasks = [];
let todayDate = "";
let peopleMap = {};

let currentState = "normal"; 
let selectedStatus = "in_progress";
let selectedClient = null;

const priorityOrder = {
    urgent: 1,
    high: 2,
    normal: 3,
    low: 4
};

// GET HTML ELEMENTS


const rows = document.getElementById("rows");
const listHeading = document.getElementById("listHeading");
const headerSummary = document.getElementById("headerSummary");
const statusButtons = document.querySelectorAll(".status-box");
const stateButtons = document.querySelectorAll(".state-btn");
const themeToggle = document.getElementById("themeToggle");



//  LOAD JSON FILES


async function loadTasks() {
    try {
        const [workRes, peopleRes] = await Promise.all([
            fetch("./data/work-items.json"),
            fetch("./data/people-and-clients.json")
        ]);

        if (!workRes.ok) {
            throw new Error("Could not load work-items.json");
        }

        const data = await workRes.json();
        baseTasks = data.items || [];
        todayDate = data.today || "";

        // Map owner initials 
        if (peopleRes.ok) {
            const pData = await peopleRes.json();
            const people = pData.people || pData.owners || {};
            if (Array.isArray(people)) {
                people.forEach(p => {
                    if (p.initials && p.name) peopleMap[p.initials] = p.name;
                });
            } else {
                Object.entries(people).forEach(([key, val]) => {
                    peopleMap[key] = typeof val === "string" ? val : (val.name || key);
                });
            }
        }

        // Show today's date from JSON
        document.getElementById("currentDate").textContent =
            "Today: " + todayDate;

        applyDataState("normal");

    } catch (error) {
        console.error("Error loading tasks:", error);
        rows.innerHTML = `
            <tr>
                <td colspan="9">Unable to load task data.</td>
            </tr>
        `;
    }
}



// APPLY DATA STATE (NORMAL / EMPTY / OVERLOADED)

function applyDataState(state) {
    currentState = state;

    if (state === "empty") {
        allTasks = [];
    } else if (state === "overloaded") {
        // 5x the normal data
        allTasks = [];
        for (let i = 0; i < 5; i++) {
            baseTasks.forEach(task => {
                allTasks.push({
                    ...task,
                    id: i === 0 ? task.id : `${task.id}-${i + 1}`
                });
            });
        }
    } else {
        allTasks = [...baseTasks];
    }

    const clientCount = new Set(allTasks.map(t => t.client)).size;
    headerSummary.textContent = allTasks.length === 0
        ? "0 items"
        : `${allTasks.length} items across ${clientCount} clients`;

    updateStatusCounts();
    displayTasks();
}


// UPDATE STATUS BUTTON COUNTS


function updateStatusCounts() {
    let tasks = selectedClient
        ? allTasks.filter(task =>
            task.client.toLowerCase() === selectedClient.toLowerCase()
        )
        : allTasks;

    document.getElementById("inProgressCount").textContent =
        tasks.filter(task => task.status === "in_progress").length;

    document.getElementById("toDoCount").textContent =
        tasks.filter(task => task.status === "todo").length;

    document.getElementById("clientReviewCount").textContent =
        tasks.filter(task => task.status === "client_review").length;

    document.getElementById("doneCount").textContent =
        tasks.filter(task => task.status === "done").length;

    document.getElementById("blockedCount").textContent =
        tasks.filter(task => task.status === "blocked").length;
}
// DISPLAY TASKS IN TABLE

function displayTasks() {
    
    let filteredTasks = selectedClient
        ? allTasks.filter(task =>
            task.client.toLowerCase() === selectedClient.toLowerCase()
        )
        : [...allTasks];

    if (selectedStatus !== "all") {
        filteredTasks = filteredTasks.filter(task =>
            task.status === selectedStatus
        );
    }


    filteredTasks.sort((a, b) => {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    const statusNames = {
        all: "All Jobs",
        in_progress: "In Progress",
        todo: "To Do",
        client_review: "Client Review",
        done: "Done",
        blocked: "Blocked"
    };

    const heading = statusNames[selectedStatus];

    listHeading.textContent = selectedClient
        ? `${selectedClient} - ${heading}`
        : heading;

    if (filteredTasks.length === 0) {
        rows.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center; padding: 30px;">
                    No work items found for this view.
                </td>
            </tr>
        `;
        return;
    }

    rows.innerHTML = filteredTasks.map(task => {
        const isOverdue = todayDate && task.due < todayDate && task.status !== "done";
        const dueCell = isOverdue
            ? `<span class="overdue-date">${task.due} (Overdue)</span>`
            : task.due;

        const ownersHtml = task.owners.map(initials => {
            const fullName = peopleMap[initials] || initials;
            return `<span class="owner-badge" title="${fullName}">${initials}</span>`;
        }).join("");

        return `
        <tr class="priority-${task.priority}">
            <td>${task.id}</td>
            <td>${task.title}</td>
            <td>${task.client}</td>
            <td>${task.brand}</td>
            <td>${task.type}</td>
            <td>${formatStatus(task.status)}</td>
            <td>${formatPriority(task.priority)}</td>
            <td>${ownersHtml}</td>
            <td>${dueCell}</td>
        </tr>
        `;
    }).join("");
}


// FORMAT STATUS AND PRIORITY


function formatStatus(status) {
    const names = {
        in_progress: "In Progress",
        todo: "To Do",
        client_review: "Client Review",
        done: "Done",
        blocked: "Blocked"
    };
    return names[status] || status;
}

function formatPriority(priority) {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
}

// STATUS, STATE & THEME EVENTS


statusButtons.forEach(button => {
    button.addEventListener("click", function () {
        selectedStatus = this.dataset.filter;
        statusButtons.forEach(btn => btn.classList.remove("active"));
        this.classList.add("active");
        displayTasks();
    });
});

stateButtons.forEach(button => {
    button.addEventListener("click", function () {
        stateButtons.forEach(btn => btn.classList.remove("active"));
        this.classList.add("active");
        applyDataState(this.dataset.state);
    });
});

themeToggle.addEventListener("click", function () {
    document.body.classList.toggle("dark-theme");
    const isDark = document.body.classList.contains("dark-theme");
    themeToggle.textContent = isDark ? "Light Mode" : "Dark Mode";
});



// SIDEBAR DROPDOWN FUNCTIONALITY


function showSection(buttonId, contentId) {
    const button = document.getElementById(buttonId);
    const content = document.getElementById(contentId);

    button.addEventListener("click", function () {
        const isAlreadyOpen = content.classList.contains("active");

        document.querySelectorAll(".sidebar .content").forEach(section => {
            section.classList.remove("active");
        });

        if (!isAlreadyOpen) {
            content.classList.add("active");
        }
    });
}

showSection("allWorkBtn", "allWork");
showSection("clientsBtn", "clients");
showSection("internalBtn", "internal");


//  ALL WORK BUTTON & CLIENT FILTER


document.getElementById("allWorkBtn").addEventListener("dblclick", function () {
    selectedClient = null;
    selectedStatus = "all";
    statusButtons.forEach(btn => btn.classList.remove("active"));
    updateStatusCounts();
    displayTasks();
});

document.querySelectorAll("#clients p").forEach(client => {
    client.style.cursor = "pointer";
    client.addEventListener("click", function () {
        selectedClient = this.textContent.trim();
        selectedStatus = "all";
        statusButtons.forEach(btn => btn.classList.remove("active"));
        updateStatusCounts();
        displayTasks();
    });
});

// START THE APPLICATION


loadTasks();
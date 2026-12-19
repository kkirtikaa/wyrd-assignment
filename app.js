
function showSection(buttonId, contentId) {

    const button = document.getElementById(buttonId);
    const content = document.getElementById(contentId);

    console.log("Button:", buttonId, button);
    console.log("Content:", contentId, content);

    if (!button || !content) {
        console.error("Button or content ID not found!");
        return;
    }

    button.addEventListener("click", function () {

        const isOpen = content.classList.contains("active");

        document.querySelectorAll(".sidebar .content").forEach(item => {
            item.classList.remove("active");
        });

        if (!isOpen) {
            content.classList.add("active");
        }
    });
}



// =====================================
// 2. UPDATE HEADER DATE
// =====================================

function updateHeaderDate() {
    const date = new Date();

    document.getElementById("headerDay").textContent =
        date.getDate();

    document.getElementById("headerMonth").textContent =
        date.toLocaleString("en-US", { month: "long" }).toUpperCase();

    document.getElementById("headerWeekday").textContent =
        date.toLocaleString("en-US", { weekday: "long" }).toUpperCase();

    const currentDate = document.getElementById("currentDate");

    if (currentDate) {
        currentDate.textContent = date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }
}


// =====================================
// 3. HELPER FUNCTIONS
// =====================================

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// Use local date instead of UTC date
function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// =====================================
// 4. LOAD PROJECTS FROM JSON
// =====================================

async function loadProjects() {
    const tableBody = document.getElementById("rows");

    try {
        const response = await fetch("data/work-items.json");

        if (!response.ok) {
            throw new Error("Could not load data/work-items.json");
        }

        const data = await response.json();

        if (!Array.isArray(data.items)) {
            throw new Error("Your JSON file must contain an items array.");
        }

        initializeDashboard(data.items, data.today);

    } catch (error) {
        console.error("Error loading projects:", error);

        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9">
                        Unable to load projects. Please check
                        data/work-items.json and its file path.
                    </td>
                </tr>
            `;
        }
    }
}


// =====================================
// 5. DASHBOARD FUNCTIONALITY
// =====================================

function initializeDashboard(projects, todayValue) {

    const today = todayValue || getToday();

    const statusLabels = {
        todo: "To Do",
        in_progress: "In Progress",
        client_review: "Client Review",
        blocked: "Blocked",
        done: "Done"
    };

    const priorityOrder = {
        urgent: 1,
        high: 2,
        normal: 3,
        medium: 3,
        low: 4
    };


    // =================================
    // FILTER PROJECTS
    // =================================

    function getProjects(category) {
        let filteredProjects = [...projects];

        if (category === "due") {
            filteredProjects = projects.filter(project =>
                project.due &&
                project.due <= today &&
                project.status !== "done"
            );
        }

        else if (category === "todo") {
            filteredProjects = projects.filter(project =>
                project.status === "todo"
            );
        }

        else if (category === "in_progress") {
            filteredProjects = projects.filter(project =>
                project.status === "in_progress"
            );
        }

        else if (category === "all") {
            filteredProjects = [...projects];
        }

        return filteredProjects.sort((a, b) => {
            const priorityA = priorityOrder[a.priority] || 99;
            const priorityB = priorityOrder[b.priority] || 99;

            return priorityA - priorityB;
        });
    }


    // =================================
    // UPDATE FOUR STATUS COUNTS
    // =================================

    function updateCounts() {
        document.getElementById("allCount").textContent =
            projects.length;

        document.getElementById("dueCount").textContent =
            getProjects("due").length;

        document.getElementById("todoCount").textContent =
            getProjects("todo").length;

        document.getElementById("progressCount").textContent =
            getProjects("in_progress").length;
    }


    // =================================
    // DISPLAY PROJECTS IN YOUR TABLE
    // =================================

    function renderProjects(category) {
        const tableBody = document.getElementById("rows");
        const listHeading = document.getElementById("listHeading");

        if (!tableBody) return;

        const filteredProjects = getProjects(category);

        const headings = {
            all: "All Jobs",
            due: "Due Jobs",
            todo: "To Do Jobs",
            in_progress: "In Progress Jobs"
        };

        listHeading.textContent = headings[category] || "All Jobs";

        if (filteredProjects.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="empty-results">
                        No projects found in this category.
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filteredProjects.map(project => {

            const task = project.task || project.title || "";
            const owners = Array.isArray(project.owners)
                ? project.owners.join(", ")
                : (project.owners || "");

            const status = statusLabels[project.status] ||
                project.status || "";

            return `
                <tr class="${project.status === "done" ? "is-done" : ""}">
                    <td class="id">
                        ${escapeHtml(project.id)}
                    </td>

                    <td class="title">
                        ${escapeHtml(task)}
                    </td>

                    <td class="client">
                        ${escapeHtml(project.client)}
                    </td>

                    <td class="brand-cell">
                        ${escapeHtml(project.brand)}
                    </td>

                    <td class="type">
                        ${escapeHtml(project.type)}
                    </td>

                    <td>
                        <span class="status ${escapeHtml(project.status)}">
                            ${escapeHtml(status)}
                        </span>
                    </td>

                    <td>
                        <span class="priority ${escapeHtml(project.priority)}">
                            ${escapeHtml(project.priority)}
                        </span>
                    </td>

                    <td class="owners">
                        ${escapeHtml(owners)}
                    </td>

                    <td class="due">
                        ${escapeHtml(project.due)}
                    </td>
                </tr>
            `;
        }).join("");
    }


    // =================================
    // CLICKABLE STATUS BOXES
    // =================================

    const statusBoxes = document.querySelectorAll(".status-box");

    statusBoxes.forEach(box => {
        box.addEventListener("click", function () {

            const category = this.dataset.filter;

            statusBoxes.forEach(item => {
                item.classList.remove("active");
                item.setAttribute("aria-pressed", "false");
            });

            this.classList.add("active");
            this.setAttribute("aria-pressed", "true");

            renderProjects(category);
        });
    });


    // =================================
    // INITIAL DASHBOARD
    // =================================

    updateCounts();

    const allBox = document.querySelector(
        '.status-box[data-filter="all"]'
    );

    if (allBox) {
        allBox.classList.add("active");
        allBox.setAttribute("aria-pressed", "true");
    }

    renderProjects("all");

    document.getElementById("subtitle").textContent =
        `${projects.length} projects in your workspace`;
}


// =====================================
// 6. START EVERYTHING
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    showSection("allWorkBtn", "allWork");
    showSection("clientsBtn", "clients");
    showSection("internalBtn", "internal");

    updateHeaderDate();

    loadProjects();

});

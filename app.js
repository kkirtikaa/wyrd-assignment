// Sidebar dropdowns
function showSection(buttonId, contentId) {

    const button = document.getElementById(buttonId);
    const content = document.getElementById(contentId);

    button.addEventListener("click", function () {

        // Close all dropdowns first
        document.querySelectorAll(".dropdown-content").forEach(item => {
            item.classList.remove("show");
        });

        // Open the clicked dropdown if it was closed
        if (!content.classList.contains("show")) {
            content.classList.add("show");
        }
    });
}

showSection("allWorkBtn", "allWorkMenu");
showSection("clientsBtn", "clientsMenu");
showSection("internalBtn", "internalMenu");


// Current date
const date = new Date();

document.getElementById("currentDate").textContent =
    date.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });


// Load jobs
async function main() {

    const res = await fetch("data/work-items.json");
    const { today, items } = await res.json();

    const rows = document.getElementById("rows");

    const clients = [...new Set(items.map(item => item.client))];

    document.getElementById("subtitle").textContent =
        `${items.length} items across ${clients.length} clients`;

    document.getElementById("client-links").innerHTML =
        clients.map(client =>
            `<a href="#">${escapeHtml(client)}</a>`
        ).join("");


    // Calculate box counts
    document.getElementById("allCount").textContent = items.length;

    document.getElementById("dueCount").textContent =
        items.filter(item =>
            item.status !== "done" && item.due < today
        ).length;

    document.getElementById("todoCount").textContent =
        items.filter(item => item.status === "todo").length;

    document.getElementById("progressCount").textContent =
        items.filter(item => item.status === "in_progress").length;


    // Priority order
    const priorityOrder = {
        urgent: 1,
        high: 2,
        medium: 3,
        low: 4
    };


    // Function to display jobs
    function displayJobs(filter, heading) {

        let filteredItems = items.filter(item => {

            if (filter === "all") return true;

            if (filter === "due") {
                return item.status !== "done" && item.due < today;
            }

            return item.status === filter;
        });

        // Sort by priority
        filteredItems.sort((a, b) => {
            const aPriority =
                priorityOrder[(a.priority || "").toLowerCase()] ?? 99;

            const bPriority =
                priorityOrder[(b.priority || "").toLowerCase()] ?? 99;

            return aPriority - bPriority;
        });

        document.getElementById("listHeading").textContent = heading;

        rows.innerHTML = filteredItems.length
            ? filteredItems.map(item => renderRow(item, today)).join("")
            : `<tr><td colspan="9">No jobs found.</td></tr>`;
    }


    // Show all jobs initially
    displayJobs("all", "All Jobs");


    // Click dashboard boxes
    document.querySelectorAll(".status-box").forEach(button => {

        button.addEventListener("click", function () {

            document.querySelectorAll(".status-box").forEach(box => {
                box.classList.remove("active");
            });

            this.classList.add("active");

            const filter = this.dataset.filter;

            const heading = this.querySelector("p").textContent;

            displayJobs(filter, heading);
        });

    });

}

main();
// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>
      <td class="title">${escapeHtml(item.title)}</td>
      <td class="client">${escapeHtml(item.client)}</td>
      <td class="brand-cell">${escapeHtml(item.brand)}</td>
      <td class="type">${escapeHtml(item.type)}</td>
      <td><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${STATUS_LABELS[item.status]}</span></td>
      <td><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}">${formatDue(item.due)}</td>
    </tr>`;
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");
  document.getElementById("rows").innerHTML = items.map((item) => renderRow(item, today)).join("");
}

main();

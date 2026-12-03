// Campus Lost & Found - New Version
// Firebase project/config retained from the existing website.
const firebaseConfig = {
  apiKey: "AIzaSyCoFYTIZnVhyK76b5ipzsXiZzhTf1evWAI",
  authDomain: "campus-lost-and-found-649d4.firebaseapp.com",
  projectId: "campus-lost-and-found-649d4",
  storageBucket: "campus-lost-and-found-649d4.firebasestorage.app",
  messagingSenderId: "927874841032",
  appId: "1:927874841032:web:9a8090beb5b1b03a03a8fd"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const $ = (id) => document.getElementById(id);
const loadingScreen = $("loading-screen");
const landingPage = $("landing-page");
const authContainer = $("auth-container");
const appShell = $("app-shell");
const loginSection = $("login-section");
const registerSection = $("register-section");
const dashboardView = $("dashboard-view");
const reportsView = $("reports-view");
const reportForm = $("reportForm");
const reportMessage = $("formMessage");
const itemsList = $("itemsList");
const editModal = $("edit-modal");
let reports = [];
let reportsUnsubscribe = null;
let currentUser = null;
let editingReportId = null;

function showScreen(screen) {
  landingPage.hidden = screen !== "landing";
  authContainer.hidden = screen !== "auth";
  appShell.hidden = screen !== "app";
  loadingScreen.hidden = true;
}

function showAuth(mode) {
  loginSection.hidden = mode !== "login";
  registerSection.hidden = mode !== "register";
  $("login-message").textContent = "";
  $("register-message").textContent = "";
  showScreen("auth");
}

function showAppView(view) {
  dashboardView.hidden = view !== "dashboard";
  reportsView.hidden = view !== "reports";
  if (view === "reports") displayReports();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("landing-login").addEventListener("click", () => showAuth("login"));
$("landing-register").addEventListener("click", () => showAuth("register"));
$("hero-get-started").addEventListener("click", () => showAuth("register"));
$("hero-learn-more").addEventListener("click", () => {
  const info = $("how-it-works");
  info.hidden = false;
  info.scrollIntoView({ behavior: "smooth" });
});
$("open-report-form").addEventListener("click", () => {
  const form = $("reportSection");
  form.hidden = !form.hidden;
  if (!form.hidden) {
    form.scrollIntoView({ behavior: "smooth" });
  }
});
$("back-to-home").addEventListener("click", () => showScreen("landing"));
$("show-register").addEventListener("click", () => showAuth("register"));
$("show-login").addEventListener("click", () => showAuth("login"));
$("view-reports-button").addEventListener("click", () => showAppView("reports"));
$("back-dashboard-button").addEventListener("click", () => showAppView("dashboard"));

function updateDashboard() {
  $("total-reports").textContent = reports.length;
  $("lost-reports").textContent = reports.filter(r => r.type === "Lost").length;
  $("found-reports").textContent = reports.filter(r => r.type === "Found").length;
 $("my-reports").textContent = reports.filter(r => r.status === "Returned").length;
}

function startReportsListener() {
  if (reportsUnsubscribe) reportsUnsubscribe();
  reportsUnsubscribe = db.collection("reports").onSnapshot(snapshot => {
    reports = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
    reports.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    updateDashboard();
    displayReports();
  }, error => {
    console.error("Firebase reports listener error:", error);
    itemsList.innerHTML = '<p class="empty-state">Reports could not be loaded. Please refresh and try again.</p>';
  });
}

function createTextElement(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function openDetails(item) {
  const overlay = document.createElement("div");
  overlay.className = "modal-backdrop";
  const modal = document.createElement("div");
  modal.className = "modal-card";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  const top = document.createElement("div");
  top.className = "modal-heading";
  top.appendChild(createTextElement("h2", "Item Details"));
  const close = createTextElement("button", "×", "icon-button");
  close.type = "button";
  close.setAttribute("aria-label", "Close details");
  close.addEventListener("click", () => overlay.remove());
  top.appendChild(close);
  modal.appendChild(top);
  const details = document.createElement("div");
  [["Item Name", item.name], ["Type", item.type], ["Category", item.category], ["Location", item.location], ["Date", item.date], ["Description", item.description], ["Contact", item.contact], ["Status", item.status || "Active"]].forEach(([label, value]) => {
    const p = document.createElement("p");
    const strong = createTextElement("strong", label + ": ");
    p.append(strong, document.createTextNode(value || "Not provided"));
    details.appendChild(p);
  });
  modal.appendChild(details);
  overlay.appendChild(modal);
  overlay.addEventListener("click", e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

function closeOpenMenus(except) {
  document.querySelectorAll(".more-menu").forEach(menu => {
    if (menu !== except) menu.hidden = true;
  });
}

function displayReports() {
  if (!itemsList) return;
  itemsList.replaceChildren();
  const searchText = $("searchInput").value.trim().toLowerCase();
  const selectedType = $("typeFilter").value;
  const selectedCategory = $("categoryFilter").value;
  const filtered = reports.filter(item => {
    const searchable = [item.name, item.description, item.location].join(" ").toLowerCase();
    return searchable.includes(searchText)
      && (selectedType === "All" || item.type === selectedType)
      && (selectedCategory === "All" || item.category === selectedCategory);
  });
  if (!filtered.length) {
    itemsList.appendChild(createTextElement("p", reports.length ? "No matching items found." : "No reports yet. Be the first to report an item!", "empty-state"));
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.appendChild(createTextElement("h3", item.type === "Lost" ? "Lost Item" : "Found Item"));

    // Three-dot menu is shown only to the owner of reports created with the new version.
    if (currentUser) {
      const wrap = document.createElement("div");
      wrap.className = "more-wrap";
      const more = createTextElement("button", "⋮", "more-button");
      more.type = "button";
      more.setAttribute("aria-label", "Report options");
      more.setAttribute("aria-expanded", "false");
      const menu = document.createElement("div");
      menu.className = "more-menu";
      menu.hidden = true;
      const edit = createTextElement("button", "Edit Report");
      edit.type = "button";
      edit.addEventListener("click", () => { menu.hidden = true; openEditModal(item); });
      const del = createTextElement("button", "Delete Report", "delete-action");
      del.type = "button";
      del.addEventListener("click", async () => {
        menu.hidden = true;
        if (!confirm("Are you sure you want to delete this report? This action cannot be undone.")) return;
        try {
          await db.collection("reports").doc(item.id).delete();
        } catch (error) {
          console.error("Delete report error:", error);
          alert("Could not delete this report. Please check your connection and try again.");
        }
      });
      menu.append(edit, del);
      more.addEventListener("click", () => {
        const willOpen = menu.hidden;
        closeOpenMenus(menu);
        menu.hidden = !willOpen;
        more.setAttribute("aria-expanded", String(willOpen));
      });
      wrap.append(more, menu);
      card.appendChild(wrap);
    }

    card.append(
      createTextElement("p", "Item: " + (item.name || "Unnamed Item")),
      createTextElement("p", "Category: " + (item.category || "Other")),
      createTextElement("p", "Location: " + (item.location || "Not provided")),
      createTextElement("p", "Date: " + (item.date || "Not provided"))
    );
    const status = createTextElement("span", item.status || "Active", "status-pill" + (item.status === "Returned" ? " status-returned" : ""));
    card.appendChild(status);
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const details = createTextElement("button", "View Details", "btn btn-outline");
    details.type = "button";
    details.addEventListener("click", () => openDetails(item));
    actions.appendChild(details);
    if (item.status !== "Returned") {
      const returned = createTextElement("button", "Mark as Returned", "btn");
      returned.type = "button";
      returned.addEventListener("click", async () => {
        if (!confirm("Mark this item as returned?")) return;
        try {
          await db.collection("reports").doc(item.id).update({ status: "Returned" });
        } catch (error) {
          console.error("Mark returned error:", error);
          alert("Could not update the report. Please try again.");
        }
      });
      actions.appendChild(returned);
    }
    card.appendChild(actions);
    itemsList.appendChild(card);
  });
}

function openEditModal(item) {
  if (!currentUser || item.createdBy !== currentUser.uid) {
    alert("You can edit only your own reports.");
    return;
  }
  editingReportId = item.id;
  $("edit-type").value = item.type || "Lost";
  $("edit-name").value = item.name || "";
  $("edit-category").value = item.category || "Other";
  $("edit-location").value = item.location || "";
  $("edit-date").value = item.date || "";
  $("edit-contact").value = item.contact || "";
  $("edit-description").value = item.description || "";
  $("edit-message").textContent = "";
  editModal.hidden = false;
}
function closeEditModal() { editModal.hidden = true; editingReportId = null; }
$("close-edit-modal").addEventListener("click", closeEditModal);
$("cancel-edit").addEventListener("click", closeEditModal);
editModal.addEventListener("click", e => { if (e.target === editModal) closeEditModal(); });
$("edit-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!editingReportId || !currentUser) return;
  const existing = reports.find(r => r.id === editingReportId);
  if (!existing || existing.createdBy !== currentUser.uid) {
    $("edit-message").textContent = "You can edit only your own reports.";
    return;
  }
  const updates = {
    type: $("edit-type").value,
    name: $("edit-name").value.trim(),
    category: $("edit-category").value,
    location: $("edit-location").value.trim(),
    date: $("edit-date").value,
    contact: $("edit-contact").value.trim(),
    description: $("edit-description").value.trim()
  };
  if (Object.values(updates).some(value => !value)) {
    $("edit-message").textContent = "Please fill in all fields.";
    return;
  }
  try {
    await db.collection("reports").doc(editingReportId).update(updates);
    closeEditModal();
  } catch (error) {
    console.error("Edit report error:", error);
    $("edit-message").textContent = "Could not save changes. Check that the updated Firestore Rules are published.";
  }
});

reportForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;
  const newReport = {
    id: Date.now().toString(),
    type: $("itemType").value,
    name: $("itemName").value.trim(),
    category: $("itemCategory").value,
    location: $("itemLocation").value.trim(),
    date: $("itemDate").value,
    contact: $("itemContact").value.trim(),
    description: $("itemDescription").value.trim(),
    status: "Active",
    createdBy: currentUser.uid
  };
  if (Object.entries(newReport).some(([key, value]) => key !== "id" && key !== "status" && key !== "createdBy" && !value)) {
    reportMessage.textContent = "Please fill in all required fields.";
    return;
  }
  const submitButton = reportForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";
  try {
    await db.collection("reports").add(newReport);
    reportForm.reset();
    reportMessage.textContent = "Report submitted successfully!";
    setTimeout(() => { reportMessage.textContent = ""; }, 4000);
  } catch (error) {
    console.error("Submit report error:", error);
    reportMessage.textContent = "Could not submit report. Publish the updated Firestore Rules, then try again.";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Submit Report";
  }
});

$("searchInput").addEventListener("input", displayReports);
$("typeFilter").addEventListener("change", displayReports);
$("categoryFilter").addEventListener("change", displayReports);
document.addEventListener("click", event => {
  if (!event.target.closest(".more-wrap")) closeOpenMenus(null);
});

// Registration: same fields, email verification and profile storage as before.
$("register-form").addEventListener("submit", async event => {
  event.preventDefault();
  const name = $("register-name").value.trim();
  const email = $("register-email").value.trim();
  const password = $("register-password").value;
  const course = $("register-course").value.trim();
  const branch = $("register-branch").value.trim();
  const message = $("register-message");
  const button = event.submitter;
  if (button) { button.disabled = true; button.textContent = "Creating account..."; }
  try {
    const result = await auth.createUserWithEmailAndPassword(email, password);
    await result.user.updateProfile({ displayName: name });
    await db.collection("users").doc(result.user.uid).set({ fullName: name, email, course, branch });
    await result.user.sendEmailVerification();
    message.textContent = "Registration successful! Please verify your email, then log in.";
    await auth.signOut();
    $("register-form").reset();
    showAuth("login");
    $("login-message").textContent = "Registration successful! Please verify your email before logging in.";
  } catch (error) {
    console.error("Registration error:", error);
    message.textContent = error.message;
  } finally {
    if (button) { button.disabled = false; button.textContent = "Register"; }
  }
});

$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("login-email").value.trim();
  const password = $("login-password").value;
  const message = $("login-message");
  const button = event.submitter;
  if (button) { button.disabled = true; button.textContent = "Logging in..."; }
  try {
    const result = await auth.signInWithEmailAndPassword(email, password);
    if (!result.user.emailVerified) {
      message.textContent = "Please verify your email before logging in.";
      await auth.signOut();
    } else {
      message.textContent = "Login successful!";
    }
  } catch (error) {
    message.textContent = error.message;
  } finally {
    if (button) { button.disabled = false; button.textContent = "Login"; }
  }
});

$("forgot-password").addEventListener("click", async () => {
  const email = $("login-email").value.trim();
  const message = $("login-message");
  if (!email) { message.textContent = "Please enter your email address first."; return; }
  try {
    await auth.sendPasswordResetEmail(email);
    message.textContent = "Password reset email sent. Please check your inbox.";
  } catch (error) { message.textContent = error.message; }
});

$("logout-button").addEventListener("click", async () => {
  try { await auth.signOut(); }
  catch (error) { console.error("Logout error:", error); alert("Could not log out. Please try again."); }
});

auth.onAuthStateChanged(user => {
  if (user && user.emailVerified) {
    currentUser = user;
    $("welcome-user").textContent = user.displayName ? "Hi, " + user.displayName : user.email;
    showScreen("app");
    showAppView("dashboard");
    startReportsListener();
  } else {
    currentUser = null;
    if (reportsUnsubscribe) { reportsUnsubscribe(); reportsUnsubscribe = null; }
    reports = [];
    updateDashboard();
    if (user && !user.emailVerified) auth.signOut();
    showScreen("landing");
  }
});

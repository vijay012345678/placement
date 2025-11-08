// Base URL for our API
const API_URL = 'http://localhost:3000/api';
let currentUser = null;

// DOM Elements
const loginPage = document.getElementById('loginPage');
const tpoDashboard = document.getElementById('tpoDashboard');
const hodDashboard = document.getElementById('hodDashboard');
const studentDashboard = document.getElementById('studentDashboard');
const connectionStatus = document.getElementById('connectionStatus');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const showRegisterLink = document.getElementById('showRegisterLink');
const showLoginLink = document.getElementById('showLoginLink');

// --- Login and Auth ---

loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const role = document.getElementById('role').value;
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    if (!role || !username || !password) {
        alert('Please fill in all fields'); return;
    }
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, username, password })
        });
        const data = await response.json();
        if (response.ok) {
            currentUser = data.user;
            showDashboard(currentUser);
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Could not connect to the server. Please try again.');
        setConnectionStatus(false);
    }
});

registerForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const role = document.getElementById('regRole').value;
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    if (password !== confirmPassword) {
        alert('Passwords do not match.'); return;
    }
    if (!role || !name || !email || !username || !password) {
        alert('Please fill in all fields.'); return;
    }
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, name, email, username, password })
        });
        const data = await response.json();
        alert(data.message);
        if (response.ok) {
            registerForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
            registerForm.reset();
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Could not connect to the server for registration.');
    }
});

showRegisterLink.addEventListener('click', (e) => { e.preventDefault(); loginForm.classList.add('hidden'); registerForm.classList.remove('hidden'); });
showLoginLink.addEventListener('click', (e) => { e.preventDefault(); registerForm.classList.add('hidden'); loginForm.classList.remove('hidden'); });

// --- Dashboard Switching (UPDATED) ---

function showDashboard(user) {
    loginPage.style.display = 'none';
    loginPage.classList.remove('fade-in'); // Reset animation

    // Hide all dashboards first
    [tpoDashboard, hodDashboard, studentDashboard].forEach(d => {
        d.style.display = 'none';
        d.classList.remove('fade-in');
    });

    let dashboardToShow;
    if (user.role === 'tpo') {
        dashboardToShow = tpoDashboard;
        document.getElementById('tpoUserName').textContent = user.name;
        document.getElementById('tpoUserEmail').textContent = user.email;
        loadTpoDrives(); 
    } else if (user.role === 'hod') {
        dashboardToShow = hodDashboard;
        document.getElementById('hodUserName').textContent = user.name;
        document.getElementById('hodUserEmail').textContent = user.email;
        loadPendingApprovals();
        loadHodStats();
    } else if (user.role === 'student') {
        dashboardToShow = studentDashboard;
        document.getElementById('studentUserName').textContent = user.name;
        document.getElementById('studentUserEmail').textContent = user.email;
        loadStudentProfile(user.username);
        loadAvailableDrives();
        loadApplicationStatus(user.username);
        loadStudentNotifications(user.username);
    }

    if (dashboardToShow) {
        dashboardToShow.style.display = 'block';
        dashboardToShow.classList.add('fade-in');
    }
}

function logout() {
    currentUser = null;
    [tpoDashboard, hodDashboard, studentDashboard].forEach(d => {
        d.style.display = 'none';
        d.classList.remove('fade-in');
    });
    
    loginPage.style.display = 'flex';
    loginPage.classList.add('fade-in'); // Animate login page
    loginForm.reset();
    registerForm.reset();
    registerForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
}

// --- TPO Dashboard Functions ---

async function loadTpoDrives() {
    const tableBody = document.getElementById('tpoDrivesTableBody');
    tableBody.innerHTML = '<tr><td colspan="6">Loading drives...</td></tr>'; 
    try {
        const response = await fetch(`${API_URL}/drives`);
        const data = await response.json();
        if (data.success) {
            renderTpoDrivesTable(data.drives);
        }
    } catch (error) { console.error('Error loading TPO drives:', error); }
}

function renderTpoDrivesTable(drives) {
    const tableBody = document.getElementById('tpoDrivesTableBody');
    tableBody.innerHTML = '';
    if (drives.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6">No drives created yet.</td></tr>';
        return;
    }
    drives.forEach(drive => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${drive.company}</td>
            <td>${drive.role}</td>
            <td>${new Date(drive.date).toLocaleDateString()}</td>
            <td>${drive.applicants}</td>
            <td><span class="badge badge-success">${drive.status}</span></td>
            <td>
                <button class="action-btn primary" onclick="manageDrive(${drive.id}, '${drive.company}')">Manage</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

const createDriveForm = document.getElementById('createDriveForm');
createDriveForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const driveData = {
        companyName: document.getElementById('companyName').value,
        jobRole: document.getElementById('jobRole').value,
        eligibility: document.getElementById('eligibilityCGPA').value + ' CGPA',
        date: document.getElementById('applicationDeadline').value,
        description: document.getElementById('jobDescription').value,
        skills: document.getElementById('requiredSkills').value
    };
    try {
        const response = await fetch(`${API_URL}/drives`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(driveData)
        });
        const data = await response.json();
        if (response.ok) {
            alert('Drive created successfully!');
            closeModal('createDriveModal');
            createDriveForm.reset();
            loadTpoDrives();
        }
    } catch (error) { console.error('Error creating drive:', error); }
});

async function manageDrive(driveId, companyName) {
    document.getElementById('manageDriveTitle').textContent = `Manage Drive: ${companyName}`;
    document.getElementById('manageDriveModal').dataset.driveId = driveId;
    loadDriveApplicants(driveId);
    openModal('manageDriveModal');
}

async function loadDriveApplicants(driveId) {
    const tableBody = document.getElementById('applicantsTableBody');
    tableBody.innerHTML = '<tr><td colspan="3">Loading applicants...</td></tr>';
    try {
        const response = await fetch(`${API_URL}/drives/${driveId}/applicants`);
        const data = await response.json();
        if (data.success) {
            renderDriveApplicants(data.applicants);
        }
    } catch (error) { console.error('Error loading applicants:', error); }
}

function renderDriveApplicants(applicants) {
    const tableBody = document.getElementById('applicantsTableBody');
    tableBody.innerHTML = '';
    if (applicants.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3">No applicants for this drive yet.</td></tr>';
        return;
    }
    applicants.forEach(app => {
        const row = document.createElement('tr');
        let badgeClass = 'badge-warning';
        if (app.status === 'Selected') badgeClass = 'badge-success';
        if (app.status === 'Rejected') badgeClass = 'badge-danger';
        row.innerHTML = `
            <td>${app.studentName}</td>
            <td><span class="badge ${badgeClass}">${app.status}</span> (${app.roundResult})</td>
            <td>
                <button class="action-btn success" onclick="updateApplicantStatus(${app.id}, 'Selected', 'Final Round Cleared')">Select</button>
                <button class="action-btn danger" onclick="updateApplicantStatus(${app.id}, 'Rejected', 'Did Not Qualify')">Reject</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

async function updateApplicantStatus(applicationId, newStatus, newRoundResult) {
    try {
        const response = await fetch(`${API_URL}/applicants/${applicationId}/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus, roundResult: newRoundResult })
        });
        const data = await response.json();
        if (response.ok) {
            alert(data.message);
            const driveId = document.getElementById('manageDriveModal').dataset.driveId;
            loadDriveApplicants(driveId);
        }
    } catch (error) { console.error('Error updating status:', error); }
}

function sendBulkNotification() { alert('TODO: Implement bulk email notifications.'); }
function uploadOfferLetters() { alert('TODO: Implement offer letter upload.'); }

// --- HOD Dashboard Functions ---

async function loadPendingApprovals() {
    const tableBody = document.getElementById('approvalTableBody');
    tableBody.innerHTML = '<tr><td colspan="4">Loading pending approvals...</td></tr>';
    try {
        const response = await fetch(`${API_URL}/hod/pending-approvals`);
        const data = await response.json();
        if (data.success) {
            renderPendingApprovals(data.pending);
        }
    } catch (error) { console.error('Error loading approvals:', error); }
}

function renderPendingApprovals(pendingList) {
    const tableBody = document.getElementById('approvalTableBody');
    tableBody.innerHTML = '';
    if (pendingList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4">No pending student approvals.</td></tr>';
        return;
    }
    pendingList.forEach(student => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${student.name}</td>
            <td>${student.email}</td>
            <td><span class="badge">${student.role}</span></td>
            <td>
                <button class="action-btn success" onclick="approveStudent(${student.id})">Approve</button>
                <button class="action-btn danger">Reject</button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

async function approveStudent(studentId) {
    if (!confirm('Are you sure you want to approve this student?')) return;
    try {
        const response = await fetch(`${API_URL}/hod/approve/${studentId}`, { method: 'POST' });
        const data = await response.json();
        alert(data.message);
        if (response.ok) {
            loadPendingApprovals();
        }
    } catch (error) { console.error('Error approving student:', error); }
}

async function loadHodStats() {
    try {
        const response = await fetch(`${API_URL}/hod/stats`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('hodTotalStudents').textContent = data.stats.totalStudents;
            document.getElementById('hodApprovedStudents').textContent = data.stats.approvedStudents;
            document.getElementById('hodPlacedStudents').textContent = data.stats.placedStudents;
            document.getElementById('hodPlacementRate').textContent = data.stats.placementRate;
        }
    } catch (error) { console.error('Error loading HOD stats:', error); }
}

function generateHodReport() {
    const reportType = document.getElementById('reportType').value;
    const reportFormat = document.getElementById('reportFormat').value;
    alert(`Generating ${reportType} in ${reportFormat} format... (This is a placeholder)`);
}

// --- Student Dashboard Functions ---

async function loadStudentProfile(username) {
    try {
        const response = await fetch(`${API_URL}/student/profile?user=${username}`);
        const data = await response.json();
        if (data.success) {
            const profile = data.profile;
            document.getElementById('profileName').value = profile.name;
            document.getElementById('profileEmail').value = profile.email;
            document.getElementById('profileCGPA').value = profile.cgpa;
            document.getElementById('profilePhone').value = profile.phone;
            document.getElementById('resumeFileName').textContent = profile.resume.fileName || 'No resume uploaded.';
            document.getElementById('resumeLastUpdated').textContent = profile.resume.lastUpdated ? `Last updated: ${new Date(profile.resume.lastUpdated).toLocaleDateString()}` : 'N/A';
        }
    } catch (error) { console.error('Error loading student profile:', error); }
}

async function loadAvailableDrives() {
    const tableBody = document.getElementById('studentDrivesTableBody');
    tableBody.innerHTML = '<tr><td colspan="5">Loading available drives...</td></tr>';
    try {
        const response = await fetch(`${API_URL}/drives/available`);
        const data = await response.json();
        if (data.success) {
            renderAvailableDrives(data.drives);
        }
    } catch (error) { console.error('Error loading available drives:', error); }
}

function renderAvailableDrives(drives) {
    const tableBody = document.getElementById('studentDrivesTableBody');
    tableBody.innerHTML = '';
    if (drives.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5">No available drives found.</td></tr>';
        return;
    }
    drives.forEach(drive => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${drive.company}</td>
            <td>${drive.role}</td>
            <td>${drive.eligibility}</td>
            <td>${new Date(drive.date).toLocaleDateString()}</td>
            <td><button class="action-btn primary" onclick="applyForDrive(${drive.id})">Apply</button></td>
        `;
        tableBody.appendChild(row);
    });
}

async function loadApplicationStatus(username) {
    const tableBody = document.getElementById('studentApplicationsTableBody');
    tableBody.innerHTML = '<tr><td colspan="5">Loading your applications...</td></tr>';
    try {
        const response = await fetch(`${API_URL}/student/applications?user=${username}`);
        const data = await response.json();
        if (data.success) {
            renderApplicationStatus(data.applications);
        }
    } catch (error) { console.error('Error loading applications:', error); }
}

function renderApplicationStatus(applications) {
    const tableBody = document.getElementById('studentApplicationsTableBody');
    tableBody.innerHTML = '';
    if (applications.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5">You have not applied to any drives.</td></tr>';
        return;
    }
    applications.forEach(app => {
        const row = document.createElement('tr');
        let badgeClass = 'badge-warning';
        if (app.status === 'Selected') badgeClass = 'badge-success';
        if (app.status === 'Rejected') badgeClass = 'badge-danger';
        let actionButton = '';
        if (app.status === 'Selected' && app.offerLetterUrl) {
            actionButton = `<button class="action-btn success" onclick="downloadOfferLetter('${app.offerLetterUrl}')"><i class="fas fa-download"></i> Download Offer</button>`;
        }
        row.innerHTML = `
            <td>${app.company}</td>
            <td>${app.role}</td>
            <td><span class="badge ${badgeClass}">${app.status}</span></td>
            <td>${app.roundResult}</td>
            <td>${actionButton}</td>
        `;
        tableBody.appendChild(row);
    });
}

async function loadStudentNotifications(username) {
    const list = document.getElementById('studentNotificationsList');
    list.innerHTML = '<p>Loading notifications...</p>';
    try {
        const response = await fetch(`${API_URL}/student/notifications?user=${username}`);
        const data = await response.json();
        if (data.success) {
            renderStudentNotifications(data.notifications);
        }
    } catch (error) { console.error('Error loading notifications:', error); }
}

function renderStudentNotifications(notifications) {
    const list = document.getElementById('studentNotificationsList');
    list.innerHTML = '';
    if (notifications.length === 0) {
        list.innerHTML = '<p>No notifications.</p>';
        return;
    }
    notifications.forEach(note => {
        const item = document.createElement('div');
        item.className = 'email-template';
        item.innerHTML = `
            <h4>${note.title}</h4>
            <p><strong>Date:</strong> ${new Date(note.date).toLocaleString()}</p>
            <p>${note.message}</p>
        `;
        list.appendChild(item);
    });
}

async function updateStudentProfile(event) {
    event.preventDefault();
    const profileData = {
        name: document.getElementById('profileName').value,
        email: document.getElementById('profileEmail').value,
        cgpa: document.getElementById('profileCGPA').value,
        phone: document.getElementById('profilePhone').value,
    };
    try {
        const response = await fetch(`${API_URL}/student/profile?user=${currentUser.username}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });
        const data = await response.json();
        alert(data.message);
    } catch (error) { alert('Error saving profile.'); }
}

async function applyForDrive(driveId) {
    if (!confirm('Are you sure you want to apply for this drive?')) return;
    try {
        const response = await fetch(`${API_URL}/drives/${driveId}/apply?user=${currentUser.username}`, { method: 'POST' });
        const data = await response.json();
        alert(data.message);
        if (response.ok) {
            loadApplicationStatus(currentUser.username);
        }
    } catch (error) { alert('Could not connect to server to apply.'); }
}

function downloadOfferLetter(url) {
    alert(`Simulating download for: ${url}\nIn a real app, this would open the file.`);
}

// --- Helper & Utility Functions (UPDATED) ---

function setConnectionStatus(connected) {
    const statusElement = document.getElementById('connectionStatus');
    if (connected) {
        statusElement.innerHTML = '<i class="fas fa-check-circle"></i> Backend Connected';
        statusElement.className = 'status success';
    } else {
        statusElement.innerHTML = '<i class="fas fa-exclamation-circle"></i> Backend Connection Failed';
        statusElement.className = 'status error';
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.style.display = 'flex';
    // Add animation class to modal content
    modal.querySelector('.modal-content').classList.add('slide-in-modal');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    // Remove animation class for next time
    modal.querySelector('.modal-content').classList.remove('slide-in-modal');
    modal.style.display = 'none';
}

window.addEventListener('DOMContentLoaded', async () => { 
    setConnectionStatus(true); 
    // Add fade-in to login page on load
    loginPage.style.display = 'flex';
    loginPage.classList.add('fade-in');
});
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// --- Mock Database ---
let mockUsers = {
    'tpo': [{ username: 'admin', password: 'admin', role: 'tpo', name: 'Admin TPO', email: 'admin@campusconnect.edu' }],
    'hod': [{ username: 'hod', password: 'hod', role: 'hod', name: 'Dr. Smith (HOD)', email: 'hod@campusconnect.edu' }],
    'student': [
        { username: 'student', password: 'student', role: 'student', name: 'Rahul Sharma', email: 'student@campusconnect.edu' },
        { username: 'student2', password: 'student2', role: 'student', name: 'Priya Patel', email: 'priya@campusconnect.edu' }
    ]
};
let mockPendingStudents = [
    { id: 1, name: 'Amit Kumar', email: 'amit@test.com', role: 'student', username: 'amit', password: 'password123' },
    { id: 2, name: 'Sunita Williams', email: 'sunita@test.com', role: 'student', username: 'sunita', password: 'password123' }
];

let mockDrives = [
    { id: 1, company: 'TechCorp Inc.', role: 'Software Engineer', date: '2025-11-15', applicants: 2, status: 'Active', eligibility: 'CGPA > 7.5' },
    { id: 2, company: 'DataSystems Ltd.', role: 'Data Analyst', date: '2025-11-18', applicants: 1, status: 'Active', eligibility: 'CGPA > 8.0' },
];
let nextDriveId = 3;

let mockStudentProfile = {
    'student': { username: 'student', name: 'Rahul Sharma', email: 'student@campusconnect.edu', cgpa: 8.7, phone: '9876543210', resume: { fileName: 'Rahul_Sharma_Resume.pdf', lastUpdated: '2025-11-01T10:00:00Z' }},
    'student2': { username: 'student2', name: 'Priya Patel', email: 'priya@campusconnect.edu', cgpa: 9.1, phone: '9123456789', resume: { fileName: 'Priya_Patel_Resume.pdf', lastUpdated: '2025-11-02T11:00:00Z' }}
};

let mockStudentApplications = [
    { id: 1, studentUsername: 'student', studentName: 'Rahul Sharma', driveId: 1, company: 'TechCorp Inc.', role: 'Software Engineer', status: 'Selected', roundResult: 'HR Round Cleared', offerLetterUrl: '/offers/techcorp_offer.pdf' },
    { id: 2, studentUsername: 'student', studentName: 'Rahul Sharma', driveId: 2, company: 'DataSystems Ltd.', role: 'Data Analyst', status: 'Applied', roundResult: 'Pending Online Test', offerLetterUrl: null },
    { id: 3, studentUsername: 'student2', studentName: 'Priya Patel', driveId: 1, company: 'TechCorp Inc.', role: 'Software Engineer', status: 'Applied', roundResult: 'Pending Aptitude Test', offerLetterUrl: null },
];

let mockStudentNotifications = {
    'student': [
        { id: 1, date: '2025-11-07T09:00:00Z', title: 'Congratulations! You are selected!', message: 'You have been selected for the Software Engineer role at TechCorp Inc.' },
    ],
    'student2': []
};

let mockHodStats = {
    totalStudents: 150,
    approvedStudents: 148,
    placedStudents: 95,
    placementRate: '64.1%'
};
// ---------------------------------

// --- API Endpoints ---

// POST /api/login
app.post('/api/login', (req, res) => {
    const { role, username, password } = req.body;
    if (!mockUsers[role]) return res.status(401).json({ success: false, message: 'Invalid role' });
    const user = mockUsers[role].find(u => u.username === username);
    if (user && user.password === password) {
        res.json({ 
            success: true, 
            message: 'Login successful', 
            user: { username: user.username, role: user.role, name: user.name, email: user.email }
        });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// POST /api/register
app.post('/api/register', (req, res) => {
    const { role, name, email, username, password } = req.body;
    if (!role || !name || !email || !username || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    
    if (role === 'student') {
        const userExists = mockUsers.student.find(u => u.username === username);
        const pendingExists = mockPendingStudents.find(u => u.username === username);
        if (userExists || pendingExists) {
            return res.status(409).json({ success: false, message: 'Username already taken.' });
        }
        
        // --- THIS IS THE FIX: Save the password to the pending list ---
        const newPending = { id: mockPendingStudents.length + 100, name, email, role, username, password };
        mockPendingStudents.push(newPending);
        res.status(201).json({ success: true, message: 'Registration successful! Your account is pending HOD approval.' });
    } else {
        const userExists = mockUsers[role] && mockUsers[role].find(u => u.username === username);
        if (userExists) {
            return res.status(409).json({ success: false, message: 'Username already taken.' });
        }
        const newUser = { username, password, role, name, email };
        mockUsers[role].push(newUser);
        res.status(201).json({ success: true, message: 'Registration successful! Please sign in.' });
    }
});

// --- TPO Endpoints ---

app.get('/api/drives', (req, res) => {
    res.json({ success: true, drives: mockDrives });
});

app.post('/api/drives', (req, res) => {
    const newDrive = { ...req.body, id: nextDriveId++, applicants: 0, status: 'Upcoming' };
    mockDrives.push(newDrive);
    res.status(201).json({ success: true, newDrive: newDrive, allDrives: mockDrives });
});

app.get('/api/drives/:id/applicants', (req, res) => {
    const driveId = parseInt(req.params.id);
    const applicants = mockStudentApplications.filter(app => app.driveId === driveId);
    res.json({ success: true, applicants: applicants });
});

app.post('/api/applicants/:appId/update', (req, res) => {
    const appId = parseInt(req.params.appId);
    const { status, roundResult } = req.body;
    const application = mockStudentApplications.find(app => app.id === appId);
    if (application) {
        application.status = status;
        application.roundResult = roundResult;
        console.log(`Updated App ${appId} to ${status}`);
        res.json({ success: true, message: 'Status updated!' });
    } else {
        res.status(404).json({ success: false, message: 'Application not found' });
    }
});


// --- HOD Endpoints ---

app.get('/api/hod/pending-approvals', (req, res) => {
    res.json({ success: true, pending: mockPendingStudents });
});

app.post('/api/hod/approve/:studentId', (req, res) => {
    const studentId = parseInt(req.params.studentId);
    const student = mockPendingStudents.find(s => s.id === studentId);
    if (student) {
        mockPendingStudents = mockPendingStudents.filter(s => s.id !== studentId);
        
        // --- THIS IS THE FIX: Use the saved password from the 'student' object ---
        const newUser = { ...student, username: student.username, password: student.password };
        
        mockUsers.student.push(newUser);
        // Create a blank profile
        mockStudentProfile[newUser.username] = { username: newUser.username, name: newUser.name, email: newUser.email, cgpa: 0, phone: '', resume: {} };
        mockStudentNotifications[newUser.username] = [];
        console.log('Approved student:', newUser);
        res.json({ success: true, message: `${student.name} approved!` });
    } else {
        res.status(4404).json({ success: false, message: 'Student not found in pending list' });
    }
});

app.get('/api/hod/stats', (req, res) => {
    res.json({ success: true, stats: mockHodStats });
});


// --- Student Endpoints ---

app.get('/api/student/profile', (req, res) => {
    const username = req.query.user;
    const profile = mockStudentProfile[username];
    if (profile) {
        res.json({ success: true, profile: profile });
    } else {
        res.status(404).json({ success: false, message: 'Profile not found' });
    }
});

app.put('/api/student/profile', (req, res) => {
    const username = req.query.user;
    const profile = mockStudentProfile[username];
    if (profile) {
        profile.name = req.body.name || profile.name;
        profile.email = req.body.email || profile.email;
        profile.cgpa = req.body.cgpa || profile.cgpa;
        profile.phone = req.body.phone || profile.phone;
        res.json({ success: true, message: 'Profile updated successfully!', profile: profile });
    } else {
        res.status(404).json({ success: false, message: 'Profile not found' });
    }
});

app.get('/api/drives/available', (req, res) => {
    res.json({ success: true, drives: mockDrives });
});

app.get('/api/student/applications', (req, res) => {
    const username = req.query.user;
    const applications = mockStudentApplications.filter(app => app.studentUsername === username);
    res.json({ success: true, applications: applications });
});

app.get('/api/student/notifications', (req, res) => {
    const username = req.query.user;
    const notifications = mockStudentNotifications[username];
    if (notifications) {
        res.json({ success: true, notifications: notifications });
    } else {
        res.json({ success: true, notifications: [] });
    }
});

app.post('/api/drives/:id/apply', (req, res) => {
    const driveId = parseInt(req.params.id);
    const username = req.query.user;
    const drive = mockDrives.find(d => d.id === driveId);
    const user = mockUsers.student.find(s => s.username === username);
    if (!drive || !user) return res.status(404).json({ success: false, message: 'Drive or user not found' });
    const alreadyApplied = mockStudentApplications.find(app => app.driveId === driveId && app.studentUsername === username);
    if (alreadyApplied) {
        return res.status(400).json({ success: false, message: 'You have already applied to this drive.' });
    }
    const newApplication = {
        id: mockStudentApplications.length + 1,
        studentUsername: username,
        studentName: user.name,
        driveId: driveId,
        company: drive.company,
        role: drive.role,
        status: 'Applied',
        roundResult: 'Application Submitted',
        offerLetterUrl: null
    };
    mockStudentApplications.push(newApplication);
    drive.applicants++;
    res.json({ success: true, message: `Successfully applied for ${drive.company}!` });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
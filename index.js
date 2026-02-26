// Data Structures
class Course {
    constructor(name, totalSlots) {
        this.name = name;
        this.totalSlots = totalSlots;
        // Separate slots per grade level: 1st year, 2nd year, 3rd year, 4th year
        this.gradeLevelSlots = {
            "1st Year": { total: 120, booked: 0, appointments: [] },
            "2nd Year": { total: 120, booked: 0, appointments: [] },
            "3rd Year": { total: 120, booked: 0, appointments: [] },
            "4th Year": { total: 120, booked: 0, appointments: [] }
        };
        this.bookedSlots = 0; // For backward compatibility
        this.appointments = [];
    }

    get availableSlots() {
        return this.totalSlots - this.bookedSlots;
    }

    getGradeLevelAvailableSlots(gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel]) {
            return this.gradeLevelSlots[gradeLevel].total - this.gradeLevelSlots[gradeLevel].booked;
        }
        return 0;
    }

    bookSlot(studentName, gradeLevel, date, time) {
        if (this.gradeLevelSlots[gradeLevel] && 
            this.gradeLevelSlots[gradeLevel].booked < this.gradeLevelSlots[gradeLevel].total) {
            
            this.gradeLevelSlots[gradeLevel].booked++;
            this.bookedSlots++; // For backward compatibility
            
            const appointment = {
                studentName,
                gradeLevel,
                date,
                time
            };
            
            this.gradeLevelSlots[gradeLevel].appointments.push(appointment);
            this.appointments.push(appointment);
            
            return true;
        }
        return false;
    }

    cancelSlot(studentName, gradeLevel, date, time) {
        if (this.gradeLevelSlots[gradeLevel] && this.gradeLevelSlots[gradeLevel].booked > 0) {
            this.gradeLevelSlots[gradeLevel].booked--;
            this.bookedSlots--;
            
            // Remove from grade level appointments
            const gradeIndex = this.gradeLevelSlots[gradeLevel].appointments.findIndex(
                a => a.studentName === studentName && a.date === date && a.time === time
            );
            if (gradeIndex !== -1) {
                this.gradeLevelSlots[gradeLevel].appointments.splice(gradeIndex, 1);
            }
            
            // Remove from main appointments
            const index = this.appointments.findIndex(
                a => a.studentName === studentName && a.date === date && a.time === time
            );
            if (index !== -1) {
                this.appointments.splice(index, 1);
            }
        }
    }

    getAppointmentsByDate(date) {
        return this.appointments.filter(a => a.date === date);
    }
}

class AppointmentSlot {
    constructor(maxSlots) {
        this.maxSlots = maxSlots;
        // Separate slots per grade level for time slots (30 persons per grade level)
        this.gradeLevelSlots = {
            "1st Year": { booked: 0, appointments: [] },
            "2nd Year": { booked: 0, appointments: [] },
            "3rd Year": { booked: 0, appointments: [] },
            "4th Year": { booked: 0, appointments: [] }
        };
        this.bookedSlots = 0;
        this.appointments = [];
    }

    get availableSlots() {
        return this.maxSlots - this.bookedSlots;
    }

    getGradeLevelAvailableSlots(gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel]) {
            return 30 - this.gradeLevelSlots[gradeLevel].booked; // 30 max per grade level per time slot
        }
        return 0;
    }

    bookSlot(studentName, gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel] && 
            this.gradeLevelSlots[gradeLevel].booked < 30 && // Max 30 per grade level
            this.bookedSlots < this.maxSlots) {
            
            this.gradeLevelSlots[gradeLevel].booked++;
            this.bookedSlots++;
            this.gradeLevelSlots[gradeLevel].appointments.push({ studentName, gradeLevel });
            this.appointments.push(studentName);
            return true;
        }
        return false;
    }

    cancelSlot(studentName, gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel] && this.gradeLevelSlots[gradeLevel].booked > 0) {
            this.gradeLevelSlots[gradeLevel].booked--;
            this.bookedSlots--;
            
            const gradeIndex = this.gradeLevelSlots[gradeLevel].appointments.findIndex(
                a => a.studentName === studentName
            );
            if (gradeIndex !== -1) {
                this.gradeLevelSlots[gradeLevel].appointments.splice(gradeIndex, 1);
            }
            
            const index = this.appointments.indexOf(studentName);
            if (index !== -1) {
                this.appointments.splice(index, 1);
            }
        }
    }
}

class Appointment {
    constructor(id, studentName, gradeLevel, course, date, time) {
        this.appointmentId = id;
        this.studentName = studentName;
        this.gradeLevel = gradeLevel;
        this.course = course;
        this.date = date;
        this.time = time;
    }
}

// Grade levels
const gradeLevels = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

// System Data
const courses = {
    "Information Technology": new Course("Information Technology", 480), // 120 per grade level (4 * 120)
    "Information System": new Course("Information System", 480),
    "Computer Science": new Course("Computer Science", 480),
    "Industrial Technology": new Course("Industrial Technology", 480),
    "Civil Engineering": new Course("Civil Engineering", 480)
};

const dates = [
    "August 11, 2025",
    "August 12, 2025",
    "August 13, 2025",
    "August 14, 2025",
    "August 15, 2025"
];

const times = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];

// Initialize appointments
let appointments = {};
dates.forEach(date => {
    appointments[date] = {};
    times.forEach(time => {
        appointments[date][time] = new AppointmentSlot(120); // 120 total per time slot (30 per grade level * 4)
    });
});

let allAppointments = [];
let nextId = 1;

// Track students who already have a student number
const studentNumbers = new Map(); // Map to store student name -> student number

// System state
let currentMode = 'student'; // 'student' or 'faculty'
let currentBooking = {
    step: 1,
    name: '',
    gradeLevel: '',
    course: '',
    date: '',
    time: '',
    studentNumber: null,
    confirmDisabled: false // Track if confirm button has been clicked
};

// Helper Functions
function isDateFullyBooked(date) {
    return times.every(time => appointments[date][time].availableSlots <= 0);
}

function generateStudentNumber(name) {
    // Check if student already has a number
    if (studentNumbers.has(name)) {
        return studentNumbers.get(name);
    }
    
    // Generate new student number (format: CETC-YYYY-XXXX)
    const year = new Date().getFullYear();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const studentNumber = `CETC-${year}-${randomNum}`;
    
    // Store the student number
    studentNumbers.set(name, studentNumber);
    
    return studentNumber;
}

function showMessage(message, type) {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `<i class="fas ${getIconForType(type)}"></i> ${message}`;
    
    const currentSection = document.querySelector('.section:not(.hidden)');
    if (currentSection) {
        currentSection.insertBefore(messageDiv, currentSection.firstChild);
    }
}

function getIconForType(type) {
    switch(type) {
        case 'success': return 'fa-check-circle';
        case 'error': return 'fa-exclamation-circle';
        case 'warning': return 'fa-exclamation-triangle';
        default: return 'fa-info-circle';
    }
}

// Side Menu Functions
function toggleSideMenu() {
    const sideMenu = document.getElementById('sideMenu');
    sideMenu.classList.toggle('active');
}

// Mode Selection
function selectStudentMode() {
    currentMode = 'student';
    document.getElementById('sideMenu').classList.remove('active');
    
    // Show student buttons, hide faculty buttons
    document.querySelectorAll('.menu-btn').forEach(btn => {
        btn.classList.remove('hidden');
    });
    
    // Hide faculty-specific buttons
    document.querySelectorAll('.faculty-only').forEach(el => {
        el.classList.add('hidden');
    });
    
    const modeIndicator = document.getElementById('userModeIndicator');
    modeIndicator.className = 'user-mode student-mode';
    modeIndicator.innerHTML = '<i class="fas fa-user-graduate"></i> Student Mode';
    
    showMainMenu();
    showMessage('Welcome Student! You can book appointments.', 'success');
}

function showFacultyLogin() {
    document.getElementById('sideMenu').classList.remove('active');
    document.getElementById('facultyPassword').value = '';
    document.getElementById('facultyModal').classList.add('active');
}

function closeFacultyModal() {
    document.getElementById('facultyModal').classList.remove('active');
    document.getElementById('facultyPassword').value = '';
}

function verifyFacultyPassword() {
    const password = document.getElementById('facultyPassword').value;
    const correctPassword = "CETC LIST";
    
    if (password === correctPassword) {
        currentMode = 'faculty';
        closeFacultyModal();
        
        // Hide all student buttons, show only faculty buttons
        document.querySelectorAll('.menu-btn').forEach(btn => {
            if (!btn.classList.contains('faculty-only')) {
                btn.classList.add('hidden');
            }
        });
        
        document.querySelectorAll('.faculty-only').forEach(el => {
            el.classList.remove('hidden');
        });
        
        const modeIndicator = document.getElementById('userModeIndicator');
        modeIndicator.className = 'user-mode faculty-mode';
        modeIndicator.innerHTML = '<i class="fas fa-chalkboard-teacher"></i> Faculty Mode';
        
        showMainMenu();
        showMessage('Welcome Faculty! You can view all appointments and statistics.', 'success');
    } else {
        showMessage('Incorrect password. Please try again.', 'error');
        document.getElementById('facultyPassword').value = '';
    }
}

// Navigation Functions
function showMainMenu() {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.getElementById('mainMenu').classList.remove('hidden');
    
    // Ensure correct buttons are shown based on current mode
    if (currentMode === 'faculty') {
        document.querySelectorAll('.menu-btn').forEach(btn => {
            if (!btn.classList.contains('faculty-only')) {
                btn.classList.add('hidden');
            }
        });
        document.querySelectorAll('.faculty-only').forEach(el => {
            el.classList.remove('hidden');
        });
    } else {
        document.querySelectorAll('.menu-btn').forEach(btn => {
            btn.classList.remove('hidden');
        });
        document.querySelectorAll('.faculty-only').forEach(el => {
            el.classList.add('hidden');
        });
    }
}

// View Available Slots
function showViewAvailableSlots() {
    document.getElementById('mainMenu').classList.add('hidden');
    const section = document.getElementById('viewSlotsSection');
    section.classList.remove('hidden');
    
    // Clear any existing content
    document.getElementById('availableSlotsContent').innerHTML = '';
    
    // Show grade level selection menu
    showGradeLevelSelection();
}

function showGradeLevelSelection() {
    let html = '<div class="grade-level-selection">';
    html += '<h3 class="grade-header"><i class="fas fa-graduation-cap"></i> SELECT YEAR LEVEL TO VIEW SLOTS:</h3>';
    html += '<div class="grade-level-buttons">';
    
    gradeLevels.forEach(grade => {
        html += `<button onclick="viewSlotsForGradeLevel('${grade}')" class="grade-btn">
            <i class="fas fa-user-graduate"></i> ${grade}
        </button>`;
    });
    
    html += '</div>';
    html += '</div>';
    
    document.getElementById('availableSlotsContent').innerHTML = html;
}

function viewSlotsForGradeLevel(gradeLevel) {
    // Clear previous content and show only the selected grade level
    let html = `<div class="grade-level-view">`;
    
    // Header with grade level and back button
    html += `<div class="grade-view-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2 style="color: #d22b4c; margin: 0;"><i class="fas fa-user-graduate"></i> ${gradeLevel} SLOTS</h2>
        <button onclick="showGradeLevelSelection()" class="secondary-btn" style="width: auto; padding: 10px 20px;">
            <i class="fas fa-arrow-left"></i> Back to Year Levels
        </button>
    </div>`;
    
    // Course slots for this grade level
    html += `<div class="course-card">
        <div class="course-header"><i class="fas fa-book-open"></i> AVAILABLE COURSES FOR ${gradeLevel}</div>`;
    
    for (let [name, course] of Object.entries(courses)) {
        const available = course.getGradeLevelAvailableSlots(gradeLevel);
        const percentage = (available / 120) * 100;
        let statusClass = 'slot-available';
        let statusText = 'Available';
        
        if (available === 0) {
            statusClass = 'slot-full';
            statusText = 'FULL';
        } else if (available < 30) {
            statusClass = 'slot-warning';
            statusText = 'Limited';
        }
        
        html += `<div class="slot-info">
            <span><i class="fas fa-graduation-cap"></i> ${name}</span>
            <span class="${statusClass}">
                ${available}/120 slots (${Math.round(percentage)}%)
            </span>
        </div>`;
    }
    html += '</div>';
    
    // Time slots for this grade level
    html += '<div class="course-header" style="margin-top: 30px;"><i class="fas fa-clock"></i> AVAILABLE TIME SLOTS FOR ' + gradeLevel + '</div>';
    
    dates.forEach(date => {
        html += `<div class="date-card">
            <div class="date-header"><i class="fas fa-calendar-alt"></i> ${date}</div>`;
        
        times.forEach(time => {
            const slot = appointments[date][time];
            const available = slot.getGradeLevelAvailableSlots(gradeLevel);
            
            if (available > 0) {
                html += `<div class="slot-info">
                    <span><i class="fas fa-clock"></i> ${time}</span>
                    <span class="slot-available"><i class="fas fa-user"></i> ${available} slots for ${gradeLevel}</span>
                </div>`;
            } else {
                html += `<div class="slot-info">
                    <span><i class="fas fa-clock"></i> ${time}</span>
                    <span class="slot-full"><i class="fas fa-times"></i> FULL for ${gradeLevel}</span>
                </div>`;
            }
        });
        
        html += '</div>';
    });
    
    html += '</div>'; // Close grade-level-view
    
    document.getElementById('availableSlotsContent').innerHTML = html;
}

// Book Appointment - ISA LANG ITO
function showBookAppointment() {
    if (currentMode === 'faculty') {
        showMessage('Please switch to Student mode to book appointments.', 'warning');
        return;
    }
    
    if (dates.every(isDateFullyBooked)) {
        showMessage('All dates are currently fully booked. Please check back later.', 'warning');
        return;
    }
    
    document.getElementById('mainMenu').classList.add('hidden');
    const section = document.getElementById('bookAppointmentSection');
    section.classList.remove('hidden');
    
    // Clear any existing messages
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    currentBooking = { 
        step: 1, 
        name: '', 
        gradeLevel: '',
        course: '', 
        date: '', 
        time: '',
        studentNumber: null,
        confirmDisabled: false
    };
    showBookingStep1();
}

function showBookingStep1() {
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-user"></i> Step 1: Student Information</h3>';
    html += '<div class="form-group">';
    html += '<label for="studentName">Enter your full name:</label>';
    html += '<input type="text" id="studentName" placeholder="e.g., Juan Dela Cruz" autocomplete="off">';
    html += '</div>';
    html += '<button onclick="submitStep1()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep1() {
    const name = document.getElementById('studentName').value.trim();
    if (!name) {
        showMessage('Please enter your name.', 'error');
        return;
    }
    
    currentBooking.name = name;
    
    // Generate or retrieve student number
    currentBooking.studentNumber = generateStudentNumber(name);
    
    currentBooking.step = 2;
    showBookingStep2();
}

function showBookingStep2() {
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-graduation-cap"></i> Step 2: Select Year Level</h3>';
    html += '<div class="grade-level-buttons">';
    
    gradeLevels.forEach(grade => {
        html += `<button onclick="selectGradeLevel('${grade}')" class="grade-btn">
            <i class="fas fa-user-graduate"></i> ${grade}
        </button>`;
    });
    
    html += '</div>';
    html += '<button onclick="showBookingStep1()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

function selectGradeLevel(gradeLevel) {
    currentBooking.gradeLevel = gradeLevel;
    currentBooking.step = 3;
    showBookingStep3();
}

function showBookingStep3() {
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-book"></i> Step 3: Select Course</h3>';
    html += '<div class="form-group">';
    html += '<label for="course">Choose your course:</label>';
    html += '<select id="course">';
    html += '<option value="">-- Select a course --</option>';
    
    for (let [name, course] of Object.entries(courses)) {
        const available = course.getGradeLevelAvailableSlots(currentBooking.gradeLevel);
        if (available > 0) {
            html += `<option value="${name}">${name} (${available} slots available for ${currentBooking.gradeLevel})</option>`;
        }
    }
    
    html += '</select>';
    html += '</div>';
    html += '<button onclick="submitStep3()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>';
    html += '<button onclick="showBookingStep2()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep3() {
    const course = document.getElementById('course').value;
    if (!course) {
        showMessage('Please select a course.', 'error');
        return;
    }
    
    currentBooking.course = course;
    currentBooking.step = 4;
    showBookingStep4();
}

function showBookingStep4() {
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-calendar"></i> Step 4: Select Date</h3>';
    html += '<div class="form-group">';
    html += '<label for="date">Choose appointment date:</label>';
    html += '<select id="date">';
    html += '<option value="">-- Select a date --</option>';
    
    // Check kung may available na date
    let hasAvailableDate = false;
    
    dates.forEach((date, index) => {
        // Check if date has any available slots for this grade level
        let hasAvailable = false;
        times.forEach(time => {
            const slot = appointments[date][time];
            if (slot.getGradeLevelAvailableSlots(currentBooking.gradeLevel) > 0) {
                hasAvailable = true;
            }
        });
        
        if (hasAvailable) {
            hasAvailableDate = true;
            html += `<option value="${index}">${date}</option>`;
        }
    });
    
    html += '</select>';
    
    // Kung walang available na date, magpakita ng message
    if (!hasAvailableDate) {
        html += '<p class="message warning" style="margin-top: 10px;"><i class="fas fa-exclamation-triangle"></i> No available dates for this grade level. Please select another grade level.</p>';
    }
    
    html += '</div>';
    
    // Next button - i-disable kung walang available date
    if (!hasAvailableDate) {
        html += '<button class="primary-btn" disabled><i class="fas fa-arrow-right"></i> Next</button>';
    } else {
        html += '<button onclick="submitStep4()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>';
    }
    
    html += '<button onclick="showBookingStep3()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep4() {
    console.log('submitStep4 called'); // Debug log
    
    const dateSelect = document.getElementById('date');
    
    // Check kung may laman ang date select
    if (!dateSelect) {
        console.error('Date select element not found');
        showMessage('Error: Date selection not found.', 'error');
        return;
    }
    
    const dateIndex = dateSelect.value;
    console.log('Selected date index:', dateIndex); // Debug log
    
    if (!dateIndex) {
        showMessage('Please select a date.', 'error');
        return;
    }
    
    const selectedDate = dates[parseInt(dateIndex)];
    console.log('Selected date:', selectedDate); // Debug log
    
    // Check kung may available slots pa sa selected date
    let hasAvailable = false;
    times.forEach(time => {
        const slot = appointments[selectedDate][time];
        if (slot.getGradeLevelAvailableSlots(currentBooking.gradeLevel) > 0) {
            hasAvailable = true;
        }
    });
    
    if (!hasAvailable) {
        showMessage('Sorry, no available slots for this date. Please select another date.', 'error');
        showBookingStep4(); // Refresh the date selection
        return;
    }
    
    currentBooking.date = selectedDate;
    console.log('Current booking after date:', currentBooking); // Debug log
    
    currentBooking.step = 5;
    showBookingStep5();
}

function showBookingStep5() {
    console.log('=== SHOW BOOKING STEP 5 ===');
    console.log('Current booking:', currentBooking);
    console.log('Selected date:', currentBooking.date);
    console.log('Grade level:', currentBooking.gradeLevel);
    
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-clock"></i> Step 5: Select Time</h3>';
    html += '<div class="form-group">';
    html += '<label for="time">Choose appointment time:</label>';
    html += '<select id="time">';
    html += '<option value="">-- Select a time --</option>';
    
    // Check appointments for this date
    let hasAvailableTime = false;
    
    times.forEach(time => {
        const slot = appointments[currentBooking.date][time];
        const available = slot.getGradeLevelAvailableSlots(currentBooking.gradeLevel);
        console.log(`${time}: ${available} slots available for ${currentBooking.gradeLevel}`);
        
        if (available > 0) {
            hasAvailableTime = true;
            html += `<option value="${time}">${time} (${available} slots for ${currentBooking.gradeLevel})</option>`;
        }
    });
    
    html += '</select>';
    
    // Kung walang available na time, magpakita ng message
    if (!hasAvailableTime) {
        html += '<p class="message warning" style="margin-top: 10px;"><i class="fas fa-exclamation-triangle"></i> No available time slots for this date. Please select another date.</p>';
    }
    
    html += '</div>';
    
    // Next button - i-disable kung walang available time
    if (!hasAvailableTime) {
        html += '<button class="primary-btn" disabled><i class="fas fa-arrow-right"></i> Next</button>';
    } else {
        html += '<button onclick="submitStep5()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>';
    }
    
    html += '<button onclick="showBookingStep4()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep5() {
    console.log('submitStep5 called');
    
    const timeSelect = document.getElementById('time');
    
    if (!timeSelect) {
        showMessage('Error: Time selection not found.', 'error');
        return;
    }
    
    const time = timeSelect.value;
    console.log('Selected time:', time);
    
    if (!time) {
        showMessage('Please select a time.', 'error');
        return;
    }
    
    // Double-check kung available pa ang slot
    const available = appointments[currentBooking.date][time].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
    if (available <= 0) {
        showMessage('Sorry, this time slot is no longer available. Please select another time.', 'error');
        showBookingStep5(); // Refresh the time selection
        return;
    }
    
    currentBooking.time = time;
    console.log('Current booking after time:', currentBooking);
    
    showBookingSummary();
}

function showBookingSummary() {
    const courseAvailable = courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel) - 1;
    const timeAvailable = appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) - 1;
    
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-check-circle"></i> Appointment Summary</h3>';
    html += '<div class="summary-card">';
    html += `<p><i class="fas fa-user"></i> <strong>Student:</strong> ${currentBooking.name}</p>`;
    html += `<p><i class="fas fa-graduation-cap"></i> <strong>Year Level:</strong> ${currentBooking.gradeLevel}</p>`;
    html += `<p><i class="fas fa-book"></i> <strong>Course:</strong> ${currentBooking.course}</p>`;
    html += `<p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${currentBooking.date}</p>`;
    html += `<p><i class="fas fa-clock"></i> <strong>Time:</strong> ${currentBooking.time}</p>`;
    html += `<p><i class="fas fa-users"></i> <strong>Remaining slots in course after booking:</strong> ${courseAvailable}</p>`;
    html += `<p><i class="fas fa-clock"></i> <strong>Remaining time slots after booking:</strong> ${timeAvailable}</p>`;
    html += '</div>';
    
    // Disable confirm button if already clicked
    const confirmBtnDisabled = currentBooking.confirmDisabled ? 'disabled' : '';
    html += `<button onclick="confirmBooking()" class="primary-btn" ${confirmBtnDisabled}><i class="fas fa-check"></i> Confirm Booking</button>`;
    html += '<button onclick="showBookingStep5()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    html += '</div>';
    
    document.getElementById('bookingSteps').innerHTML = html;
}

// MODIFIED: confirmBooking function - added receipt display
function confirmBooking() {
    // Prevent multiple confirmations
    if (currentBooking.confirmDisabled) {
        showMessage('Booking already confirmed! You cannot book again with the same session.', 'warning');
        return;
    }
    
    // Check if student already has a booking for this course, date, and time
    const existingBooking = allAppointments.find(a => 
        a.studentName === currentBooking.name && 
        a.course === currentBooking.course &&
        a.date === currentBooking.date &&
        a.time === currentBooking.time
    );
    
    if (existingBooking) {
        showMessage('You already have a booking for this course, date, and time!', 'error');
        return;
    }
    
    // Check if slots are still available
    if (courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel) <= 0) {
        showMessage('Sorry, no more slots available in this course for your grade level.', 'error');
        return;
    }
    
    if (appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) <= 0) {
        showMessage('Sorry, no more slots available for this time slot in your grade level.', 'error');
        return;
    }
    
    // Book the slots
    courses[currentBooking.course].bookSlot(
        currentBooking.name,
        currentBooking.gradeLevel,
        currentBooking.date,
        currentBooking.time
    );
    appointments[currentBooking.date][currentBooking.time].bookSlot(currentBooking.name, currentBooking.gradeLevel);
    
    // Create appointment
    const appointment = new Appointment(
        nextId++,
        currentBooking.name,
        currentBooking.gradeLevel,
        currentBooking.course,
        currentBooking.date,
        currentBooking.time
    );
    allAppointments.push(appointment);
    
    // Disable further confirmations
    currentBooking.confirmDisabled = true;
    
    // Clear previous messages and show success
    const existingMessages = document.querySelectorAll('.message');
    existingMessages.forEach(msg => msg.remove());
    
    // Show success message
    showMessage(`✅ Booking confirmed! Your appointment ID is: ${appointment.appointmentId}`, 'success');
    
    if (isDateFullyBooked(currentBooking.date)) {
        showMessage(`Note: ${currentBooking.date} is now fully booked.`, 'warning');
    }
    
    // Update the summary
    updateBookingSummaryAfterConfirmation(appointment.appointmentId);
    
    // NEW: Show receipt modal with appointment details
    showAppointmentReceipt(appointment);
}

// NEW FUNCTION: Show appointment receipt
function showAppointmentReceipt(appointment) {
    const receiptModal = document.getElementById('receiptModal');
    const receiptContent = document.getElementById('receiptContent');
    
    const currentDate = new Date();
    const formattedDate = currentDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    let html = `
        <div class="receipt-container">
            <div class="receipt-header">
                <i class="fas fa-receipt"></i>
                <h2>APPOINTMENT RECEIPT</h2>
            </div>
            
            <div class="receipt-body">
                <div class="receipt-id-box">
                    <i class="fas fa-tag"></i> Booking ID: ${appointment.appointmentId}
                </div>
                
                <div class="receipt-info">
                    <p><i class="fas fa-user"></i> <strong>Student Name:</strong> ${appointment.studentName}</p>
                    <p><i class="fas fa-graduation-cap"></i> <strong>Year Level:</strong> ${appointment.gradeLevel}</p>
                    <p><i class="fas fa-book"></i> <strong>Course:</strong> ${appointment.course}</p>
                    <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${appointment.date}</p>
                    <p><i class="fas fa-clock"></i> <strong>Time:</strong> ${appointment.time}</p>
                </div>
                
                <div class="receipt-footer">
                    <p><i class="fas fa-check-circle" style="color: #28a745;"></i> This serves as your official appointment receipt</p>
                    <p><i class="fas fa-id-card"></i> Please present this receipt to the faculty on your appointment date</p>
                </div>
                
                <div class="receipt-date">
                    <i class="fas fa-print"></i> Printed on: ${formattedDate}
                </div>
                
                <div class="receipt-note">
                    <i class="fas fa-info-circle"></i> 
                    <strong>Note:</strong> Please save this Booking ID for cancellation purposes.
                </div>
                
                <button onclick="printReceipt()" class="print-receipt-btn">
                    <i class="fas fa-print"></i> Print Receipt
                </button>
            </div>
        </div>
    `;
    
    receiptContent.innerHTML = html;
    receiptModal.classList.add('active');
}

// NEW FUNCTION: Close receipt modal
function closeReceiptModal() {
    document.getElementById('receiptModal').classList.remove('active');
}

// NEW FUNCTION: Show appointment receipt (COMPACT VERSION)
function showAppointmentReceipt(appointment) {
    const receiptModal = document.getElementById('receiptModal');
    const receiptContent = document.getElementById('receiptContent');
    
    const currentDate = new Date();
    const formattedDate = currentDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', // short para mas compact
        day: 'numeric'
    });
    const formattedTime = currentDate.toLocaleTimeString('en-US', { 
        hour: '2-digit',
        minute: '2-digit'
    });
    
    let html = `
        <div class="receipt-container">
            <div class="receipt-header">
                <i class="fas fa-receipt"></i>
                <h2>APPOINTMENT RECEIPT</h2>
            </div>
            
            <div class="receipt-body">
                <div class="receipt-id-box">
                    <i class="fas fa-tag"></i> ID: ${appointment.appointmentId}
                </div>
                
                <div class="receipt-info">
                    <p><i class="fas fa-user"></i> <strong>Student:</strong> ${appointment.studentName}</p>
                    <p><i class="fas fa-graduation-cap"></i> <strong>Year:</strong> ${appointment.gradeLevel}</p>
                    <p><i class="fas fa-book"></i> <strong>Course:</strong> ${appointment.course}</p>
                    <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${appointment.date}</p>
                    <p><i class="fas fa-clock"></i> <strong>Time:</strong> ${appointment.time}</p>
                </div>
                
                <div class="receipt-footer">
                    <p><i class="fas fa-check-circle"></i> Official Appointment Receipt</p>
                    <p><i class="fas fa-id-card"></i> Present this to faculty</p>
                </div>
                
                <div class="receipt-date">
                    <i class="fas fa-print"></i> Printed: ${formattedDate} ${formattedTime}
                </div>
                
                <div class="receipt-note">
                    <i class="fas fa-info-circle"></i> 
                    <strong>Note:</strong> Keep ID for cancellation
                </div>
                
                <button onclick="printReceipt()" class="print-receipt-btn">
                    <i class="fas fa-print"></i> PRINT
                </button>
            </div>
        </div>
    `;
    
    receiptContent.innerHTML = html;
    receiptModal.classList.add('active');
}

// Update close button functionality
function closeReceiptModal() {
    document.getElementById('receiptModal').classList.remove('active');
}

// Update print function
function printReceipt() {
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    
    printWindow.document.write(`
        <html>
            <head>
                <title>Appointment Receipt</title>
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
                <style>
                    body {
                        font-family: 'Segoe UI', Arial, sans-serif;
                        padding: 30px;
                        max-width: 380px;
                        margin: 0 auto;
                    }
                    .receipt-container {
                        border: 2px solid #d22b4c;
                    }
                    .receipt-header {
                        background: linear-gradient(135deg, #d22b4c 0%, #d98d57 100%);
                        color: white;
                        padding: 15px 10px;
                        text-align: center;
                    }
                    .receipt-header i { font-size: 2em; }
                    .receipt-header h2 { font-size: 1.3em; margin: 3px 0 0; }
                    .receipt-body { padding: 15px; }
                    .receipt-id-box {
                        background: linear-gradient(135deg, #65b7cf 0%, #d22b4c 100%);
                        color: white;
                        padding: 10px;
                        text-align: center;
                        margin: 0 0 15px 0;
                        border: 2px solid #d98d57;
                    }
                    .receipt-info {
                        background: #f8f9fa;
                        border-left: 4px solid #d22b4c;
                        padding: 10px;
                        margin-bottom: 15px;
                    }
                    .receipt-info p {
                        margin: 5px 0;
                        font-size: 0.9em;
                        display: flex;
                        align-items: center;
                        gap: 5px;
                    }
                    .receipt-info i { color: #d22b4c; width: 18px; }
                    .receipt-info strong { min-width: 60px; }
                    .receipt-footer {
                        text-align: center;
                        padding: 8px 0;
                        border-top: 1px dashed #d22b4c;
                        font-size: 0.8em;
                    }
                    .receipt-date {
                        text-align: right;
                        font-size: 0.75em;
                        margin-top: 8px;
                        padding: 4px 8px;
                        background: #f5f5f5;
                    }
                    .receipt-note {
                        text-align: center;
                        margin: 10px 0;
                        padding: 6px;
                        background: #fff3cd;
                        font-size: 0.8em;
                    }
                    .print-receipt-btn { display: none; }
                </style>
            </head>
            <body>
                ${receiptContent.replace('<button onclick="printReceipt()" class="print-receipt-btn">', '<button class="print-receipt-btn" style="display:none;">')}
            </body>
        </html>
    `);
    
// Print receipt function (ORIGINAL VERSION - WITH PRINT TAB)
function printReceipt() {
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    
    printWindow.document.write(`
        <html>
            <head>
                <title>Appointment Receipt</title>
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
                <style>
                    body {
                        font-family: 'Segoe UI', Arial, sans-serif;
                        padding: 40px;
                        max-width: 400px;
                        margin: 0 auto;
                        text-align: center;
                    }
                    .receipt-container {
                        border: 3px solid #d22b4c;
                        border-radius: 10px;
                        overflow: hidden;
                    }
                    .receipt-header {
                        background: linear-gradient(135deg, #d22b4c 0%, #d98d57 100%);
                        color: white;
                        padding: 20px 15px;
                        text-align: center;
                    }
                    .receipt-header i {
                        font-size: 2.5em;
                        margin-bottom: 5px;
                    }
                    .receipt-header h2 {
                        color: white;
                        margin: 5px 0 0;
                        font-size: 1.5em;
                    }
                    .receipt-body {
                        padding: 25px 20px;
                        background: white;
                    }
                    .receipt-id-box {
                        background: linear-gradient(135deg, #65b7cf 0%, #d22b4c 100%);
                        color: white;
                        padding: 15px;
                        border-radius: 8px;
                        text-align: center;
                        margin: 0 0 20px 0;
                        font-size: 1.3em;
                        font-weight: bold;
                        border: 2px solid #d98d57;
                        display: inline-block;
                        min-width: 200px;
                    }
                    .receipt-id-box i {
                        margin-right: 8px;
                        color: #d98d57;
                    }
                    .receipt-info {
                        background: #f8f9fa;
                        border-left: 5px solid #d22b4c;
                        padding: 15px;
                        margin: 0 auto 20px auto;
                        border-radius: 8px;
                        text-align: left;
                        display: inline-block;
                        min-width: 280px;
                    }
                    .receipt-info p {
                        margin: 8px 0;
                        font-size: 1em;
                        border-bottom: 1px dashed #ddd;
                        padding-bottom: 6px;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                    }
                    .receipt-info p:last-child {
                        border-bottom: none;
                    }
                    .receipt-info i {
                        color: #d22b4c;
                        width: 20px;
                    }
                    .receipt-info strong {
                        min-width: 70px;
                        display: inline-block;
                    }
                    .receipt-footer {
                        text-align: center;
                        padding: 15px 0;
                        border-top: 2px dashed #d22b4c;
                        border-bottom: 2px dashed #d22b4c;
                        margin: 15px 0;
                        font-style: italic;
                    }
                    .receipt-footer p {
                        margin: 5px 0;
                    }
                    .receipt-footer i {
                        color: #d22b4c;
                    }
                    .receipt-footer .fa-check-circle {
                        color: #28a745;
                    }
                    .receipt-date {
                        text-align: center;
                        color: #666;
                        font-size: 0.85em;
                        margin: 15px 0 10px;
                        padding: 8px;
                        background: #f5f5f5;
                        border-radius: 5px;
                    }
                    .receipt-note {
                        text-align: center;
                        margin: 15px 0;
                        padding: 10px;
                        background: #fff3cd;
                        border: 1px solid #ffeeba;
                        border-radius: 5px;
                        color: #856404;
                    }
                    .print-receipt-btn {
                        display: none;
                    }
                </style>
            </head>
            <body>
                ${receiptContent}
            </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.onafterprint = function() {
        printWindow.close();
    };
}


}

function updateBookingSummaryAfterConfirmation(appointmentId) {
    const courseAvailable = courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
    const timeAvailable = appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
    
    let html = '<div class="booking-container">';
    html += '<h3><i class="fas fa-check-circle"></i> Appointment Summary</h3>';
    html += '<div class="summary-card">';
    html += `<p><i class="fas fa-user"></i> <strong>Student:</strong> ${currentBooking.name}</p>`;
    html += `<p><i class="fas fa-graduation-cap"></i> <strong>Year Level:</strong> ${currentBooking.gradeLevel}</p>`;
    html += `<p><i class="fas fa-book"></i> <strong>Course:</strong> ${currentBooking.course}</p>`;
    html += `<p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${currentBooking.date}</p>`;
    html += `<p><i class="fas fa-clock"></i> <strong>Time:</strong> ${currentBooking.time}</p>`;
    html += `<p><i class="fas fa-users"></i> <strong>Remaining slots in course after booking:</strong> ${courseAvailable}</p>`;
    html += `<p><i class="fas fa-clock"></i> <strong>Remaining time slots after booking:</strong> ${timeAvailable}</p>`;
    html += `<p><i class="fas fa-receipt"></i> <strong>Booking ID:</strong> ${appointmentId}</p>`;
    html += '</div>';
    
    // Add button to show receipt again
    html += `<button onclick="findAndShowReceipt(${appointmentId})" class="primary-btn" style="margin-top: 15px;">
        <i class="fas fa-receipt"></i> View Receipt
    </button>`;
    
    // Disabled confirm button
    html += `<button class="secondary-btn" style="margin-top: 15px;" disabled><i class="fas fa-check"></i> Already Confirmed</button>`;
    html += '</div>'; // Close booking-container
    
    document.getElementById('bookingSteps').innerHTML = html;
}

// NEW FUNCTION: Find and show receipt by appointment ID
function findAndShowReceipt(appointmentId) {
    const appointment = allAppointments.find(a => a.appointmentId === appointmentId);
    if (appointment) {
        showAppointmentReceipt(appointment);
    } else {
        showMessage('Receipt not found.', 'error');
    }
}

// Cancel Appointment
function showCancelAppointment() {
    document.getElementById('mainMenu').classList.add('hidden');
    const section = document.getElementById('cancelAppointmentSection');
    section.classList.remove('hidden');
    
    let html = '<div class="cancel-container">';
    html += '<h3><i class="fas fa-search"></i> Find Your Appointment</h3>';
    html += '<div class="form-group">';
    html += '<label for="studentNameCancel">Enter your name:</label>';
    html += '<input type="text" id="studentNameCancel" placeholder="Enter the name you used to book">';
    html += '</div>';
    html += '<button onclick="searchStudentAppointments()" class="primary-btn"><i class="fas fa-search"></i> Search Appointments</button>';
    html += '</div>';
    
    document.getElementById('cancelContent').innerHTML = html;
}

function searchStudentAppointments() {
    const name = document.getElementById('studentNameCancel').value.trim();
    if (!name) {
        showMessage('Please enter your name.', 'error');
        return;
    }
    
    const studentAppointments = allAppointments.filter(a => 
        a.studentName.toLowerCase() === name.toLowerCase()
    );
    
    if (studentAppointments.length === 0) {
        showMessage('No appointments found for this name.', 'warning');
        return;
    }
    
    let html = '<div class="appointments-list">';
    html += '<h3><i class="fas fa-calendar-check"></i> Your Appointments:</h3>';
    
    studentAppointments.forEach(appt => {
        html += `<div class="slot-info">
            <span>
                <i class="fas fa-tag"></i> <strong>ID: ${appt.appointmentId}</strong><br>
                ${appt.gradeLevel} - ${appt.course}<br>
                ${appt.date} at ${appt.time}
            </span>
            <div>
                <button onclick="viewReceipt(${appt.appointmentId})" class="primary-btn" style="margin-right: 10px; padding: 10px 15px;">
                    <i class="fas fa-receipt"></i> Receipt
                </button>
                <button onclick="cancelAppointment(${appt.appointmentId}, '${appt.studentName}', '${appt.gradeLevel}', '${appt.course}', '${appt.date}', '${appt.time}')" class="secondary-btn">
                    <i class="fas fa-times"></i> Cancel
                </button>
            </div>
        </div>`;
    });
    
    html += '</div>';
    document.getElementById('cancelContent').innerHTML = html;
}

// NEW FUNCTION: View receipt from cancel section
function viewReceipt(appointmentId) {
    const appointment = allAppointments.find(a => a.appointmentId === appointmentId);
    if (appointment) {
        showAppointmentReceipt(appointment);
    } else {
        showMessage('Receipt not found.', 'error');
    }
}

function cancelAppointment(id, studentName, gradeLevel, courseName, date, time) {
    if (confirm(`Are you sure you want to cancel your appointment for ${courseName} on ${date} at ${time}?`)) {
        // Cancel in course
        courses[courseName].cancelSlot(studentName, gradeLevel, date, time);
        
        // Cancel in time slot
        appointments[date][time].cancelSlot(studentName, gradeLevel);
        
        // Remove from allAppointments
        allAppointments = allAppointments.filter(a => a.appointmentId !== id);
        
        showMessage('Appointment cancelled successfully!', 'success');
        showCancelAppointment();
    }
}

// View All Appointments (Faculty only)
function showViewAllAppointments() {
    if (currentMode !== 'faculty') {
        showMessage('This section is for faculty only. Please login as faculty.', 'error');
        return;
    }
    
    document.getElementById('mainMenu').classList.add('hidden');
    const section = document.getElementById('viewAllAppointmentsSection');
    section.classList.remove('hidden');
    
    if (allAppointments.length === 0) {
        document.getElementById('allAppointmentsContent').innerHTML = 
            '<div class="message warning"><i class="fas fa-info-circle"></i> No appointments booked in the system yet.</div>';
        return;
    }
    
    // Sort appointments by date and time
    const sortedAppointments = [...allAppointments].sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.time.localeCompare(b.time);
    });
    
    let html = '<table class="appointments-table">';
    html += '<thead><tr><th>ID</th><th>Student Name</th><th>Grade Level</th><th>Course</th><th>Date</th><th>Time</th></tr></thead>';
    html += '<tbody>';
    
    sortedAppointments.forEach(appt => {
        html += `<tr>
            <td>${appt.appointmentId}</td>
            <td>${appt.studentName}</td>
            <td>${appt.gradeLevel}</td>
            <td>${appt.course}</td>
            <td>${appt.date}</td>
            <td>${appt.time}</td>
        </tr>`;
    });
    
    html += '</tbody></table>';
    
    // Summary statistics
    html += '<div class="summary-stats">';
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-chart-line"></i> Total Appointments:</h4>';
    html += `<p class="big-number">${allAppointments.length}</p>`;
    html += '</div>';
    
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-chart-pie"></i> By Grade Level:</h4>';
    gradeLevels.forEach(grade => {
        const count = allAppointments.filter(a => a.gradeLevel === grade).length;
        const percentage = allAppointments.length > 0 ? (count / allAppointments.length * 100).toFixed(1) : 0;
        html += `<p>${grade}: ${count} (${percentage}%)</p>`;
    });
    html += '</div>';
    
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-chart-pie"></i> By Course:</h4>';
    for (let course in courses) {
        const count = allAppointments.filter(a => a.course === course).length;
        const percentage = allAppointments.length > 0 ? (count / allAppointments.length * 100).toFixed(1) : 0;
        html += `<p>${course}: ${count} (${percentage}%)</p>`;
    }
    html += '</div>';
    
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-calendar"></i> By Date:</h4>';
    dates.forEach(date => {
        const count = allAppointments.filter(a => a.date === date).length;
        html += `<p>${date}: ${count}</p>`;
    });
    html += '</div>';
    html += '</div>';
    
    document.getElementById('allAppointmentsContent').innerHTML = html;
}

// Course Statistics (Faculty only)
function showCourseStatistics() {
    if (currentMode !== 'faculty') {
        showMessage('This section is for faculty only. Please login as faculty.', 'error');
        return;
    }
    
    document.getElementById('mainMenu').classList.add('hidden');
    const section = document.getElementById('courseStatisticsSection');
    section.classList.remove('hidden');
    
    let html = '<div class="statistics-container">';
    html += '<h3><i class="fas fa-chart-bar"></i> Course Statistics</h3>';
    
    // Course buttons
    html += '<div class="course-buttons">';
    for (let courseName in courses) {
        const course = courses[courseName];
        const totalBooked = allAppointments.filter(a => a.course === courseName).length;
        html += `<button onclick="showCourseDetails('${courseName}')" class="course-stat-btn">
            <i class="fas fa-graduation-cap"></i> ${courseName}<br>
            <small>${totalBooked}/${course.totalSlots} booked</small>
        </button>`;
    }
    html += '</div>';
    
    // Overall statistics
    html += '<div class="summary-stats">';
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-users"></i> Total Students</h4>';
    html += `<p>${allAppointments.length}</p>`;
    html += '</div>';
    
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-percent"></i> Overall Occupancy</h4>';
    const totalSlots = Object.values(courses).reduce((sum, c) => sum + c.totalSlots, 0);
    const occupancy = totalSlots > 0 ? (allAppointments.length / totalSlots * 100).toFixed(1) : 0;
    html += `<p>${occupancy}%</p>`;
    html += '</div>';
    
    html += '<div class="stat-box">';
    html += '<h4><i class="fas fa-calendar-week"></i> Busiest Day</h4>';
    const dateCounts = dates.map(date => ({
        date,
        count: allAppointments.filter(a => a.date === date).length
    }));
    const busiest = dateCounts.reduce((max, d) => d.count > max.count ? d : max, { count: 0 });
    html += `<p>${busiest.date} (${busiest.count} appointments)</p>`;
    html += '</div>';
    html += '</div>';
    
    // Details container
    html += '<div id="courseDetailsContainer" class="course-details"></div>';
    html += '</div>';
    
    document.getElementById('statisticsContent').innerHTML = html;
}

function showCourseDetails(courseName) {
    const course = courses[courseName];
    const courseAppointments = allAppointments.filter(a => a.course === courseName);
    
    let html = '<div class="course-card">';
    html += `<div class="course-header"><i class="fas fa-graduation-cap"></i> ${courseName} Details</div>`;
    
    // Statistics per grade level
    html += '<div class="summary-stats" style="grid-template-columns: repeat(4, 1fr);">';
    
    gradeLevels.forEach(grade => {
        const gradeAppointments = courseAppointments.filter(a => a.gradeLevel === grade);
        const totalGradeSlots = 120;
        const available = totalGradeSlots - gradeAppointments.length;
        const percentage = (gradeAppointments.length / totalGradeSlots * 100).toFixed(1);
        
        html += `<div class="stat-box">
            <h4>${grade}</h4>
            <p>Booked: ${gradeAppointments.length}</p>
            <p>Available: ${available}</p>
            <p>Occupancy: ${percentage}%</p>
        </div>`;
    });
    
    html += '</div>';
    
    // Appointments by date
    html += '<h4 style="margin: 20px 0 10px;"><i class="fas fa-calendar-alt"></i> Appointments by Date:</h4>';
    dates.forEach(date => {
        const dateAppointments = courseAppointments.filter(a => a.date === date);
        if (dateAppointments.length > 0) {
            html += `<div class="date-card">`;
            html += `<div class="date-header">${date} (${dateAppointments.length} appointments)</div>`;
            
            // Group by grade level
            gradeLevels.forEach(grade => {
                const gradeDateAppointments = dateAppointments.filter(a => a.gradeLevel === grade);
                if (gradeDateAppointments.length > 0) {
                    html += `<p><strong>${grade}:</strong></p>`;
                    gradeDateAppointments.forEach(appt => {
                        html += `<div class="slot-info">
                            <span><i class="fas fa-clock"></i> ${appt.time}</span>
                            <span><i class="fas fa-user"></i> ${appt.studentName}</span>
                        </div>`;
                    });
                }
            });
            
            html += '</div>';
        }
    });
    
    if (courseAppointments.length === 0) {
        html += '<p class="message info"><i class="fas fa-info-circle"></i> No appointments for this course yet.</p>';
    }
    
    html += '</div>';
    
    document.getElementById('courseDetailsContainer').innerHTML = html;
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    selectStudentMode(); // Start in student mode by default
    
    // Add click outside modal to close
    window.onclick = function(event) {
        const modal = document.getElementById('facultyModal');
        if (event.target === modal) {
            closeFacultyModal();
        }
        
        // NEW: Close receipt modal when clicking outside
        const receiptModal = document.getElementById('receiptModal');
        if (event.target === receiptModal) {
            closeReceiptModal();
        }
    };
});
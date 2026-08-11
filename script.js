const REQUIREMENTS = [
    {
        id: 'required',
        title: 'Required Courses',
        items: [
            { id: 'eng30', name: 'English 30-1 or 30-2' },
            { id: 'soc30', name: 'Social Studies 30-1 or 30-2' },
            { id: 'math20', name: 'Mathematics 20-1 or 20-2 or 20-3' },
            { id: 'sci20', name: 'Science 20, 24, Bio 20, Chem 20, Phys 20 (or Sci 10 + 14)' },
            { id: 'pe10', name: 'Physical Education 10' },
            { id: 'calm', name: 'Career and Life Management (CALM)' }
        ]
    },
    {
        id: 'specific_10',
        title: '10 Credits from Specific Areas',
        subtitle: 'CTS, Fine Arts, Second Languages, PE 20/30, RAP, Knowledge & Employability, etc.',
        items: [
            { id: 'spec_credits_1', name: '5 Credits in Specific Area (Set 1)' },
            { id: 'spec_credits_2', name: '5 Credits in Specific Area (Set 2)' }
        ]
    },
    {
        id: 'level30_10',
        title: '10 Credits in 30-Level Courses',
        subtitle: 'In addition to English and Social Studies',
        items: [
            { id: 'lvl30_1', name: '30-Level Course (Any)', credits: 5 },
            { id: 'lvl30_2', name: '30-Level Course (Any)', credits: 5 }
        ]
    },
    {
        id: 'other_courses',
        title: 'Other Common Courses',
        subtitle: 'Optional courses that contribute to your 100-credit total but are not specifically required',
        items: [
            { id: 'eng10', name: 'English 10-1 or 10-2', credits: 5 },
            { id: 'eng20', name: 'English 20-1 or 20-2', credits: 5 },
            { id: 'soc10', name: 'Social Studies 10-1 or 10-2', credits: 5 },
            { id: 'soc20', name: 'Social Studies 20-1 or 20-2', credits: 5 },
            { id: 'math10c', name: 'Mathematics 10C', credits: 5 },
            { id: 'sci10', name: 'Science 10', credits: 5 },
            { id: 'sci14', name: 'Science 14', credits: 5 },
            { id: 'ab10', name: 'Aboriginal Studies 10', credits: 5 },
            { id: 'ab20', name: 'Aboriginal Studies 20', credits: 5 },
            { id: 'ab30', name: 'Aboriginal Studies 30', credits: 5 },
            { id: 'pe20', name: 'Physical Education 20', credits: 5 },
            { id: 'pe30', name: 'Physical Education 30', credits: 5 }
        ]
    }
];

// Add credit values to other items
REQUIREMENTS[0].items.forEach(item => item.credits = (item.id === 'pe10' || item.id === 'calm') ? 3 : 5);
REQUIREMENTS[1].items.forEach(item => item.credits = 5);

const COOKIE_NAME = 'diploma_progress';
const CUSTOM_COURSES_COOKIE = 'custom_courses';
const CREDITS_COOKIE_NAME = 'diploma_credits';

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
        try {
            return JSON.parse(decodeURIComponent(parts.pop().split(';').shift()));
        } catch (e) {
            // If it's a simple string (like theme), return it directly if JSON parse fails?
            // Or maybe we should just return the string if it's not JSON?
            // The original code assumed JSON.
            // Let's try to return the string if JSON fails, or just return null.
            // Actually, for 'theme', we stored it as a string 'dark' or 'light' without JSON.stringify in the original code?
            // Wait, setCookie uses JSON.stringify.
            // setCookie('theme', 'dark') -> stores '"dark"'
            // JSON.parse('"dark"') -> 'dark'. So it works.
            return null;
        }
    }
    return null;
}

function setCookie(name, value, days = 365) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = `expires=${date.toUTCString()}`;
    document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))};${expires};path=/`;
}

function toggleRequirement(reqId) {
    const progress = getCookie(COOKIE_NAME) || {};
    if (progress[reqId]) {
        delete progress[reqId];
    } else {
        progress[reqId] = true;
    }
    setCookie(COOKIE_NAME, progress);
    calculateCredits();
    renderRequirements();
}

function calculateCredits() {
    const progress = getCookie(COOKIE_NAME) || {};
    const customCourses = getCookie(CUSTOM_COURSES_COOKIE) || [];
    let calculatedCredits = 0;
    
    // Calculate credits from checked items (standard requirements)
    REQUIREMENTS.forEach(section => {
        if (section.id !== 'total') {
            section.items.forEach(item => {
                if (progress[item.id]) {
                    calculatedCredits += (item.credits || 0);
                }
            });
        }
    });

    // Calculate credits from checked custom courses
    customCourses.forEach(course => {
        if (progress[course.id]) {
            calculatedCredits += (course.credits || 0);
        }
    });

    let extraCredits = parseInt(getCookie('extra_credits') || 0);
    
    // Fix negative extra credits
    if (extraCredits < 0) {
        extraCredits = 0;
        setCookie('extra_credits', 0);
    }

    let total = calculatedCredits + extraCredits;
    
    // Update slider UI
    const slider = document.getElementById('credits-slider');
    const display = document.getElementById('credits-display');
    
    if (slider && display) {
        // Set the minimum value to the calculated credits
        slider.min = calculatedCredits;
        
        // Ensure the slider value respects the new minimum
        if (total < calculatedCredits) {
            total = calculatedCredits;
        }
        
        slider.value = total;
        display.textContent = total;
        
        // Visual feedback if they passed 100
        if (total >= 100) {
            display.style.color = '#4caf50';
            display.style.fontWeight = 'bold';
        } else {
            display.style.color = '';
            display.style.fontWeight = '';
        }
    }
}

function updateCreditsDisplay(val) {
    document.getElementById('credits-display').textContent = val;
    
    // Update color dynamically while dragging
    const display = document.getElementById('credits-display');
    if (parseInt(val) >= 100) {
        display.style.color = '#4caf50';
        display.style.fontWeight = 'bold';
    } else {
        display.style.color = '';
        display.style.fontWeight = '';
    }
}

function manualCreditsUpdate(val) {
    // When user moves slider, we calculate the difference between current slider value 
    // and what the checked items provide, and save that as "extra" credits.
    const progress = getCookie(COOKIE_NAME) || {};
    const customCourses = getCookie(CUSTOM_COURSES_COOKIE) || [];
    let checkedCredits = 0;
    
    REQUIREMENTS.forEach(section => {
        if (section.id !== 'total') {
            section.items.forEach(item => {
                if (progress[item.id]) {
                    checkedCredits += (item.credits || 0);
                }
            });
        }
    });
    
    // Include custom courses in checked credits calculation
    customCourses.forEach(course => {
        if (progress[course.id]) {
            checkedCredits += (course.credits || 0);
        }
    });
    
    // Ensure val is at least checkedCredits
    if (parseInt(val) < checkedCredits) {
        val = checkedCredits;
        const slider = document.getElementById('credits-slider');
        if (slider) slider.value = val;
        updateCreditsDisplay(val);
    }
    
    const extra = parseInt(val) - checkedCredits;
    setCookie('extra_credits', extra);
}

function isCompleted(reqId) {
    const progress = getCookie(COOKIE_NAME) || {};
    return !!progress[reqId];
}

function renderRequirements() {
    const content = document.getElementById('content');
    content.innerHTML = '';
    
    const progress = getCookie(COOKIE_NAME) || {};
    const customCourses = getCookie(CUSTOM_COURSES_COOKIE) || [];
    
    // Create a temporary requirements list that includes custom courses
    const allRequirements = JSON.parse(JSON.stringify(REQUIREMENTS));
    
    // Add custom courses to the "Other Common Courses" section or a new section
    // Let's add them to a new "Custom Courses" section if there are any
    if (customCourses.length > 0) {
        // Check if we already have a custom section in the copy (we shouldn't, but good to be safe)
        // Actually, let's append it to the "Other Common Courses" section instead of a new one if preferred?
        // The user said "add the course to the other courses section".
        
        const otherCoursesSection = allRequirements.find(s => s.id === 'other_courses');
        if (otherCoursesSection) {
            // Add a separator or just append? Let's just append.
            // We need to mark them as custom so we can render the delete button.
            // We can do this by checking the ID prefix in the render loop.
            customCourses.forEach(c => otherCoursesSection.items.push(c));
        } else {
            // Fallback if that section doesn't exist for some reason
            allRequirements.push({
                id: 'custom_section',
                title: 'My Custom Courses',
                subtitle: 'Courses you have added manually',
                items: customCourses
            });
        }
    }

    let totalItems = 0;
    let completedItems = 0;

    allRequirements.forEach(section => {
        if (section.id === 'total') return; 

        const sectionDiv = document.createElement('div');
        sectionDiv.className = 'course-section';
        
        const sectionItems = section.items;
        const sectionTotal = sectionItems.length;
        const sectionCompleted = sectionItems.filter(item => isCompleted(item.id)).length;
        
        totalItems += sectionTotal;
        completedItems += sectionCompleted;
        
        const percentage = sectionTotal > 0 ? (sectionCompleted / sectionTotal) * 100 : 0;
        
        let subtitleHtml = section.subtitle ? `<p class="section-subtitle">${section.subtitle}</p>` : '';

        sectionDiv.innerHTML = `
            <div class="course-header">
                <div>
                    <div class="course-title">${section.title}</div>
                    ${subtitleHtml}
                </div>
                <div class="course-stats">${sectionCompleted}/${sectionTotal} Completed</div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${percentage}%">${Math.round(percentage)}%</div>
            </div>
            <div class="assignments-grid">
                ${sectionItems.map(item => `
                    <div class="assignment-item ${isCompleted(item.id) ? 'completed' : ''}" onclick="toggleRequirement('${item.id}')">
                        <input type="checkbox" class="checkbox" ${isCompleted(item.id) ? 'checked' : ''}>
                        <div class="assignment-name">
                            ${item.name} <span class="credit-badge">(${item.credits} credits)</span>
                            ${item.id.startsWith('custom_') ? 
                                `<button class="remove-btn" onclick="event.stopPropagation(); removeCustomCourse('${item.id}')" title="Remove Course">×</button>` 
                                : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        content.appendChild(sectionDiv);
    });

    calculateCredits();
}

function addCustomCourse() {
    const nameInput = document.getElementById('new-course-name');
    const creditsInput = document.getElementById('new-course-credits');
    
    const name = nameInput.value.trim();
    const credits = parseInt(creditsInput.value);
    
    if (!name) {
        alert('Please enter a course name.');
        return;
    }
    
    if (isNaN(credits) || credits < 1) {
        alert('Please enter a valid credit value (minimum 1).');
        return;
    }
    
    const customCourses = getCookie(CUSTOM_COURSES_COOKIE) || [];
    
    const newCourse = {
        id: 'custom_' + Date.now(),
        name: name,
        credits: credits
    };
    
    customCourses.push(newCourse);
    setCookie(CUSTOM_COURSES_COOKIE, customCourses);
    
    // Clear inputs
    nameInput.value = '';
    creditsInput.value = '5';
    
    renderRequirements();
}

function removeCustomCourse(courseId) {
    if (confirm('Are you sure you want to remove this course?')) {
        let customCourses = getCookie(CUSTOM_COURSES_COOKIE) || [];
        customCourses = customCourses.filter(c => c.id !== courseId);
        setCookie(CUSTOM_COURSES_COOKIE, customCourses);
        
        // Also remove from progress if it was checked
        const progress = getCookie(COOKIE_NAME) || {};
        if (progress[courseId]) {
            delete progress[courseId];
            setCookie(COOKIE_NAME, progress);
        }
        
        renderRequirements();
    }
}

function clearProgress() {
    if (confirm('Are you sure you want to clear all progress? This will also remove custom courses.')) {
        setCookie(COOKIE_NAME, {});
        setCookie('extra_credits', 0);
        setCookie(CUSTOM_COURSES_COOKIE, []); // Clear custom courses too? Or just progress? User said "clear all progress" usually implies resetting checks.
        // But maybe they want to keep the custom courses list but uncheck them?
        // The prompt said "remove the custom ones later too", implying individual removal.
        // Let's just clear progress (checks) and extra credits slider, but maybe keep the custom course definitions unless they explicitly delete them?
        // Actually, "clear all progress" usually means a full reset. Let's clear everything for a fresh start.
        
        // Reset slider value visually
        const slider = document.getElementById('credits-slider');
        const display = document.getElementById('credits-display');
        if (slider && display) {
            slider.value = 0;
            display.textContent = 0;
            display.style.color = '';
            display.style.fontWeight = '';
        }
        
        renderRequirements();
    }
}

// Dark Mode Toggle
const toggleSwitch = document.querySelector('.theme-switch input[type="checkbox"]');

function switchTheme(e) {
    if (e.target.checked) {
        document.body.classList.add('dark-mode');
        setCookie('theme', 'dark');
    } else {
        document.body.classList.remove('dark-mode');
        setCookie('theme', 'light');
    }
}

if (toggleSwitch) {
    toggleSwitch.addEventListener('change', switchTheme, false);
}

const currentTheme = getCookie('theme');
if (currentTheme === 'dark') {
    document.body.classList.add('dark-mode');
    if (toggleSwitch) toggleSwitch.checked = true;
}

// Initialize
renderRequirements();

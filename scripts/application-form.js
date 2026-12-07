/**
 * ⚠️ IMPORTANT: CONFIGURE YOUR EMAIL HERE ⚠️
 * 
 * Follow these steps to receive application notifications:
 * 
 * 1. Find the line below that says: 'YOUR_EMAIL@example.com'
 * 2. Replace it with your actual email address
 * 3. Example: 'wisdom.nwajiaku@gmail.com' or 'contact@zemawebsite.com'
 * 4. Save this file
 * 5. Test by submitting an application on any course page
 * 6. Check your email and verify the FormSubmit confirmation
 * 
 * FormSubmit is FREE and handles all email delivery automatically!
 */

// 📧 CHANGE THIS EMAIL ADDRESS:
const NOTIFICATION_EMAIL = 'Wisdomnwajiaku2007@gmail.com';
// Example: const NOTIFICATION_EMAIL = 'wisdom.nwajiaku@gmail.com';

// Application Form Handler
class ApplicationForm {
    constructor() {
        this.currentStep = 1;
        this.totalSteps = 4;
        this.formData = {
            courseName: '',
            plan: '',
            price: '',
            duration: '',
            cohort: '',
            fullName: '',
            email: '',
            whatsapp: '',
            location: '',
            ageRange: '',
            experienceLevel: '',
            preferredFormat: '',
            learningGoals: '',
            additionalMessage: '',
            consent: false
        };
        this.init();
    }

    init() {
        this.createModal();
        this.attachEventListeners();
    }

    createModal() {
        const modalHTML = `
            <div class="application-modal" id="applicationModal">
                <div class="application-modal-content">
                    <div class="loading-overlay">
                        <div class="spinner"></div>
                    </div>
                    
                    <div class="application-modal-header">
                        <h2>Apply Now</h2>
                        <p id="modalCourseName">for Course Name</p>
                        <button class="modal-close" onclick="applicationForm.closeModal()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <div class="application-modal-body">
                        <!-- Step Indicator -->
                        <div class="step-indicator">
                            <div class="step-indicator-item active" data-step="1">
                                <div class="step-number">1</div>
                                <div class="step-label">Plan</div>
                            </div>
                            <div class="step-indicator-item" data-step="2">
                                <div class="step-number">2</div>
                                <div class="step-label">Info</div>
                            </div>
                            <div class="step-indicator-item" data-step="3">
                                <div class="step-number">3</div>
                                <div class="step-label">Details</div>
                            </div>
                            <div class="step-indicator-item" data-step="4">
                                <div class="step-number">4</div>
                                <div class="step-label">Confirm</div>
                            </div>
                        </div>

                        <!-- Step 1: Plan Selection -->
                        <div class="form-step active" data-step="1">
                            <h3 style="margin-bottom: 20px; color: var(--primary-color);">Choose Your Plan</h3>
                            
                            <div class="plan-selection-grid">
                                <div class="plan-option" data-plan="Basic" data-price="50000" data-duration="2 Months">
                                    <div class="plan-name">Basic</div>
                                    <div class="plan-price">₦50,000</div>
                                    <div class="plan-duration">2 Months Access</div>
                                </div>
                                <div class="plan-option" data-plan="Professional" data-price="100000" data-duration="3 Months">
                                    <div class="plan-name">Professional</div>
                                    <div class="plan-price">₦100,000</div>
                                    <div class="plan-duration">3 Months Access</div>
                                </div>
                                <div class="plan-option" data-plan="Premium" data-price="150000" data-duration="Lifetime">
                                    <div class="plan-name">Premium</div>
                                    <div class="plan-price">₦150,000</div>
                                    <div class="plan-duration">Lifetime Access</div>
                                </div>
                            </div>

                            <h4 style="margin: 25px 0 15px; color: var(--primary-color);">Next Cohorts (start every 2 months)</h4>
                            <div class="cohort-grid">
                                <div class="cohort-option" data-cohort="February 2026">February 2026</div>
                                <div class="cohort-option" data-cohort="April 2026">April 2026</div>
                                <div class="cohort-option" data-cohort="June 2026">June 2026</div>
                                <div class="cohort-option" data-cohort="August 2026">August 2026</div>
                                <div class="cohort-option" data-cohort="October 2026">October 2026</div>
                                <div class="cohort-option" data-cohort="December 2026">December 2026</div>
                            </div>

                            <div class="selection-summary" id="selectionSummary" style="display: none;">
                                <h4>Your Selections</h4>
                                <p>Plan: <strong id="summaryPlan">-</strong></p>
                                <p>Price: <strong id="summaryPrice">-</strong></p>
                                <p>Duration: <strong id="summaryDuration">-</strong></p>
                                <p>Cohort: <strong id="summaryCohort">-</strong></p>
                            </div>
                        </div>

                        <!-- Step 2: Personal Information -->
                        <div class="form-step" data-step="2">
                            <div class="selection-summary" style="margin-bottom: 25px;">
                                <h4>Your Selections</h4>
                                <p>Plan: <strong id="summaryPlan2">-</strong> | Price: <strong id="summaryPrice2">-</strong> | Duration: <strong id="summaryDuration2">-</strong></p>
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label>Full Name <span class="required">*</span></label>
                                    <input type="text" id="fullName" placeholder="John Doe" required>
                                    <div class="error-message" id="fullNameError">Please enter your full name</div>
                                </div>
                                <div class="form-group">
                                    <label>Email Address <span class="required">*</span></label>
                                    <input type="email" id="email" placeholder="john@example.com" required>
                                    <div class="error-message" id="emailError">Please enter a valid email</div>
                                </div>
                            </div>

                            <div class="form-group">
                                <label>WhatsApp Number <span class="required">*</span></label>
                                <input type="tel" id="whatsapp" placeholder="+234 901 471 7705" required>
                                <div class="error-message" id="whatsappError">Please enter your WhatsApp number</div>
                            </div>

                            <div class="form-group">
                                <label>Selected Course/Service <span class="required">*</span></label>
                                <input type="text" id="selectedCourse" readonly style="background: rgba(0,31,63,0.05);">
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label>Location (City) <span class="required">*</span></label>
                                    <input type="text" id="location" placeholder="Lagos" required>
                                    <div class="error-message" id="locationError">Please enter your location</div>
                                </div>
                                <div class="form-group">
                                    <label>Age Range <span class="required">*</span></label>
                                    <select id="ageRange" required>
                                        <option value="">Select age range</option>
                                        <option value="Under 18">Under 18</option>
                                        <option value="18-24">18-24</option>
                                        <option value="25-34">25-34</option>
                                        <option value="35-44">35-44</option>
                                        <option value="45-54">45-54</option>
                                        <option value="55+">55+</option>
                                    </select>
                                    <div class="error-message" id="ageRangeError">Please select your age range</div>
                                </div>
                            </div>
                        </div>

                        <!-- Step 3: Additional Details -->
                        <div class="form-step" data-step="3">
                            <div class="form-row">
                                <div class="form-group">
                                    <label>Experience Level <span class="required">*</span></label>
                                    <select id="experienceLevel" required>
                                        <option value="">Select level</option>
                                        <option value="Beginner">Beginner</option>
                                        <option value="Intermediate">Intermediate</option>
                                        <option value="Advanced">Advanced</option>
                                    </select>
                                    <div class="error-message" id="experienceLevelError">Please select your experience level</div>
                                </div>
                                <div class="form-group">
                                    <label>Preferred Format <span class="required">*</span></label>
                                    <select id="preferredFormat" required>
                                        <option value="">Select format</option>
                                        <option value="Online">Online</option>
                                        <option value="In-Person">In-Person</option>
                                        <option value="Hybrid">Hybrid</option>
                                    </select>
                                    <div class="error-message" id="preferredFormatError">Please select your preferred format</div>
                                </div>
                            </div>

                            <div class="form-group">
                                <label>Learning Goals</label>
                                <textarea id="learningGoals" placeholder="What do you hope to achieve with this course?"></textarea>
                            </div>

                            <div class="form-group">
                                <label>Additional Message</label>
                                <textarea id="additionalMessage" placeholder="Any questions or additional information you'd like to share?"></textarea>
                            </div>
                        </div>

                        <!-- Step 4: Confirmation -->
                        <div class="form-step" data-step="4">
                            <div class="consent-group">
                                <input type="checkbox" id="consent" required>
                                <label for="consent">I agree to be contacted via email/WhatsApp about my application and next steps.</label>
                            </div>

                            <button class="btn-submit" id="submitBtn" disabled>
                                <i class="fas fa-paper-plane"></i> Submit Application
                            </button>

                            <p style="text-align: center; margin-top: 15px; font-size: 0.85rem; color: var(--text-color); opacity: 0.7;">
                                We'll review your application and get back to you within 24 hours.
                            </p>
                        </div>

                        <!-- Success Message (Hidden Initially) -->
                        <div class="form-step" data-step="success" style="display: none;">
                            <div class="success-message">
                                <div class="success-icon">
                                    <i class="fas fa-check"></i>
                                </div>
                                <h3>Application Submitted!</h3>
                                <p>Thank you for your interest in <strong id="successCourseName"></strong>.</p>
                                <p>We'll review your application and get back to you within 48 hours.</p>
                                
                                <div class="success-info">
                                    <i class="fas fa-envelope"></i>
                                    Check your email for confirmation details and next steps.
                                </div>
                            </div>
                        </div>

                        <!-- Navigation Buttons -->
                        <div class="form-navigation" id="formNavigation">
                            <button class="btn-prev" id="prevBtn" style="display: none;">
                                <i class="fas fa-arrow-left"></i> Previous
                            </button>
                            <button class="btn-next" id="nextBtn">
                                Next <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    attachEventListeners() {
        // Plan selection
        document.querySelectorAll('.plan-option').forEach(option => {
            option.addEventListener('click', (e) => this.selectPlan(e.currentTarget));
        });

        // Cohort selection
        document.querySelectorAll('.cohort-option').forEach(option => {
            option.addEventListener('click', (e) => this.selectCohort(e.currentTarget));
        });

        // Navigation buttons
        document.getElementById('nextBtn').addEventListener('click', () => this.nextStep());
        document.getElementById('prevBtn').addEventListener('click', () => this.prevStep());
        document.getElementById('submitBtn').addEventListener('click', () => this.submitForm());

        // Consent checkbox
        document.getElementById('consent').addEventListener('change', (e) => {
            document.getElementById('submitBtn').disabled = !e.target.checked;
        });

        // Close modal on outside click
        document.getElementById('applicationModal').addEventListener('click', (e) => {
            if (e.target.id === 'applicationModal') {
                this.closeModal();
            }
        });
    }

    openModal(courseName, selectedPlan = null) {
        this.formData.courseName = courseName;
        document.getElementById('modalCourseName').textContent = `for ${courseName}`;
        document.getElementById('selectedCourse').value = courseName;
        document.getElementById('successCourseName').textContent = courseName;

        // Pre-select plan if provided
        if (selectedPlan) {
            const planOption = Array.from(document.querySelectorAll('.plan-option'))
                .find(opt => opt.dataset.plan === selectedPlan);
            if (planOption) {
                this.selectPlan(planOption);
            }
        }

        document.getElementById('applicationModal').classList.add('active');
        document.body.style.overflow = 'hidden';

        // Ensure step 1 is shown correctly
        this.currentStep = 1;
        this.updateStepDisplay();
        document.querySelector('.step-indicator').style.display = 'flex';
    }

    closeModal() {
        document.getElementById('applicationModal').classList.remove('active');
        document.body.style.overflow = '';
        this.resetForm();
    }

    selectPlan(element) {
        document.querySelectorAll('.plan-option').forEach(opt => opt.classList.remove('selected'));
        element.classList.add('selected');

        this.formData.plan = element.dataset.plan;
        this.formData.price = element.dataset.price;
        this.formData.duration = element.dataset.duration;

        this.updateSummary();
    }

    selectCohort(element) {
        document.querySelectorAll('.cohort-option').forEach(opt => opt.classList.remove('selected'));
        element.classList.add('selected');

        this.formData.cohort = element.dataset.cohort;
        this.updateSummary();
    }

    updateSummary() {
        if (this.formData.plan && this.formData.cohort) {
            document.getElementById('selectionSummary').style.display = 'block';
            document.getElementById('summaryPlan').textContent = this.formData.plan;
            document.getElementById('summaryPrice').textContent = `₦${parseInt(this.formData.price).toLocaleString()}`;
            document.getElementById('summaryDuration').textContent = this.formData.duration;
            document.getElementById('summaryCohort').textContent = this.formData.cohort;

            // Update step 2 summary
            document.getElementById('summaryPlan2').textContent = this.formData.plan;
            document.getElementById('summaryPrice2').textContent = `₦${parseInt(this.formData.price).toLocaleString()}`;
            document.getElementById('summaryDuration2').textContent = this.formData.duration;
        }
    }

    validateStep(step) {
        if (step === 1) {
            if (!this.formData.plan || !this.formData.cohort) {
                alert('Please select both a plan and a cohort to continue.');
                return false;
            }
        } else if (step === 2) {
            const fields = ['fullName', 'email', 'whatsapp', 'location', 'ageRange'];
            let isValid = true;

            fields.forEach(field => {
                const input = document.getElementById(field);
                const error = document.getElementById(`${field}Error`);

                if (!input.value.trim()) {
                    input.classList.add('error');
                    error.classList.add('show');
                    isValid = false;
                } else {
                    input.classList.remove('error');
                    error.classList.remove('show');
                    this.formData[field] = input.value.trim();
                }
            });

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const emailInput = document.getElementById('email');
            if (emailInput.value && !emailRegex.test(emailInput.value)) {
                emailInput.classList.add('error');
                document.getElementById('emailError').textContent = 'Please enter a valid email address';
                document.getElementById('emailError').classList.add('show');
                isValid = false;
            }

            return isValid;
        } else if (step === 3) {
            const fields = ['experienceLevel', 'preferredFormat'];
            let isValid = true;

            fields.forEach(field => {
                const input = document.getElementById(field);
                const error = document.getElementById(`${field}Error`);

                if (!input.value) {
                    input.classList.add('error');
                    error.classList.add('show');
                    isValid = false;
                } else {
                    input.classList.remove('error');
                    error.classList.remove('show');
                    this.formData[field] = input.value;
                }
            });

            // Save optional fields
            this.formData.learningGoals = document.getElementById('learningGoals').value;
            this.formData.additionalMessage = document.getElementById('additionalMessage').value;

            return isValid;
        }

        return true;
    }

    nextStep() {
        if (!this.validateStep(this.currentStep)) {
            return;
        }

        if (this.currentStep < this.totalSteps) {
            this.currentStep++;
            this.updateStepDisplay();
        }
    }

    prevStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.updateStepDisplay();
        }
    }

    updateStepDisplay() {
        // Update step indicators
        document.querySelectorAll('.step-indicator-item').forEach((item, index) => {
            item.classList.remove('active', 'completed');
            if (index + 1 < this.currentStep) {
                item.classList.add('completed');
            } else if (index + 1 === this.currentStep) {
                item.classList.add('active');
            }
        });

        // Update form steps
        document.querySelectorAll('.form-step').forEach(step => {
            step.classList.remove('active');
            step.style.display = ''; // Clear any inline display styles
        });

        const currentStepEl = document.querySelector(`.form-step[data-step="${this.currentStep}"]`);
        if (currentStepEl) {
            currentStepEl.classList.add('active');
        }

        // Update navigation buttons
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const navigation = document.getElementById('formNavigation');

        if (this.currentStep === 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'block';
            navigation.style.display = 'flex';
        } else if (this.currentStep === this.totalSteps) {
            prevBtn.style.display = 'block';
            nextBtn.style.display = 'none';
            navigation.style.display = 'flex'; // Show navigation so Previous button is visible
        } else if (this.currentStep === 'success') {
            navigation.style.display = 'none';
        } else {
            prevBtn.style.display = 'block';
            nextBtn.style.display = 'block';
            navigation.style.display = 'flex';
        }
    }

    async submitForm() {
        const loadingOverlay = document.querySelector('.loading-overlay');
        loadingOverlay.classList.add('active');

        try {
            // Prepare form data for submission
            const submissionData = {
                ...this.formData,
                submittedAt: new Date().toISOString()
            };



            // ⚠️ IMPORTANT: Update NOTIFICATION_EMAIL at the top of this file!
            const response = await fetch(`https://formsubmit.co/ajax/${NOTIFICATION_EMAIL}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    _subject: `🎓 New Course Application: ${this.formData.courseName}`,
                    _template: 'table',
                    _autoresponse: `Thank you for applying to ${this.formData.courseName}! We have received your application and will review it within 24-48 hours. We'll contact you via email or WhatsApp with the next steps.`,
                    'Course Name': this.formData.courseName,
                    'Plan': this.formData.plan,
                    'Price': `₦${parseInt(this.formData.price).toLocaleString()}`,
                    'Duration': this.formData.duration,
                    'Cohort': this.formData.cohort,
                    'Full Name': this.formData.fullName,
                    'Email': this.formData.email,
                    'WhatsApp': this.formData.whatsapp,
                    'Location': this.formData.location,
                    'Age Range': this.formData.ageRange,
                    'Experience Level': this.formData.experienceLevel,
                    'Preferred Format': this.formData.preferredFormat,
                    'Learning Goals': this.formData.learningGoals || 'N/A',
                    'Additional Message': this.formData.additionalMessage || 'N/A'
                })
            });

            loadingOverlay.classList.remove('active');

            if (response.ok) {
                this.showSuccess();
            } else {
                throw new Error('Submission failed');
            }
        } catch (error) {
            loadingOverlay.classList.remove('active');
            alert('There was an error submitting your application. Please try again or contact us directly at contact@zemawebsite.com');
            console.error('Submission error:', error);
        }
    }



    showSuccess() {
        this.currentStep = 'success';
        this.updateStepDisplay();

        // Hide step indicators on success
        document.querySelector('.step-indicator').style.display = 'none';

        // Auto-close after 10 seconds
        setTimeout(() => {
            this.closeModal();
        }, 10000);
    }

    resetForm() {
        this.currentStep = 1;
        this.formData = {
            courseName: '',
            plan: '',
            price: '',
            duration: '',
            cohort: '',
            fullName: '',
            email: '',
            whatsapp: '',
            location: '',
            ageRange: '',
            experienceLevel: '',
            preferredFormat: '',
            learningGoals: '',
            additionalMessage: '',
            consent: false
        };

        // Reset form fields
        document.querySelectorAll('input:not([type="checkbox"]), select, textarea').forEach(field => {
            if (!field.readOnly) field.value = '';
            field.classList.remove('error');
        });
        document.querySelectorAll('.error-message').forEach(msg => msg.classList.remove('show'));
        document.querySelectorAll('.plan-option, .cohort-option').forEach(opt => opt.classList.remove('selected'));
        document.getElementById('consent').checked = false;
        document.getElementById('submitBtn').disabled = true;
        document.getElementById('selectionSummary').style.display = 'none';

        this.updateStepDisplay();
    }
}

// Initialize the application form
let applicationForm;
document.addEventListener('DOMContentLoaded', () => {
    applicationForm = new ApplicationForm();
});

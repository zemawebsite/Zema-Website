# Application Form Setup Guide

## 📧 Email Configuration

To receive application notifications, you need to configure your email in the `scripts/application-form.js` file.

### Step 1: Set Up FormSubmit.co (FREE Email Service)

1. Open `scripts/application-form.js`
2. Find line with: `https://formsubmit.co/ajax/YOUR_EMAIL@example.com`
3. Replace `YOUR_EMAIL@example.com` with your actual email (e.g., `wisdom.nwajiaku@gmail.com`)

Example:
```javascript
const response = await fetch('https://formsubmit.co/ajax/wisdom.nwajiaku@gmail.com', {
```

### Step 2: First Submission Verification

The first time someone submits the form:
- FormSubmit will send a verification email to your configured email address
- Click the confirmation link in that email
- After confirmation, all future submissions will be delivered automatically

---

## 🔄 Applying to All Course Pages

You need to update all course pages with the application form. Here's what to do for EACH course page:

### Files to Update:
- ✅ `courses/forex-trading.html` (DONE)
- ⬜ `courses/ui-ux-design.html`
- ⬜ `courses/project-management.html`
- ⬜ `courses/videography.html  
- ⬜ `courses/python-programming.html`
- ⬜ `courses/graphic-design.html`
- ⬜ `courses/web-development.html`
- ⬜ `courses/app-development.html`
- ⬜ `courses/cybersecurity.html`
- ⬜ `courses/data-analysis.html`
- ⬜ `courses/digital-marketing.html`
- ⬜ `courses/computer-literacy.html`

### Changes Needed for Each File:

#### 1. Add CSS Link (in `<head>` section, after main.css):
```html
<link rel="stylesheet" href="../styles/application-form.css">
```

#### 2. Add JavaScript (before `</body>` tag, after main.js):
```html
<script src="../scripts/application-form.js"></script>
```

#### 3. Update Button Links (for all three pricing buttons):

**Basic Plan Button:**
```html
<!-- OLD -->
<a href="#" class="btn btn-primary" style="width: 100%; text-align: center;">Get Started</a>

<!-- NEW -->
<button onclick="applicationForm.openModal('COURSE_NAME', 'Basic')" class="btn btn-primary" style="width: 100%; text-align: center; border: none; cursor: pointer;">Get Started</button>
```

**Professional Plan Button:**
```html
<!-- OLD -->
<a href="#" class="btn btn-accent" style="width: 100%; text-align: center;">Enroll Now</a>

<!-- NEW -->
<button onclick="applicationForm.openModal('COURSE_NAME', 'Professional')" class="btn btn-accent" style="width: 100%; text-align: center; border: none; cursor: pointer;">Enroll Now</button>
```

**Premium Plan Button:**
```html
<!-- OLD -->
<a href="#" class="btn btn-primary" style="width: 100%; text-align: center;">Go Premium</a>

<!-- NEW -->
<button onclick="applicationForm.openModal('COURSE_NAME', 'Premium')" class="btn btn-primary" style="width: 100%; text-align: center; border: none; cursor: pointer;">Go Premium</button>
```

**IMPORTANT:** Replace `'COURSE_NAME'` with the actual course name:
- `'UI/UX Design'`
- `'Project Management'`
- `'Videography & Video Editing'`
- `'Python Programming & Automation'`
- `'Graphic Design'`
- `'Web Development'`
- `'App Development'`
- `'Cybersecurity'`
- `'Data Analysis'`
- `'Digital Marketing'`
- `'Computer Literacy'`

---

## 📝 What Happens When Users Submit:

1. **User clicks** "Get Started", "Enroll Now", or "Go Premium"
2. **Modal opens** with pre-selected plan
3. **User fills** 4-step form (Plan → Info → Details → Confirm)
4. **On submit**, email is sent to you with:
   - Course name
   - Selected plan and price
   - Student's full contact info
   - All additional details

5. **User sees** success message
6. **Auto-confirmation email** to student (via FormSubmit)

---

## 🎨 Customization Options

### Change Cohort Dates:
Edit the cohort options in `scripts/application-form.js` (around line 91):
```javascript
<div class="cohort-option" data-cohort="February 2025">February 2025</div>
```

### Modify Plan Prices:
Adjust prices in the modal HTML (lines 80-98 in application-form.js):
```javascript
data-price="50000"  // Basic
data-price="100000" // Professional  
data-price="150000" // Premium
```

### Change Email Template:
In application-form.js, modify the email subject and content (around line 573):
```javascript
_subject: `New Course Application: ${this.formData.courseName}`,
```

---

## ✅ Testing Checklist

- [ ] Email configured in application-form.js
- [ ] All course pages updated with CSS link
- [ ] All course pages updated with JS script
- [ ] All buttons changed from `<a>` to `<button with onclick`
- [ ] Test modal opens when clicking buttons
- [ ] Test form validation works
- [ ] Submit test application
- [ ] Verify email received
- [ ] Confirm email sent to verify FormSubmit

---

## 🆘 Troubleshooting

**Modal doesn't appear:**
- Check browser console for errors
- Ensure application-form.js is loaded
- Verify applicationForm object exists

**Buttons don't work:**
- Make sure buttons have `onclick` attribute
- Check course name spelling matches exactly
- Verify no JavaScript errors

**Email not received:**
- Confirm FormSubmit verification completed
- Check spam folder
- Verify email address in code is correct
- Test with different browser

---

## 🎨 Color Scheme (Already Applied)

The form uses your Zema colors:
- **Primary:** `#001F3F` (Dark Blue)
- **Accent:** `#FFA500` (Orange)
- **Background:** White/Light gray
- **Text:** Dark gray

---

Need help? Check the browser console for any error messages!

#!/bin/bash

# Course Application Form Integration Script
# This script updates all course pages with the application form

echo "🚀 Starting Course Pages Update..."
echo ""

# Array of course files and their display names
declare -A courses=(
    ["ui-ux-design.html"]="UI/UX Design"
    ["project-management.html"]="Project Management"
    ["videography.html"]="Videography & Video Editing"
    ["python-programming.html"]="Python Programming & Automation"
    ["graphic-design.html"]="Graphic Design"
    ["web-development.html"]="Web Development"
    ["app-development.html"]="App Development"
    ["cybersecurity.html"]="Cybersecurity"
    ["data-analysis.html"]="Data Analysis"
    ["digital-marketing.html"]="Digital Marketing"
    ["computer-literacy.html"]="Computer Literacy"
)

cd /home/wisdom/Zemawebsite/courses || exit

for file in "${!courses[@]}"; do
    courseName="${courses[$file]}"
    echo "📝 Updating: $file ($courseName)"
    
    # Check if file exists
    if [ ! -f "$file" ]; then
        echo "   ⚠️  File not found: $file"
        continue
    fi
    
    # 1. Add CSS link (if not already present)
    if ! grep -q "application-form.css" "$file"; then
        sed -i 's|<link rel="stylesheet" href="../styles/main.css">|<link rel="stylesheet" href="../styles/main.css">\n    <link rel="stylesheet" href="../styles/application-form.css">|' "$file"
        echo "   ✅ Added CSS link"
    else
        echo "   ⏭️  CSS already linked"
    fi
    
    # 2. Add JS script (if not already present)
    if ! grep -q "application-form.js" "$file"; then
        sed -i 's|<script src="../scripts/main.js"></script>|<script src="../scripts/main.js"></script>\n    <script src="../scripts/application-form.js"></script>|' "$file"
        echo "   ✅ Added JS script"
    else
        echo "   ⏭️  JS already linked"
    fi
    
    # 3. Update Basic Plan button
    sed -i "s|<a href=\"#\" class=\"btn btn-primary\" style=\"width: 100%; text-align: center;\">Get|<button onclick=\"applicationForm.openModal('$courseName', 'Basic')\" class=\"btn btn-primary\" style=\"width: 100%; text-align: center; border: none; cursor: pointer;\">Get|g" "$file"
    sed -i "s|Started</a>|Started</button>|g" "$file"
    
    # 4. Update Professional Plan button
    sed -i "s|<a href=\"#\" class=\"btn btn-accent\" style=\"width: 100%; text-align: center;\">Enroll|<button onclick=\"applicationForm.openModal('$courseName', 'Professional')\" class=\"btn btn-accent\" style=\"width: 100%; text-align: center; border: none; cursor: pointer;\">Enroll|g" "$file"
    sed -i "s|Now</a>|Now</button>|g" "$file"
    
    # 5. Update Premium Plan button  
    sed -i "s|<a href=\"#\" class=\"btn btn-primary\" style=\"width: 100%; text-align: center;\">Go|<button onclick=\"applicationForm.openModal('$courseName', 'Premium')\" class=\"btn btn-primary\" style=\"width: 100%; text-align: center; border: none; cursor: pointer;\">Go|g" "$file"
    sed -i "s|Premium</a>|Premium</button>|g" "$file"
    
    echo "   ✅ Updated all buttons"
    echo ""
done

echo "✨ All course pages have been updated!"
echo ""
echo "📋 Next Steps:"
echo "1. Open scripts/application-form.js"
echo "2. Replace 'YOUR_EMAIL@example.com' with your actual email"
echo "3. Test the form on any course page"
echo "4. Submit a test application"
echo "5. Verify the email in FormSubmit"
echo ""
echo "📖 See APPLICATION_FORM_SETUP.md for detailed instructions"

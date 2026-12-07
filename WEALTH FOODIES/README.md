# WEALTHY KITCHEN — Modern Food Website

This project is a frontend-only food ordering website built with **HTML, CSS and JavaScript**.

## What is included

- `index.html` — landing page inspired by your screenshot
- `login.html` — user/admin login
- `signup.html` — user registration
- `cart.html` — basket and demo checkout
- `success.html` — order confirmation
- `css/style.css` — all visual styling
- `js/app.js` — shared localStorage/database helpers
- `js/home.js` — landing-page food rendering
- `js/auth.js` — signup/login/logout
- `js/dashboard.js` — user dashboard
- `js/cart.js` — basket and orders
- `js/profile.js` — profile data
- `js/admin.js` — admin food editing

## How to run

1. Create a folder called `foodies`.
2. Copy the files/folders from this project into it.
3. Keep the structure exactly like this:

```text
foodies/
├── index.html
├── login.html
├── signup.html
├── dashboard.html
├── cart.html
├── profile.html
├── success.html
├── admin/
│   └── admin.html
├── css/
│   └── style.css
└── js/
    ├── app.js
    ├── home.js
    ├── auth.js
    ├── dashboard.js
    ├── cart.js
    ├── profile.js
    └── admin.js
```

4. Open `index.html` in a browser, or upload the folder to GitHub Pages, Netlify, Vercel static hosting, or your normal web host.

## Demo admin

Email: `admin@foodies.local`
Password: `admin123`

Log in with that account and open **Admin Studio**.

## Editing foods

Admin Studio lets you:
- change food name
- change price
- change category
- change food image URL
- add foods
- delete foods

Changes are stored in the browser using `localStorage`.

## Important

This version is a **frontend prototype**. User passwords and data are stored in the browser, so it is not suitable for real customer accounts or real payments.

For a production version, replace the localStorage authentication with a backend/database and hashed passwords. Add a real payment provider only after the backend and security layer are in place.

## Design direction

The visual system uses:
- wine/red food-brand colours
- glassy surfaces
- soft shadows
- oversized editorial typography
- rounded cards
- animated loading screen
- responsive mobile layout
- separate HTML pages and JavaScript files
- dashboard/admin studio structure

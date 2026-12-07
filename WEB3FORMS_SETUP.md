# Web3Forms Setup Instructions

## Step 1: Get Your Access Key

1. Go to https://web3forms.com
2. Click "Get Started" or "Create Access Key"
3. Enter your email: **wisdomnwajiaku2007@gmail.com**
4. Click "Create Access Key"
5. You'll receive an email with your access key

## Step 2: Add Access Key to Your Website

1. Open `/home/wisdom/Zemawebsite/index.html`
2. Find line 288 (approximately):
   ```html
   <input type="hidden" name="access_key" value="YOUR_WEB3FORMS_ACCESS_KEY">
   ```
3. Replace `YOUR_WEB3FORMS_ACCESS_KEY` with the actual access key from the email

## How It Works

When a user fills out your contact form and clicks "Send Message":

1. ✅ **Email Sent**: The message is sent to `wisdomnwajiaku2007@gmail.com` via Web3Forms
2. ✅ **WhatsApp Opened**: A WhatsApp chat window opens with the message pre-filled to `+2347043850950`
3. ✅ **User Feedback**: The user sees a success message
4. ✅ **Form Reset**: The form clears automatically

## Features Included

- ⏳ Loading state ("Sending..." text)
- ✅ Success message with green background
- ❌ Error message if something goes wrong
- 🔄 Automatic form reset after successful submission
- 📱 Responsive design
- 🌙 Dark mode support for messages

## Testing

After adding your access key:
1. Open your website
2. Fill out the contact form
3. Click "Send Message"
4. You should receive an email AND WhatsApp should open with the message

## Notes

- Web3Forms is **100% free** for up to 250 submissions per month
- No backend server required
- Messages include the sender's name, email, and message
- WhatsApp will open in a new tab (user needs to click "Send" in WhatsApp)

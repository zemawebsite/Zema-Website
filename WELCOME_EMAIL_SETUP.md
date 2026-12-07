<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; color: #1a1d23;">
    <div style="max-width: 600px; border: 2px solid #E63946; padding: 20px; border-radius: 10px;">
        <h2 style="color: #E63946; border-bottom: 1px solid #eee; padding-bottom: 10px;">New Volunteer Candidate</h2>
        <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; font-weight: bold; width: 30%;">Full Name:</td><td>{{ params.first_name }} {{ params.last_name }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Email:</td><td>{{ params.email }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Phone:</td><td>{{ params.phone }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold; color: #E63946;">Age:</td><td style="font-weight: bold; color: #E63946;">{{ params.age }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Volunteer Roles:</td><td>{{ params.roles }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Experience:</td><td>{{ params.experience }}</td></tr>
            <tr><td style="padding: 8px; font-weight: bold;">Why Volunteer:</td><td>{{ params.reason }}</td></tr>
        </table>
        <p style="margin-top: 20px;"><a href="mailto:{{ params.email }}" style="background: #E63946; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reply to Candidate</a></p>
    </div>
</body>
</html>

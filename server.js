require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const cron = require("node-cron");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "subscribers.json");

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS,
    },
});

transporter.verify((error) => {
    if (error) console.error("❌ Gmail Configuration Error:", error.message);
    else console.log("✅ Mail Server is ready.");
});

app.post("/api/notify", async (req, res) => {
    const { firstName, lastName, email } = req.body;

    if (!firstName || !lastName || !email) {
        return res.status(400).json({ error: "All fields are required." });
    }

    const subscriber = {
        firstName,
        lastName,
        email,
        date: new Date().toISOString(),
        reported: false
    };

    try {
        const data = JSON.parse(fs.readFileSync(DB_FILE));
        data.push(subscriber);
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

        const timestamp = new Date().getTime();

        const userMail = {
            from: `"Sourabh Kulkarni" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: "You're on the list! 🚀",
            html: `
        <div style="font-family: 'Inter', -apple-system, sans-serif; max-width: 500px; margin: auto; background: #0f1117; color: #e5e7eb; border-radius: 12px; overflow: hidden;">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #ff6a00, #0044ff); padding: 20px 30px;">
            <p style="margin: 0; color: #fff; letter-spacing: 2px; font-size: 16px; font-weight: 800; text-transform: uppercase;">SOURABH KULKARNI</p>
          </div>
          
          <!-- Body -->
          <div style="padding: 30px;">
            <p style="font-size: 16px; margin: 0 0 15px; color: #fff;">Hey ${firstName}, 👋</p>
            <p style="font-size: 15px; line-height: 1.5; color: #9ca3af; margin: 0 0 15px;">
              Thanks for signing up! My brand new project is currently under development, and you're officially on the waitlist. 🚀
            </p>
            <p style="font-size: 15px; line-height: 1.5; color: #9ca3af; margin: 0 0 20px;">
              I'll reach out as soon as things are ready — it's going to be amazing! Once it is launched, I will send you a mail notification for the same. ✨
            </p>
            
            <p style="font-size: 15px; color: #ffffff; margin: 25px 0 5px;">Thanks!!!</p>
            <br>
            <p style="font-size: 15px; color: #ffffff; margin: 0 0 5px;">Regards,</p>
            <br>
            <p style="font-size: 15px; font-weight: 600; color: #ffffff; margin: 0;">— Sourabh Kulkarni</p>
          </div>

          <!-- Footer -->
          <div style="background: #090a0f; padding: 15px 30px; border-top: 1px solid rgba(255,255,255,0.05);">
            <p style="font-size: 11px; color: #4b5563; margin: 0;">
              Sent from <a href="https://sourabhkulkarni.in" style="color: #6366f1; text-decoration: none;">sourabhkulkarni.in</a>
            </p>
          </div>
          <div style="display:none; white-space:nowrap; font:15px courier; color:#ffffff;">
            - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - ${timestamp}
          </div>
        </div>
      `
        };

        await transporter.sendMail(userMail);
        res.json({ message: "Success" });

    } catch (err) {
        console.error("Email Error:", err);
        res.json({ message: "Saved" });
    }
});

cron.schedule("0 9 * * 0", async () => {
    try {
        const data = JSON.parse(fs.readFileSync(DB_FILE));
        const newSignups = data.filter(s => !s.reported);
        if (newSignups.length === 0) return;
        
        // Create detailed signup list
        const signupDetails = newSignups.map((signup, index) => {
            const signupDate = new Date(signup.date).toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            return `${index + 1}. ${signup.firstName} ${signup.lastName}\n   Email: ${signup.email}\n   Signed up: ${signupDate}`;
        }).join('\n\n');
        
        const emailContent = `
Weekly Signup Report

Total new signups this week: ${newSignups.length}

Detailed Signup List:
${signupDetails}

---
This is an automated weekly report from your coming soon page.
        `.trim();
        
        await transporter.sendMail({
            from: `"Update Reports" <${process.env.GMAIL_USER}>`,
            to: "developer.sourabhk@gmail.com",
            subject: `Weekly Report: ${newSignups.length} New Signups`,
            text: emailContent
        });
        newSignups.forEach(s => s.reported = true);
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (err) { console.error("Cron Error"); }
});

app.get("/health", (_, res) => res.json({ status: "ok" }));
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
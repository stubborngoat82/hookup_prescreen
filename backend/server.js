// server.js (Corrected Version)
const express = require('express');
const { MongoClient } = require('mongodb');
const nodemailer = require('nodemailer');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, '../public'))); // Serve your HTML file

// MongoDB connection string - MOVED TO ENVIRONMENT VARIABLE
const MONGODB_URI = process.env.MONGODB_URI;

// Email transporter setup - FIXED CONFIGURATION
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'noblegoat602@gmail.com',
        pass: process.env.EMAIL_APP_PASSWORD // MUST be App Password, not regular password
    }
});

// Test email configuration on startup
transporter.verify((error, success) => {
    if (error) {
        console.log('❌ Email configuration error:', error.message);
        console.log('💡 Make sure you have a Gmail App Password set up!');
    } else {
        console.log('✅ Email server is ready to send messages');
    }
});

const mongoOptions = {
    ssl: true,
    authSource: 'admin',
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000, 
    family: 4
};

// Test MongoDB connection function
async function testMongoConnection() {
    let client;
    try {
        client = new MongoClient(MONGODB_URI, mongoOptions);
        await client.connect();
        console.log('✅ Connected to MongoDB Atlas successfully');
        return true;
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        return false;
    } finally {
        if (client) {
            await client.close();
        }
    }
}

// Calculate compatibility score function
function calculateCompatibilityScore(responses) {
    let score = 0;
    const maxScore = 80; // 8 questions × 10 points each

    console.log('📊 Received responses:', responses); // Debug log

    // FIXED: Use exact field names from your HTML form
    const scoringRules = {
        luggage: { 'no-luggage': 10, 'small-bag': 8, 'multiple-bags': 5, 'rolling-trunk': 3 },
        personalSpace: { 'friendly-chat': 10, 'no-talking': 7, 'extended-ride': 4 },
        homebase: { 'own-place': 10, 'friends-couch': 8, 'nearest-wifi': 6, 'stay-here': 3 },
        emotionalBaggage: { 'hands-free': 10, 'fanny-pack': 8, 'arms-full': 5, 'airport-carousel': 2 },
        goodbyeStyle: { 'call-me-later': 10, 'gone-60-seconds': 7, 'home-alone': 5, 'titanic': 3 },
        financialIndependence: { 'already-venmoed': 10, 'owe-something': 6, 'cover-me': 3 },
        sleepoverReflex: { 'one': 10, 'zero': 8, 'mail-forwarded': 4 },
        dramaLevel: { 'netflix-documentary': 10, 'reality-tv': 6, 'shakespearean-tragedy': 2 }
    };

    Object.keys(responses).forEach(key => {
        if (responses[key] && scoringRules[key]) {
            const points = scoringRules[key][responses[key]];
            if (points !== undefined) {
                score += points;
                console.log(`✅ ${key}: ${responses[key]} = ${points} points`);
            }
        }
    });

    const compatibilityScore = Math.round((score / maxScore) * 100);
    console.log(`🎯 Final score: ${score}/${maxScore} = ${compatibilityScore}%`);

    return compatibilityScore;
}
// ROUTE: Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ROUTE: Save quiz response to MongoDB
app.post('/api/save-quiz-response', async (req, res) => {
    let client;
    try {
        // Add server-side data processing
        const requestData = req.body;
        const compatibilityScore = calculateCompatibilityScore(requestData.responses);

        const responseData = {
            ...requestData,
            compatibilityScore,
            serverTimestamp: new Date(),
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent')
        };

        client = new MongoClient(MONGODB_URI);
        await client.connect();

        const db = client.db('compatibility_quiz');
        const collection = db.collection('responses');

        const result = await collection.insertOne(responseData);

        console.log('✅ Quiz response saved:', result.insertedId);
        res.json({
            success: true,
            insertedId: result.insertedId,
            compatibilityScore
        });

    } catch (error) {
        console.error('❌ Database error:', error);
        res.status(500).json({
            error: 'Failed to save data',
            message: error.message
        });
    } finally {
        if (client) {
            await client.close();
        }
    }
});

// ROUTE: Send quiz results via email
app.post('/api/send-quiz-email', async (req, res) => {
    try {
        const { personalInfo, responses, compatibilityScore, timestamp } = req.body;

        // Validate required data
        if (!personalInfo || !personalInfo.email || !personalInfo.name) {
            return res.status(400).json({ error: 'Missing required personal information' });
        }

        // Email to user - IMPROVED HTML TEMPLATE
        const userEmailHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
.email-container { 
max-width: 600px; 
margin: 0 auto; 
font-family: Arial, sans-serif; 
background: #fffcf2;
border-radius: 12px;
overflow: hidden;
box-shadow: 0 10px 30px rgba(37, 36, 34, 0.2);
}

.header { 
background: #eb5e28; 
color: #eb5e28; 
padding: 30px; 
text-align: center; 
}

.content { 
padding: 30px; 
background: #fffcf2; 
color: #252422;
line-height: 1.6;
}

.score-badge { 
background: #eb5e28; 
color: #fffcf2; 
padding: 15px 30px; 
border-radius: 50px; 
display: inline-block; 
font-size: 24px; 
font-weight: bold; 
margin: 20px 0;
box-shadow: 0 4px 12px rgba(235, 94, 40, 0.3);
}

.response-item { 
background: whitesmoke; 
padding: 18px; 
margin: 12px 0; 
border-radius: 8px; 
border: 4px solid #eb5e28; 
color: #252422;
font-size: 15px;
}

.response-item strong {
color: #403d39;
font-weight: 600;
}

.footer { 
text-align: center; 
padding: 25px 20px; 
color: #403d39; 
font-size: 12px; 
background: rgba(204, 197, 185, 0.2);
border-top: 1px solid #ccc5b9;
}

h1, h2, h3 {
color: #252422;
margin-bottom: 15px;
}

p {
margin-bottom: 12px;
color: #252422;
}       </style>
</head>
<body>
    <div class="email-container">
        <div class="header">
            <h1>😈Hookup Pre-Screening Results😈</h1>
        </div>
        <div class="content">
            <p>Hi <strong>${personalInfo.name}</strong>,</p>
            <p>Thanks for taking our compatibility quiz! Here are your personalized results:</p>
            
            <div style="text-align: center;">
                <div class="score-badge">Score: ${compatibilityScore}/100</div>
            </div>
            
            <h3 style="color: #2c3e50; margin-top: 30px;">📊 Your Compatibility Profile:</h3>
            
            <div class="response-item">
                <strong>🧳 Luggage Style:</strong> ${responses.luggage || 'Not specified'}
                ${responses.luggageDetails ? `<br><em>"${responses.luggageDetails}"</em>` : ''}
            </div>
            <div class="response-item">
                <strong>👥 Personal Space:</strong> ${responses.personalSpace || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>🏠 Home Base Preference:</strong> ${responses.homebase || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>💼 Emotional Baggage Level:</strong> ${responses.emotionalBaggage || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>🎬 Goodbye Style:</strong> ${responses.goodbyeStyle || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>💳 Financial Independence:</strong> ${responses.financialIndependence || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>🌙 Sleepover Preference:</strong> ${responses.sleepoverReflex || 'Not specified'}
            </div>
            <div class="response-item">
                <strong>🎭 Drama Level:</strong> ${responses.dramaLevel || 'Not specified'}
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: linear-gradient(45deg, #ff6b6b22, #4ecdc422); border-radius: 10px; text-align: center;">
                <h3 style="color: #2c3e50;">🎯 What This Means:</h3>
                <p style="font-size: 16px; line-height: 1.6;">
${compatibilityScore >= 80 ? 'Solid choice - low drama, knows what they want, respects boundaries. The kind of guy who actually leaves when he says he will.' :
compatibilityScore >= 60 ? 'Pretty straightforward - good balance of fun and chill. Won\'t blow up your phone or show up uninvited.' :
compatibilityScore >= 40 ? 'Bit of a wildcard - might be memorable for the right reasons, or the wrong ones. Proceed with your eyes open.' :
'High maintenance alert - probably has opinions about your coffee choices and will definitely overstay. Could be fun if you\'re into chaos.'}
</p>
            </div>
            
            <p style="margin-top: 30px;">Keep being your amazing self! 💕</p>
        </div>
        <div class="footer">
            <p>Quiz completed on ${new Date(timestamp).toLocaleDateString()}</p>
            <p>This email was sent from your compatibility quiz system.</p>
        </div>
    </div>
</body>
</html>
        `;

        // FIXED: Proper from address configuration
        const userMailOptions = {
            from: {
                name: 'Compatibility Quiz',
                address: process.env.EMAIL_USER || 'noblegoat602@gmail.com'
            },
            to: personalInfo.email,
            subject: '💕 Your Hookup Prescreening Results Are Here!',
            html: userEmailHtml
        };

        // Email to admin - IMPROVED
        const adminEmailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px;">
            <h2 style="color: #2c3e50;">🔔 New Quiz Response Received</h2>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3>📝 Participant Information:</h3>
                <p><strong>Name:</strong> ${personalInfo.name}</p>
                <p><strong>Email:</strong> ${personalInfo.email}</p>
                <p><strong>Age:</strong> ${personalInfo.age || 'Not provided'}</p>
                <p><strong>Phone:</strong> ${personalInfo.phone || 'Not provided'}</p>
                <p><strong>Compatibility Score:</strong> <span style="font-size: 18px; color: #4ecdc4; font-weight: bold;">${compatibilityScore}/100</span></p>
                <p><strong>Submitted:</strong> ${new Date(timestamp).toLocaleString()}</p>
            </div>
            
            <div style="background: #fff; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
                <h3>📊 Response Summary:</h3>
                <ul style="line-height: 1.8;">
                    <li><strong>Luggage:</strong> ${responses.luggage}</li>
                    <li><strong>Personal Space:</strong> ${responses.personalSpace}</li>
                    <li><strong>Home Base:</strong> ${responses.homebase}</li>
                    <li><strong>Emotional Baggage:</strong> ${responses.emotionalBaggage}</li>
                    <li><strong>Goodbye Style:</strong> ${responses.goodbyeStyle}</li>
                    <li><strong>Financial Independence:</strong> ${responses.financialIndependence}</li>
                    <li><strong>Sleepover Reflex:</strong> ${responses.sleepoverReflex}</li>
                    <li><strong>Drama Level:</strong> ${responses.dramaLevel}</li>
                </ul>
                
                ${responses.luggageDetails ? `<p><strong>Luggage Details:</strong> "${responses.luggageDetails}"</p>` : ''}
            </div>
            
            <p style="margin-top: 20px; color: #666;">
                Check your MongoDB database for complete details and analytics.
            </p>
        </div>
        `;

        const adminMailOptions = {
            from: {
                name: 'Quiz System',
                address: process.env.EMAIL_USER || 'noblegoat602@gmail.com'
            },
            to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER || 'noblegoat602@gmail.com',
            subject: `🔔 New Quiz Response from ${personalInfo.name} (Score: ${compatibilityScore}/100)`,
            html: adminEmailHtml
        };

        // Send both emails
        await Promise.all([
            transporter.sendMail(userMailOptions),
            transporter.sendMail(adminMailOptions)
        ]);

        console.log(`✅ Emails sent successfully to ${personalInfo.email} and admin`);
        res.json({ success: true });

    } catch (error) {
        console.error('❌ Email error:', error);
        res.status(500).json({
            error: 'Failed to send email',
            message: error.message
        });
    }
});

// ROUTE: Test MongoDB connection
app.get('/api/test-mongo', async (req, res) => {
    const isConnected = await testMongoConnection();
    res.json({
        mongoConnected: isConnected,
        connectionString: MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@') // Hide credentials
    });
});

// ROUTE: Test email configuration
app.get('/api/test-email', async (req, res) => {
    try {
        const testEmail = {
            from: process.env.EMAIL_USER || 'noblegoat602@gmail.com',
            to: process.env.EMAIL_USER || 'noblegoat602@gmail.com',
            subject: '✅ Test Email from Compatibility Quiz System',
            html: `
                <h2>🎉 Email Test Successful!</h2>
                <p>Your email configuration is working correctly.</p>
                <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
                <p><strong>Server:</strong> Compatibility Quiz Backend</p>
            `
        };

        await transporter.sendMail(testEmail);
        console.log('✅ Test email sent successfully');
        res.json({ emailSent: true, message: 'Test email sent successfully' });
    } catch (error) {
        console.error('❌ Test email failed:', error);
        res.status(500).json({
            emailSent: false,
            error: error.message,
            suggestion: 'Make sure you have a Gmail App Password configured'
        });
    }
});

// ROUTE: Get quiz statistics (bonus feature)
app.get('/api/stats', async (req, res) => {
    let client;
    try {
        client = new MongoClient(MONGODB_URI);
        await client.connect();

        const db = client.db('compatibility_quiz');
        const collection = db.collection('responses');

        const totalResponses = await collection.countDocuments();
        const avgScore = await collection.aggregate([
            { $group: { _id: null, avgScore: { $avg: "$compatibilityScore" } } }
        ]).toArray();

        const recentResponses = await collection.find({})
            .sort({ timestamp: -1 })
            .limit(5)
            .project({ personalInfo: 1, compatibilityScore: 1, timestamp: 1 })
            .toArray();

        res.json({
            totalResponses,
            averageScore: avgScore.length > 0 ? Math.round(avgScore[0].avgScore) : 0,
            recentResponses
        });

    } catch (error) {
        console.error('❌ Stats error:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    } finally {
        if (client) {
            await client.close();
        }
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Unhandled error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// Handle 404s
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, async () => {
    console.log(`🚀 Compatibility Quiz Server running on port ${PORT}`);
    console.log(`📱 Access your quiz at: http://localhost:${PORT}`);
    console.log(`🔧 Test endpoints available at:`);
    console.log(`   - MongoDB: http://localhost:${PORT}/api/test-mongo`);
    console.log(`   - Email: http://localhost:${PORT}/api/test-email`);
    console.log(`   - Stats: http://localhost:${PORT}/api/stats`);

    // Test connections on startup
    console.log('\n🔍 Testing connections...');
    await testMongoConnection();

    console.log('\n📧 Email configuration:');
    console.log('User:', process.env.EMAIL_USER || 'noblegoat602@gmail.com');
    console.log('Admin:', process.env.ADMIN_EMAIL || 'Using same as user email');

    if (!process.env.EMAIL_APP_PASSWORD) {
        console.log('\n⚠️  WARNING: EMAIL_APP_PASSWORD not set in environment variables!');
        console.log('   Set up a Gmail App Password for email functionality to work.');
    }
});

console.log('💕 Compatibility Quiz System initialized!');
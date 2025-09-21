
        // MongoDB Configuration (Replace with your actual MongoDB connection details)
        const MONGODB_CONFIG = {
            connectionString: 'mongodb://localhost:27017', // Replace with your MongoDB URI
            databaseName: 'compatibility_quiz',
            collectionName: 'responses'
        };

        // Email Configuration (Replace with your actual email service details)
        const EMAIL_CONFIG = {
            serviceUrl: 'https://your-email-service.com/send', // Replace with your email service endpoint
            adminEmail: 'admin@yoursite.com', // Replace with your admin email
            fromEmail: 'noreply@yoursite.com'
        };

        // Add interactive behaviors for radio options
        document.addEventListener('DOMContentLoaded', function() {
            const radioOptions = document.querySelectorAll('.radio-option');
            
            radioOptions.forEach(option => {
                const radio = option.querySelector('input[type="radio"]');
                
                option.addEventListener('click', function() {
                    // Remove selected class from all options in this group
                    const groupName = radio.name;
                    document.querySelectorAll(`input[name="${groupName}"]`).forEach(r => {
                        r.closest('.radio-option').classList.remove('selected');
                    });
                    
                    // Add selected class to clicked option
                    option.classList.add('selected');
                    radio.checked = true;
                });
            });
        });

        // Form submission handler
        document.getElementById('compatibilityForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const submitBtn = document.getElementById('submitBtn');
            const loading = document.getElementById('loading');
            const resultMessage = document.getElementById('resultMessage');
            
            // Show loading state
            submitBtn.disabled = true;
            loading.style.display = 'block';
            resultMessage.style.display = 'none';
            
            try {
                // Collect form data
                const formData = new FormData(this);
                const responseData = {
                    timestamp: new Date().toISOString(),
                    personalInfo: {
                        name: formData.get('name'),
                        email: formData.get('email'),
                        age: formData.get('age'),
                        phone: formData.get('phone')
                    },
                    responses: {
                        luggage: formData.get('luggage'),
                        luggageDetails: formData.get('luggage_details'),
                        personalSpace: formData.get('personal_space'),
                        homebase: formData.get('homebase'),
                        emotionalBaggage: formData.get('emotional_baggage'),
                        goodbyeStyle: formData.get('goodbye_style'),
                        financialIndependence: formData.get('financial_independence'),
                        sleepovertReflex: formData.get('sleepover_reflex'),
                        dramaLevel: formData.get('drama_level')
                    },
                    compatibilityScore: calculateCompatibilityScore(formData)
                };

                // Save to MongoDB
                await saveToMongoDB(responseData);
                
                // Send email notification
                await sendEmailNotification(responseData);
                
                // Show success message
                showResultMessage('success', 'Quiz submitted successfully! Check your email for results. 💕');
                
                // Reset form
                this.reset();
                document.querySelectorAll('.radio-option').forEach(option => {
                    option.classList.remove('selected');
                });
                
            } catch (error) {
                console.error('Submission error:', error);
                showResultMessage('error', 'Oops! Something went wrong. Please try again. 😔');
            } finally {
                // Hide loading state
                submitBtn.disabled = false;
                loading.style.display = 'none';
            }
        });

        // Calculate compatibility score based on responses
        function calculateCompatibilityScore(formData) {
            let score = 0;
            const responses = {
                luggage: formData.get('luggage'),
                personalSpace: formData.get('personal_space'),
                homebase: formData.get('homebase'),
                emotionalBaggage: formData.get('emotional_baggage'),
                goodbyeStyle: formData.get('goodbye_style'),
                financialIndependence: formData.get('financial_independence'),
                sleepovertReflex: formData.get('sleepover_reflex'),
                dramaLevel: formData.get('drama_level')
            };

            // Scoring logic (customize based on your preferences)
            const scoringRules = {
                luggage: { 'no-luggage': 10, 'small-bag': 8, 'multiple-bags': 5, 'rolling-trunk': 3 },
                personalSpace: { 'friendly-chat': 10, 'no-talking': 7, 'extended-ride': 4 },
                homebase: { 'own-place': 10, 'friends-couch': 8, 'nearest-wifi': 6, 'stay-here': 3 },
                emotionalBaggage: { 'hands-free': 10, 'fanny-pack': 8, 'arms-full': 5, 'airport-carousel': 2 },
                goodbyeStyle: { 'call-me-later': 10, 'gone-60-seconds': 7, 'home-alone': 5, 'titanic': 3 },
                financialIndependence: { 'already-venmoed': 10, 'owe-something': 6, 'cover-me': 3 },
                sleepovertReflex: { 'one': 10, 'zero': 8, 'mail-forwarded': 4 },
                dramaLevel: { 'netflix-documentary': 10, 'reality-tv': 6, 'shakespearean-tragedy': 2 }
            };

            Object.keys(responses).forEach(key => {
                if (responses[key] && scoringRules[key] && scoringRules[key][responses[key]]) {
                    score += scoringRules[key][responses[key]];
                }
            });

            return Math.min(100, score); // Cap at 100
        }

        // Save data to MongoDB (This requires a backend service)
        async function saveToMongoDB(data) {
            // Note: This is a frontend example. In a real application, you would need:
            // 1. A backend server (Node.js with Express, Python with Flask/Django, etc.)
            // 2. MongoDB driver or ODM (like Mongoose for Node.js)
            // 3. Proper authentication and security measures

            // Example backend endpoint call:
            const response = await fetch('/api/save-quiz-response', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error('Failed to save to database');
            }

            return response.json();
        }

        // Send email notification (This requires a backend service or email API)
        async function sendEmailNotification(data) {
            // Note: This is a frontend example. In a real application, you would need:
            // 1. Email service (SendGrid, Mailgun, AWS SES, etc.)
            // 2. Backend endpoint to handle email sending
            // 3. Email templates

            const emailData = {
                to: data.personalInfo.email,
                adminEmail: EMAIL_CONFIG.adminEmail,
                subject: 'Your Compatibility Quiz Results! 💕',
                personalInfo: data.personalInfo,
                responses: data.responses,
                compatibilityScore: data.compatibilityScore,
                timestamp: data.timestamp
            };

            // Example backend endpoint call:
            const response = await fetch('/api/send-quiz-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(emailData)
            });

            if (!response.ok) {
                throw new Error('Failed to send email');
            }

            return response.json();
        }

        // Show result message
        function showResultMessage(type, message) {
            const resultMessage = document.getElementById('resultMessage');
            resultMessage.className = `result-message ${type}`;
            resultMessage.textContent = message;
            resultMessage.style.display = 'block';
            
            // Auto-hide after 5 seconds
            setTimeout(() => {
                resultMessage.style.display = 'none';
            }, 5000);
        }

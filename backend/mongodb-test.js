// mongodb-test.js - Run this to debug your MongoDB connection
const { MongoClient } = require('mongodb');

// Test different connection strings
const connectionStrings = [
    // Your current one
    'mongodb+srv://thompsonwn_db_user:7KQMsqpzPzRSLZYU@mymongodb.6xqqoc2.mongodb.net/?retryWrites=true&w=majority&appName=myMongoDB'
];

async function testConnection(uri, index) {
    console.log(`\n🔍 Test ${index + 1}: Testing connection...`);
    console.log(`URI: ${uri.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}`);
    
    let client;
    try {
        client = new MongoClient(uri, {
            serverSelectionTimeoutMS: 5000, // 5 second timeout
            connectTimeoutMS: 5000,
        });
        
        console.log('📡 Connecting...');
        await client.connect();
        
        console.log('✅ Connection successful!');
        
        // Test operations
        const admin = client.db().admin();
        const ping = await admin.ping();
        console.log('🏓 Ping result:', ping);
        
        const databases = await admin.listDatabases();
        console.log('📊 Available databases:');
        databases.databases.forEach(db => {
            console.log(`  - ${db.name}`);
        });
        
        // Test specific database
        const db = client.db('compatibility_quiz');
        const collections = await db.listCollections().toArray();
        console.log('📁 Collections in compatibility_quiz:');
        collections.forEach(col => {
            console.log(`  - ${col.name}`);
        });
        
        return true;
        
    } catch (error) {
        console.log('❌ Connection failed');
        console.log('Error type:', error.constructor.name);
        console.log('Error message:', error.message);
        
        if (error.code) {
            console.log('Error code:', error.code);
        }
        
        // Specific error handling
        if (error.message.includes('Authentication failed')) {
            console.log('💡 Issue: Wrong username or password');
            console.log('   - Check your MongoDB Atlas credentials');
            console.log('   - Make sure the user exists and has proper permissions');
        }
        
        if (error.message.includes('getaddrinfo ENOTFOUND')) {
            console.log('💡 Issue: DNS resolution failed');
            console.log('   - Check your internet connection');
            console.log('   - Verify the cluster hostname is correct');
        }
        
        if (error.message.includes('IP whitelist')) {
            console.log('💡 Issue: IP not whitelisted');
            console.log('   - Add your IP to MongoDB Atlas whitelist');
            console.log('   - Or use 0.0.0.0/0 for testing (not recommended for production)');
        }
        
        if (error.message.includes('timeout')) {
            console.log('💡 Issue: Connection timeout');
            console.log('   - Check firewall settings');
            console.log('   - Verify network connectivity');
        }
        
        return false;
        
    } finally {
        if (client) {
            await client.close();
        }
    }
}

async function runAllTests() {
    console.log('🚀 MongoDB Connection Diagnostic Tool');
    console.log('=====================================');
    
    for (let i = 0; i < connectionStrings.length; i++) {
        const success = await testConnection(connectionStrings[i], i);
        if (success) {
            console.log(`\n🎉 SUCCESS! Use this connection string:`);
            console.log(connectionStrings[i].replace(/\/\/[^:]+:[^@]+@/, '//***:***@'));
            break;
        }
        
        // Wait a bit between tests
        if (i < connectionStrings.length - 1) {
            console.log('\n⏳ Waiting 2 seconds before next test...');
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
    
    console.log('\n🔧 If all tests failed, check:');
    console.log('1. MongoDB Atlas cluster is running');
    console.log('2. Username and password are correct');
    console.log('3. Your IP is whitelisted in MongoDB Atlas');
    console.log('4. Network connectivity');
    console.log('5. Firewall settings');
}

// Run the tests
runAllTests().catch(console.error);
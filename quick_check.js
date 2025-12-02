const mysql = require('mysql2/promise');

async function quickCheck() {
    console.log('Starting database check...');
    
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'N502@690',
            database: 'beveragestoredb'
        });
        
        console.log('Connected to database!');
        
        const [rows] = await connection.execute('SELECT COUNT(*) as total FROM nguoi_dung');
        console.log('Total users:', rows[0].total);
        
        const [recent] = await connection.execute('SELECT id, ho_ten, email FROM nguoi_dung ORDER BY id DESC LIMIT 3');
        console.log('Recent users:', recent);
        
        await connection.end();
        console.log('Check completed!');
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

quickCheck();

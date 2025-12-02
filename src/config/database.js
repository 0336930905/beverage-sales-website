require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mysql = require('mysql2');

// Tạo connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'beverage_sales',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Console log để debug
console.log('DB Connection Info:', {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ? '******' : 'not set',
    database: process.env.DB_NAME
});

// Kiểm tra kết nối
pool.getConnection((err, connection) => {
    if (err) {
        if (err.code === 'PROTOCOL_CONNECTION_LOST') {
            console.error('Database connection was closed.');
        }
        if (err.code === 'ER_CON_COUNT_ERROR') {
            console.error('Database has too many connections.');
        }
        if (err.code === 'ECONNREFUSED') {
            console.error('Database connection was refused.');
        }
        if (err.code === 'ER_NOT_SUPPORTED_AUTH_MODE') {
            console.error('Authentication method not supported. Consider updating MySQL user or using mysql2.');
        }
        console.error('Database connection failed:', err);
    }
    
    if (connection) {
        console.log('Connected to MySQL database!');
        connection.release();
    }
    
    return;
});

// Xuất pool với promise wrapper để sử dụng async/await
pool.promise = pool.promise || {};

// Export để sử dụng ở các module khác
module.exports = pool;
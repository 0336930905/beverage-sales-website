const db = require('./src/config/database');

async function runMigration() {
    console.log('🚀 Running migration for auto deactivate products...\n');
    
    try {
        // Thêm cột deactivation_reason
        console.log('1. Adding deactivation_reason column...');
        await new Promise((resolve, reject) => {
            const query = `
                ALTER TABLE bien_the_san_pham 
                ADD COLUMN deactivation_reason VARCHAR(255) NULL 
                COMMENT 'Lý do ngừng bán sản phẩm'
            `;
            db.query(query, (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_FIELDNAME') {
                        console.log('   Column deactivation_reason already exists');
                        resolve(result);
                    } else {
                        reject(err);
                    }
                } else {
                    console.log('   ✅ Added deactivation_reason column');
                    resolve(result);
                }
            });
        });

        // Thêm cột updated_at
        console.log('2. Adding updated_at column...');
        await new Promise((resolve, reject) => {
            const query = `
                ALTER TABLE bien_the_san_pham 
                ADD COLUMN updated_at TIMESTAMP NULL 
                DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP 
                COMMENT 'Thời gian cập nhật gần nhất'
            `;
            db.query(query, (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_FIELDNAME') {
                        console.log('   Column updated_at already exists');
                        resolve(result);
                    } else {
                        reject(err);
                    }
                } else {
                    console.log('   ✅ Added updated_at column');
                    resolve(result);
                }
            });
        });

        // Thêm index
        console.log('3. Adding index for deactivation_reason...');
        await new Promise((resolve, reject) => {
            const query = `
                CREATE INDEX idx_deactivation_reason 
                ON bien_the_san_pham(deactivation_reason)
            `;
            db.query(query, (err, result) => {
                if (err) {
                    if (err.code === 'ER_DUP_KEYNAME') {
                        console.log('   Index idx_deactivation_reason already exists');
                        resolve(result);
                    } else {
                        reject(err);
                    }
                } else {
                    console.log('   ✅ Added index for deactivation_reason');
                    resolve(result);
                }
            });
        });

        // Hiển thị cấu trúc bảng
        console.log('\n4. Table structure after migration:');
        const tableStructure = await new Promise((resolve, reject) => {
            db.query('DESCRIBE bien_the_san_pham', (err, result) => {
                if (err) reject(err);
                else resolve(result);
            });
        });
        
        console.table(tableStructure.map(col => ({
            Field: col.Field,
            Type: col.Type,
            Null: col.Null,
            Key: col.Key,
            Default: col.Default,
            Extra: col.Extra
        })));

        console.log('\n🎉 Migration completed successfully!');
        
    } catch (error) {
        console.error('❌ Migration failed:', error);
    }
    
    process.exit();
}

runMigration();
